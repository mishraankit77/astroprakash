from datetime import datetime
import base64
import copy
import hashlib
import hmac
import json
import logging
import os
import re
import secrets
import time
from typing import Any, Dict, Optional
import uuid

from fastapi import APIRouter, HTTPException
import httpx
from pydantic import BaseModel, Field, field_validator

from app.database import get_db
from app.services.vedic_astro import calculate_kundli

logger = logging.getLogger("astroprakash.auth")
router = APIRouter(prefix="/api/auth", tags=["auth"])

_DEV_FALLBACK_SECRET = secrets.token_bytes(32)
EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}$")
PBKDF2_ITERATIONS = 200_000
TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60
OTP_COOLDOWN_SECONDS = 30
OTP_EXPIRY_SECONDS = 300
OTP_MAX_ATTEMPTS = 5
GOOGLE_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo"
SENSITIVE_USER_FIELDS = {"_id", "passwordHash"}

# In-memory stores for OTP tracking and offline/no-DB fallback
OTP_STORE: Dict[str, Dict[str, Any]] = {}
IN_MEMORY_USERS: Dict[str, Dict[str, Any]] = {}
IN_MEMORY_PHONE_USERS: Dict[str, Dict[str, Any]] = {}


def _is_production() -> bool:
    return os.getenv("ENVIRONMENT", "development").strip().lower() == "production"


def _get_jwt_secret() -> bytes:
    secret = os.getenv("JWT_SECRET", "").strip()
    if secret:
        return secret.encode("utf-8")
    if _is_production():
        raise RuntimeError("JWT_SECRET must be set in production")
    return _DEV_FALLBACK_SECRET


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def create_user_token(user_id: str) -> str:
    now = int(time.time())
    header = _b64url_encode(
        json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8")
    )
    payload = _b64url_encode(
        json.dumps(
            {"sub": user_id, "type": "user", "iat": now, "exp": now + TOKEN_TTL_SECONDS},
            separators=(",", ":"),
        ).encode("utf-8")
    )
    signing_input = f"{header}.{payload}".encode("ascii")
    sig = _b64url_encode(
        hmac.new(_get_jwt_secret(), signing_input, hashlib.sha256).digest()
    )
    return f"{header}.{payload}.{sig}"


def verify_user_token(token: str) -> Dict[str, Any]:
    parts = token.split(".")
    if len(parts) != 3 or not all(parts):
        raise ValueError("Malformed token")
    header_b64, payload_b64, sig_b64 = parts
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_sig = _b64url_encode(
        hmac.new(_get_jwt_secret(), signing_input, hashlib.sha256).digest()
    )
    if not hmac.compare_digest(sig_b64, expected_sig):
        raise ValueError("Invalid token signature")
    payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    if payload.get("type") != "user" or not payload.get("sub"):
        raise ValueError("Invalid token claims")
    if int(payload.get("exp", 0)) < int(time.time()):
        raise ValueError("Token expired")
    return payload


def _hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        PBKDF2_ITERATIONS,
    ).hex()
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt}${derived}"


def _verify_password(password: str, stored_hash: str) -> bool:
    if not stored_hash or "$" not in stored_hash:
        return False
    try:
        algo, iter_str, salt, expected_hex = stored_hash.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        if iterations <= 0:
            return False
        computed_hex = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt.encode("utf-8"),
            iterations,
        ).hex()
        return hmac.compare_digest(computed_hex, expected_hex)
    except Exception:
        return False


def _normalize_email(email: str) -> str:
    normalized = email.strip().lower()
    if not normalized or len(normalized) > 254 or not EMAIL_REGEX.match(normalized):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    return normalized


def _sanitize_user(doc: Dict[str, Any]) -> Dict[str, Any]:
    sanitized = {
        k: copy.deepcopy(v)
        for k, v in doc.items()
        if k not in SENSITIVE_USER_FIELDS
    }
    if "id" not in sanitized and "_id" in doc:
        sanitized["id"] = str(doc["_id"])
    return sanitized


def _build_vedic_profile(name: str, dob: str, tob: str, place: str) -> Dict[str, Any]:
    try:
        kundli_calc = calculate_kundli(
            name=name,
            dob_str=dob or "1995-08-15",
            tob_str=tob or "14:30",
            place=place or "New Delhi, India",
        )
        return {
            "lagna": kundli_calc["lagna"]["sign"],
            "lagnaLord": kundli_calc["lagna"]["lord"],
            "rashi": kundli_calc["moonSign"]["sign"],
            "moonLord": kundli_calc["moonSign"]["lord"],
            "nakshatra": kundli_calc["moonSign"]["nakshatra"],
            "pada": kundli_calc["moonSign"]["pada"],
            "isManglik": kundli_calc["dosha"]["mangalDosha"]["isManglik"],
        }
    except Exception as exc:
        logger.warning("Fallback Vedic profile due to calculation error: %s", exc)
        return {
            "lagna": "Aries",
            "lagnaLord": "Mars",
            "rashi": "Cancer",
            "moonLord": "Moon",
            "nakshatra": "Pushya",
            "pada": 1,
            "isManglik": False,
        }


async def _find_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    db = get_db()
    if db is not None:
        try:
            user = await db.users.find_one({"email": email})
            if user is not None:
                return user
            return None
        except Exception as exc:
            logger.warning("MongoDB lookup failed for email user; falling back: %s", exc)
    existing = IN_MEMORY_USERS.get(email)
    return copy.deepcopy(existing) if existing else None


async def _insert_email_user(user_doc: Dict[str, Any]) -> None:
    db = get_db()
    if db is not None:
        try:
            await db.users.insert_one(copy.deepcopy(user_doc))
            return
        except Exception as exc:
            logger.warning("MongoDB insert failed for email user; falling back: %s", exc)
    IN_MEMORY_USERS[user_doc["email"]] = copy.deepcopy(user_doc)


async def _upsert_google_user(
    email: str,
    name: str,
    picture: Optional[str],
    google_sub: Optional[str],
) -> Dict[str, Any]:
    now_iso = datetime.now().isoformat()
    db = get_db()

    if db is not None:
        try:
            existing = await db.users.find_one({"email": email})
            if existing:
                updates: Dict[str, Any] = {
                    "updatedAt": now_iso,
                    "authProvider": existing.get("authProvider") or "google",
                }
                if google_sub and not existing.get("googleSub"):
                    updates["googleSub"] = google_sub
                if picture and not existing.get("avatar"):
                    updates["avatar"] = picture
                if name and (not existing.get("name") or existing.get("name") == "Astro Seeker"):
                    updates["name"] = name
                await db.users.update_one({"email": email}, {"$set": updates})
                merged = copy.deepcopy(existing)
                merged.update(updates)
                return _sanitize_user(merged)

            new_user = _build_new_user_doc(
                name=name,
                email=email,
                phone="",
                gender="male",
                dob="1995-08-15",
                tob="14:30",
                place="New Delhi, India",
                auth_provider="google",
                avatar=picture,
                google_sub=google_sub,
            )
            await db.users.insert_one(copy.deepcopy(new_user))
            return _sanitize_user(new_user)
        except Exception as exc:
            logger.warning("MongoDB upsert failed for Google user; falling back: %s", exc)

    existing_mem = IN_MEMORY_USERS.get(email)
    if existing_mem:
        existing_mem["updatedAt"] = now_iso
        existing_mem["authProvider"] = existing_mem.get("authProvider") or "google"
        if google_sub and not existing_mem.get("googleSub"):
            existing_mem["googleSub"] = google_sub
        if picture and not existing_mem.get("avatar"):
            existing_mem["avatar"] = picture
        if name and (not existing_mem.get("name") or existing_mem.get("name") == "Astro Seeker"):
            existing_mem["name"] = name
        return _sanitize_user(existing_mem)

    new_user = _build_new_user_doc(
        name=name,
        email=email,
        phone="",
        gender="male",
        dob="1995-08-15",
        tob="14:30",
        place="New Delhi, India",
        auth_provider="google",
        avatar=picture,
        google_sub=google_sub,
    )
    IN_MEMORY_USERS[email] = copy.deepcopy(new_user)
    return _sanitize_user(new_user)


def _build_new_user_doc(
    *,
    name: str,
    email: str,
    phone: str,
    gender: str,
    dob: str,
    tob: str,
    place: str,
    auth_provider: str,
    password_hash: Optional[str] = None,
    avatar: Optional[str] = None,
    google_sub: Optional[str] = None,
) -> Dict[str, Any]:
    user_id = str(uuid.uuid4())[:12]
    profile = _build_vedic_profile(name=name, dob=dob, tob=tob, place=place)
    doc: Dict[str, Any] = {
        "id": user_id,
        "name": name,
        "phone": phone,
        "email": email,
        "gender": gender,
        "dob": dob,
        "tob": tob,
        "pob": place,
        "place": place,
        **profile,
        "authProvider": auth_provider,
        "walletBalance": 100,
        "createdAt": datetime.now().isoformat(),
    }
    if password_hash:
        doc["passwordHash"] = password_hash
    if avatar:
        doc["avatar"] = avatar
    if google_sub:
        doc["googleSub"] = google_sub
    return doc


class SendOtpRequest(BaseModel):
    phone: str


class VerifyOtpRequest(BaseModel):
    phone: str
    otp: str


class SignupRequest(BaseModel):
    name: str
    phone: str
    password: str = Field(..., min_length=8, max_length=256)
    email: Optional[str] = None
    gender: Optional[str] = "male"
    dob: Optional[str] = "1995-08-15"
    tob: Optional[str] = "14:30"
    place: Optional[str] = "New Delhi, India"


class LoginRequest(BaseModel):
    phoneOrEmail: str
    password: str


class EmailSignupRequest(BaseModel):
    name: str
    email: str
    password: str = Field(..., min_length=8, max_length=256)
    phone: Optional[str] = None
    gender: Optional[str] = "male"
    dob: Optional[str] = "1995-08-15"
    tob: Optional[str] = "14:30"
    pob: Optional[str] = None
    place: Optional[str] = None

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        normalized = v.strip().lower()
        if not normalized or len(normalized) > 254 or not EMAIL_REGEX.match(normalized):
            raise ValueError("Please enter a valid email address.")
        return normalized


class EmailLoginRequest(BaseModel):
    email: str
    password: str


class GoogleAuthRequest(BaseModel):
    credential: str


@router.post("/send-otp")
async def send_otp(req: SendOtpRequest):
    phone = req.phone.strip()
    digits_only = "".join(ch for ch in phone if ch.isdigit())
    if len(digits_only) < 10:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid 10-digit phone number",
        )

    now = time.time()
    existing = OTP_STORE.get(phone)
    if existing:
        elapsed = now - existing["created_at"]
        if elapsed < OTP_COOLDOWN_SECONDS:
            retry_after = max(1, int(OTP_COOLDOWN_SECONDS - elapsed))
            raise HTTPException(
                status_code=429,
                detail=f"Please wait {retry_after} seconds before requesting a new OTP.",
                headers={"Retry-After": str(retry_after)},
            )

    otp = f"{secrets.randbelow(900000) + 100000}"
    OTP_STORE[phone] = {
        "otp": otp,
        "created_at": now,
        "expires_at": now + OTP_EXPIRY_SECONDS,
        "attempts": 0,
    }

    response: Dict[str, Any] = {
        "status": "success",
        "message": f"OTP successfully sent to {phone}.",
        "expiresInSeconds": OTP_EXPIRY_SECONDS,
    }
    if not _is_production():
        response["testOtp"] = otp
    return response


@router.post("/verify-otp")
async def verify_otp(req: VerifyOtpRequest):
    phone = req.phone.strip()
    provided_otp = req.otp.strip()
    record = OTP_STORE.get(phone)

    if not record:
        raise HTTPException(
            status_code=400,
            detail="No active OTP found for this phone number. Please request a new OTP.",
        )

    if time.time() > record["expires_at"]:
        OTP_STORE.pop(phone, None)
        raise HTTPException(
            status_code=400,
            detail="OTP has expired. Please request a new OTP.",
        )

    if not hmac.compare_digest(provided_otp, record["otp"]):
        record["attempts"] = record.get("attempts", 0) + 1
        if record["attempts"] >= OTP_MAX_ATTEMPTS:
            OTP_STORE.pop(phone, None)
            raise HTTPException(
                status_code=400,
                detail="Too many invalid OTP attempts. Please request a new OTP.",
            )
        raise HTTPException(status_code=400, detail="Invalid OTP. Please check and try again.")

    OTP_STORE.pop(phone, None)

    db = get_db()
    user: Optional[Dict[str, Any]] = None
    if db is not None:
        try:
            user = await db.users.find_one({"phone": phone})
            if not user:
                user = _build_new_user_doc(
                    name="Astro Seeker",
                    email=f"user_{phone[-4:]}@astroprakash.com",
                    phone=phone,
                    gender="male",
                    dob="1995-08-15",
                    tob="14:30",
                    place="Delhi, India",
                    auth_provider="otp",
                )
                await db.users.insert_one(copy.deepcopy(user))
        except Exception as exc:
            logger.warning("MongoDB error in verify-otp; falling back: %s", exc)
            user = None

    if user is None:
        mem_user = IN_MEMORY_PHONE_USERS.get(phone)
        if mem_user is None:
            mem_user = _build_new_user_doc(
                name="Astro Seeker",
                email=f"user_{phone[-4:]}@astroprakash.com",
                phone=phone,
                gender="male",
                dob="1995-08-15",
                tob="14:30",
                place="Delhi, India",
                auth_provider="otp",
            )
            IN_MEMORY_PHONE_USERS[phone] = copy.deepcopy(mem_user)
        user = mem_user

    safe_user = _sanitize_user(user)
    return {
        "status": "success",
        "token": create_user_token(safe_user["id"]),
        "user": safe_user,
        "message": "Logged in successfully! ₹100 Welcome Bonus credited to your wallet.",
    }


@router.post("/email/signup")
async def email_signup(req: EmailSignupRequest):
    name = req.name.strip()
    if not name or len(name) > 100:
        raise HTTPException(status_code=400, detail="Please enter your full name.")

    email = _normalize_email(req.email)

    if len(req.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must be at least 8 characters long.",
        )
    if len(req.password) > 256:
        raise HTTPException(
            status_code=400,
            detail="Password must not exceed 256 characters.",
        )

    existing = await _find_user_by_email(email)
    if existing:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )

    place = (req.pob or req.place or "New Delhi, India").strip() or "New Delhi, India"
    dob = (req.dob or "1995-08-15").strip() or "1995-08-15"
    tob = (req.tob or "14:30").strip() or "14:30"
    gender = (req.gender or "male").strip() or "male"
    phone = req.phone.strip() if req.phone else ""

    password_hash = _hash_password(req.password)
    user_doc = _build_new_user_doc(
        name=name,
        email=email,
        phone=phone,
        gender=gender,
        dob=dob,
        tob=tob,
        place=place,
        auth_provider="email",
        password_hash=password_hash,
    )
    await _insert_email_user(user_doc)

    safe_user = _sanitize_user(user_doc)
    return {
        "status": "success",
        "token": create_user_token(safe_user["id"]),
        "user": safe_user,
        "message": "Account created! ₹100 Free Consultation Bonus has been added to your AstroPrakash wallet.",
    }


@router.post("/email/login")
async def email_login(req: EmailLoginRequest):
    email = req.email.strip().lower()
    if not email or not req.password or not EMAIL_REGEX.match(email):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    user = await _find_user_by_email(email)
    if not user or not user.get("passwordHash"):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if not _verify_password(req.password, user["passwordHash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    safe_user = _sanitize_user(user)
    return {
        "status": "success",
        "token": create_user_token(safe_user["id"]),
        "user": safe_user,
        "message": "Welcome back to AstroPrakash!",
    }


@router.post("/google")
async def google_auth(req: GoogleAuthRequest):
    google_client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
    if not google_client_id:
        raise HTTPException(
            status_code=503,
            detail="Google Sign-In is not configured on the server yet (missing GOOGLE_CLIENT_ID).",
        )

    credential = req.credential.strip()
    if not credential:
        raise HTTPException(status_code=400, detail="Missing Google credential.")

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                GOOGLE_TOKENINFO_URL,
                params={"id_token": credential},
            )
    except httpx.HTTPError as exc:
        logger.warning("Google tokeninfo request failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=502,
            detail="Unable to verify Google credential at this time.",
        )

    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid or expired Google credential.")

    try:
        token_info = resp.json()
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid Google token verification response.")

    if token_info.get("aud") != google_client_id:
        raise HTTPException(status_code=401, detail="Google token audience mismatch.")

    if str(token_info.get("email_verified", "")).lower() != "true":
        raise HTTPException(status_code=401, detail="Google account email is not verified.")

    raw_email = (token_info.get("email") or "").strip().lower()
    if not raw_email or not EMAIL_REGEX.match(raw_email):
        raise HTTPException(status_code=401, detail="Google token did not return a valid email.")

    display_name = (token_info.get("name") or raw_email.split("@")[0] or "Astro Seeker").strip()
    picture = token_info.get("picture")
    google_sub = token_info.get("sub")

    safe_user = await _upsert_google_user(
        email=raw_email,
        name=display_name,
        picture=picture,
        google_sub=google_sub,
    )
    return {
        "status": "success",
        "token": create_user_token(safe_user["id"]),
        "user": safe_user,
        "message": "Signed in with Google successfully!",
    }


@router.post("/signup")
async def signup(req: SignupRequest):
    phone = req.phone.strip()
    if not phone:
        raise HTTPException(status_code=400, detail="Phone number is required.")
    name = req.name.strip() or "Astro Seeker"
    email = (
        req.email.strip().lower()
        if req.email and req.email.strip()
        else f"{name.lower().replace(' ', '')}@gmail.com"
    )
    password_hash = _hash_password(req.password)
    user_data = _build_new_user_doc(
        name=name,
        email=email,
        phone=phone,
        gender=req.gender or "male",
        dob=req.dob or "1995-08-15",
        tob=req.tob or "14:30",
        place=req.place or "New Delhi, India",
        auth_provider="phone",
        password_hash=password_hash,
    )

    db = get_db()
    if db is not None:
        try:
            existing = await db.users.find_one({"phone": phone})
            if existing:
                raise HTTPException(
                    status_code=409,
                    detail="An account with this phone number already exists.",
                )
            await db.users.insert_one(copy.deepcopy(user_data))
        except HTTPException:
            raise
        except Exception as exc:
            logger.warning("MongoDB error in legacy signup; falling back: %s", exc)
            if phone in IN_MEMORY_PHONE_USERS:
                raise HTTPException(
                    status_code=409,
                    detail="An account with this phone number already exists.",
                )
            IN_MEMORY_PHONE_USERS[phone] = copy.deepcopy(user_data)
    else:
        if phone in IN_MEMORY_PHONE_USERS:
            raise HTTPException(
                status_code=409,
                detail="An account with this phone number already exists.",
            )
        IN_MEMORY_PHONE_USERS[phone] = copy.deepcopy(user_data)

    safe_user = _sanitize_user(user_data)
    return {
        "status": "success",
        "token": create_user_token(safe_user["id"]),
        "user": safe_user,
        "message": "Account created! ₹100 Free Consultation Bonus has been added to your AstroPrakash wallet.",
    }


@router.post("/login")
async def login(req: LoginRequest):
    val = req.phoneOrEmail.strip()
    if not val or not req.password:
        raise HTTPException(status_code=401, detail="Invalid credentials.")

    db = get_db()
    user: Optional[Dict[str, Any]] = None

    if db is not None:
        try:
            user = await db.users.find_one(
                {"$or": [{"phone": val}, {"email": val.lower()}]}
            )
        except Exception as exc:
            logger.warning("MongoDB error in legacy login; falling back: %s", exc)
            user = None

    if user is None:
        user = IN_MEMORY_PHONE_USERS.get(val) or IN_MEMORY_USERS.get(val.lower())

    if user is None:
        raise HTTPException(status_code=401, detail="Invalid credentials.")

    if not user.get("passwordHash"):
        raise HTTPException(
            status_code=401,
            detail="Password login is not enabled for this account. Please sign in via /api/auth/verify-otp or /api/auth/google.",
        )

    if not _verify_password(req.password, user["passwordHash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials.")

    safe_user = _sanitize_user(user)
    return {
        "status": "success",
        "token": create_user_token(safe_user["id"]),
        "user": safe_user,
        "message": "Welcome back to AstroPrakash!",
    }

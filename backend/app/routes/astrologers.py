from fastapi import APIRouter, Query, HTTPException, Header
from pydantic import BaseModel, Field, field_validator, model_validator
from typing import Annotated, List, Literal, Optional
from datetime import datetime
from urllib.parse import urlparse
import copy
import hashlib
import hmac
import logging
import os
import re
import secrets
import uuid
from pymongo.errors import PyMongoError
from app.seed_data import ASTROLOGERS_SEED
from app.database import get_db

logger = logging.getLogger("astroprakash.astrologers")
router = APIRouter(prefix="/api/astrologers", tags=["astrologers"])

PRIVATE_FIELDS = {"_id", "phone", "email", "todayEarnings", "totalEarnings"}
PUBLIC_PROJECTION = {field: 0 for field in PRIVATE_FIELDS}
_DEV_FALLBACK_SECRET = secrets.token_bytes(32)

def _get_jwt_secret() -> bytes:
    secret = os.getenv("JWT_SECRET", "").strip()
    if secret:
        return secret.encode("utf-8")
    if os.getenv("ENVIRONMENT", "development").lower() == "production":
        raise RuntimeError("JWT_SECRET must be set in production")
    return _DEV_FALLBACK_SECRET

def create_astrologer_token(astro_id: str) -> str:
    secret = _get_jwt_secret()
    sig = hmac.new(secret, astro_id.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{astro_id}.{sig}"

def _sanitize_public_astrologer(doc: dict) -> dict:
    return {
        k: copy.deepcopy(v)
        for k, v in doc.items()
        if k not in PRIVATE_FIELDS
    }

def _verify_astrologer_auth(astro_id: str, authorization: Optional[str]) -> str:
    if not authorization:
        raise HTTPException(
            status_code=401,
            detail="Missing Authorization header",
            headers={"WWW-Authenticate": "Bearer"},
        )
    parts = authorization.split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
        raise HTTPException(
            status_code=401,
            detail="Invalid Authorization scheme",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = parts[1].strip()
    token_parts = token.split(".")
    if len(token_parts) != 2:
        raise HTTPException(
            status_code=401,
            detail="Invalid or malformed token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token_astro_id, provided_sig = token_parts
    if not token_astro_id or not re.fullmatch(r"[0-9a-f]{64}", provided_sig):
        raise HTTPException(
            status_code=401,
            detail="Invalid or malformed token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    expected_sig = hmac.new(
        _get_jwt_secret(), token_astro_id.encode("utf-8"), hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(provided_sig, expected_sig):
        raise HTTPException(
            status_code=401,
            detail="Invalid token signature",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if token_astro_id != astro_id:
        raise HTTPException(
            status_code=403,
            detail="Forbidden: token does not match astrologer",
        )
    return token_astro_id

class AstrologerRegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    phone: str = Field(..., pattern=r"^[6-9][0-9]{9}$")
    email: Optional[str] = Field(
        default=None,
        max_length=254,
        pattern=r"^[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}$",
    )
    skills: List[Annotated[str, Field(min_length=1, max_length=80)]] = Field(..., max_length=10)
    languages: List[Annotated[str, Field(min_length=1, max_length=80)]] = Field(..., max_length=10)
    experienceYears: int = Field(..., ge=0, le=80)
    pricePerMinute: int = Field(..., ge=1, le=10000)
    discountedPrice: Optional[int] = Field(default=None, ge=1, le=10000)
    bio: str = Field(..., max_length=1000)
    category: Literal["Vedic", "Tarot", "Numerology", "Vastu"]
    avatar: Optional[str] = Field(default=None, max_length=500)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, v: object) -> object:
        return v.strip() if isinstance(v, str) else v

    @field_validator("avatar")
    @classmethod
    def validate_avatar_url(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        parsed = urlparse(v)
        if parsed.scheme != "https" or not parsed.netloc or any(c.isspace() for c in v):
            raise ValueError("avatar must be a valid https:// URL")
        return v

    @model_validator(mode="after")
    def validate_discounted_price(self) -> "AstrologerRegisterRequest":
        if self.discountedPrice is not None and self.discountedPrice > self.pricePerMinute:
            raise ValueError("discountedPrice must be less than or equal to pricePerMinute")
        return self

class StatusUpdateRequest(BaseModel):
    isOnline: bool
    isBusy: Optional[bool] = False

@router.get("")
async def get_astrologers(
    category: Optional[str] = Query(None),
    skill: Optional[str] = Query(None),
    language: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    onlineOnly: Optional[bool] = Query(False)
):
    db = get_db()
    astrologers = None

    if db is not None:
        try:
            cursor = db.astrologers.find({}, PUBLIC_PROJECTION)
            db_list = await cursor.to_list(length=100)
            if db_list:
                astrologers = [_sanitize_public_astrologer(a) for a in db_list]
        except PyMongoError as exc:
            logger.warning("Failed to fetch astrologers from MongoDB: %s", exc)

    if not astrologers:
        astrologers = [_sanitize_public_astrologer(a) for a in ASTROLOGERS_SEED]

    # Filtering
    filtered = []
    for a in astrologers:
        if onlineOnly and not a.get("isOnline"):
            continue
        if category and category.lower() != "all" and a.get("category", "").lower() != category.lower():
            continue
        if skill and not any(skill.lower() in s.lower() for s in a.get("skills", [])):
            continue
        if language and not any(language.lower() in l.lower() for l in a.get("languages", [])):
            continue
        if search:
            search_term = search.lower()
            name_match = search_term in a.get("name", "").lower()
            skill_match = any(search_term in s.lower() for s in a.get("skills", []))
            if not (name_match or skill_match):
                continue
        filtered.append(a)

    return {"astrologers": filtered, "total": len(filtered)}

@router.get("/{astro_id}")
async def get_astrologer_detail(astro_id: str):
    db = get_db()
    if db is not None:
        try:
            astro = await db.astrologers.find_one({"id": astro_id}, PUBLIC_PROJECTION)
            if astro:
                return _sanitize_public_astrologer(astro)
        except PyMongoError as exc:
            logger.warning("Failed to fetch astrologer %s from MongoDB: %s", astro_id, exc)

    for a in ASTROLOGERS_SEED:
        if a["id"] == astro_id:
            return _sanitize_public_astrologer(a)
    raise HTTPException(status_code=404, detail="Astrologer not found")

@router.post("/register")
async def register_astrologer(req: AstrologerRegisterRequest):
    astro_id = f"astro_{str(uuid.uuid4())[:8]}"
    avatar = req.avatar or "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256"
    discounted = (
        req.discountedPrice
        if req.discountedPrice is not None
        else min(req.pricePerMinute, max(15, req.pricePerMinute - 15))
    )

    doc = {
        "id": astro_id,
        "name": req.name,
        "phone": req.phone,
        "email": req.email or f"{req.name.lower().replace(' ', '')}@gmail.com",
        "avatar": avatar,
        "skills": list(req.skills),
        "languages": list(req.languages),
        "experienceYears": req.experienceYears,
        "pricePerMinute": req.pricePerMinute,
        "discountedPrice": discounted,
        "rating": 5.0,
        "totalOrders": 0,
        "isOnline": False,
        "isBusy": False,
        "bio": req.bio,
        "category": req.category,
        "badge": "Pending Verification",
        "createdAt": datetime.now().isoformat(),
        "todayEarnings": 0,
        "totalEarnings": 0
    }

    db = get_db()
    if db is not None:
        try:
            await db.astrologers.insert_one(copy.deepcopy(doc))
        except PyMongoError as exc:
            logger.warning("Failed to persist registered astrologer %s: %s", astro_id, exc)
            raise HTTPException(status_code=503, detail="Database error while registering astrologer")

    return {
        "status": "success",
        "message": f"Congratulations {req.name}! Your Astrologer Profile has been submitted for verification on AstroPrakash.",
        "token": create_astrologer_token(astro_id),
        "astrologer": _sanitize_public_astrologer(doc)
    }

@router.post("/{astro_id}/status")
async def update_astrologer_status(
    astro_id: str,
    req: StatusUpdateRequest,
    authorization: Optional[str] = Header(default=None),
):
    _verify_astrologer_auth(astro_id, authorization)

    is_busy = bool(req.isBusy)
    db = get_db()
    found = False
    if db is not None:
        try:
            result = await db.astrologers.update_one(
                {"id": astro_id},
                {"$set": {"isOnline": req.isOnline, "isBusy": is_busy}}
            )
            if result.matched_count > 0:
                found = True
        except PyMongoError as exc:
            logger.warning("Failed to update status for %s in MongoDB: %s", astro_id, exc)
            raise HTTPException(status_code=503, detail="Database error while updating astrologer status")

    if not found and not any(a["id"] == astro_id for a in ASTROLOGERS_SEED):
        raise HTTPException(status_code=404, detail="Astrologer not found")

    return {"status": "success", "isOnline": req.isOnline, "isBusy": is_busy}

@router.get("/{astro_id}/dashboard")
async def get_astrologer_dashboard(
    astro_id: str,
    authorization: Optional[str] = Header(default=None),
):
    _verify_astrologer_auth(astro_id, authorization)

    astro = None
    db = get_db()
    if db is not None:
        try:
            db_astro = await db.astrologers.find_one({"id": astro_id}, {"_id": 0})
            if db_astro:
                astro = {k: copy.deepcopy(v) for k, v in db_astro.items() if k != "_id"}
        except PyMongoError as exc:
            logger.warning("Failed to fetch dashboard for %s from MongoDB: %s", astro_id, exc)

    if astro is None:
        for a in ASTROLOGERS_SEED:
            if a["id"] == astro_id:
                astro = {k: copy.deepcopy(v) for k, v in a.items() if k != "_id"}
                break

    if astro is None:
        raise HTTPException(status_code=404, detail="Astrologer not found")

    # Simulated incoming consultation request for testing
    incoming_request = {
        "requestId": "req_8812",
        "seekerName": "Rohit Sharma",
        "type": "call",
        "maskedPhone": "+91 98XXX-XX210 (Masked Number)",
        "birthDetails": "18 May 1996, 11:30 AM at New Delhi",
        "durationRate": f"₹{astro.get('discountedPrice', 25)}/min",
        "lagna": "Leo (Simha)",
        "rashi": "Cancer (Karka)"
    }

    return {
        "astrologer": astro,
        "stats": {
            "todayEarnings": 4850,
            "totalEarnings": 128400,
            "todayCalls": 14,
            "todayChats": 22,
            "rating": astro.get("rating", 4.95),
            "walletPayout": 12450
        },
        "incomingRequest": incoming_request
    }

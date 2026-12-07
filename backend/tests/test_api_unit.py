import copy
import hashlib
import hmac
import os
import re
import sys
import time
import unittest
from contextlib import contextmanager
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi.testclient import TestClient
from pymongo.errors import PyMongoError

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import app.main as main_module
import app.routes.astrologers as astrologers_module
import app.routes.auth as auth_module
from app.routes.astrologers import create_astrologer_token
from app.routes.auth import verify_user_token
from app.seed_data import ASTROLOGERS_SEED, PRODUCTS_SEED

PRIVATE_FIELDS = {"_id", "phone", "email", "todayEarnings", "totalEarnings"}


def _make_mock_db(docs=None, find_one_doc=None, matched_count=1):
    """Create a mocked Mongo DB for astrologer collection operations."""
    docs = [] if docs is None else docs
    cursor = MagicMock()
    cursor.to_list = AsyncMock(return_value=docs)

    astrologers_col = MagicMock()
    astrologers_col.find.return_value = cursor
    astrologers_col.find_one = AsyncMock(return_value=find_one_doc)
    astrologers_col.insert_one = AsyncMock()
    astrologers_col.update_one = AsyncMock(return_value=MagicMock(matched_count=matched_count))
    astrologers_col.count_documents = AsyncMock(return_value=len(docs))

    db = MagicMock()
    db.astrologers = astrologers_col
    return db


@contextmanager
def _mock_client(mocked_astro_db=None, mocked_lifespan_db=None, mocked_auth_db=None):
    with (
        patch.object(main_module, "connect_to_mongo", AsyncMock()),
        patch.object(main_module, "close_mongo_connection", AsyncMock()),
        patch.object(main_module, "get_db", return_value=mocked_lifespan_db),
        patch.object(astrologers_module, "get_db", return_value=mocked_astro_db),
        patch.object(auth_module, "get_db", return_value=mocked_auth_db),
    ):
        with TestClient(main_module.app) as client:
            yield client


def _valid_register_payload(**overrides):
    payload = {
        "name": "Acharya Test",
        "phone": "9876543210",
        "email": "acharya.test@example.com",
        "skills": ["Vedic Astrology", "Kundli"],
        "languages": ["Hindi", "English"],
        "experienceYears": 10,
        "pricePerMinute": 50,
        "discountedPrice": 30,
        "bio": "Experienced Vedic astrologer.",
        "category": "Vedic",
        "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=256",
    }
    payload.update(overrides)
    return payload


class TestHealthEndpoint(unittest.TestCase):
    def test_health_returns_200_ok(self):
        with _mock_client() as client:
            response = client.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})


class TestAstrologersEndpoint(unittest.TestCase):
    def setUp(self):
        self.seed_snapshot = copy.deepcopy(ASTROLOGERS_SEED)

    def tearDown(self):
        self.assertEqual(ASTROLOGERS_SEED, self.seed_snapshot)

    def test_get_astrologers_strips_private_fields_and_uses_public_projection(self):
        db_docs = [
            {
                "_id": f"mongo_id_{idx}",
                "phone": f"987654321{idx}",
                "email": f"astro{idx}@example.com",
                "todayEarnings": 1500,
                "totalEarnings": 50000,
                **copy.deepcopy(item),
            }
            for idx, item in enumerate(self.seed_snapshot)
        ]
        mock_db = _make_mock_db(docs=db_docs)

        with _mock_client(mocked_astro_db=mock_db) as client:
            response = client.get("/api/astrologers")

        self.assertEqual(response.status_code, 200)
        mock_db.astrologers.find.assert_called_once_with({}, astrologers_module.PUBLIC_PROJECTION)
        payload = response.json()
        self.assertEqual(payload["total"], len(self.seed_snapshot))
        for item in payload["astrologers"]:
            for field in PRIVATE_FIELDS:
                self.assertNotIn(field, item)
        self.assertEqual(payload["astrologers"], self.seed_snapshot)

    def test_get_astrologers_empty_db_falls_back_to_seed(self):
        mock_db = _make_mock_db(docs=[])

        with _mock_client(mocked_astro_db=mock_db) as client:
            response = client.get("/api/astrologers")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["total"], len(self.seed_snapshot))
        self.assertEqual(payload["astrologers"], self.seed_snapshot)

    def test_get_astrologers_none_db_falls_back_to_seed(self):
        with _mock_client(mocked_astro_db=None) as client:
            response = client.get("/api/astrologers")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["total"], len(self.seed_snapshot))
        self.assertEqual(payload["astrologers"], self.seed_snapshot)

    def test_get_astrologers_db_exception_falls_back_to_seed(self):
        mock_db = MagicMock()
        mock_db.astrologers.find.side_effect = PyMongoError("db read failed")

        with _mock_client(mocked_astro_db=mock_db) as client:
            response = client.get("/api/astrologers")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["total"], len(self.seed_snapshot))
        self.assertEqual(payload["astrologers"], self.seed_snapshot)

    def test_seed_not_mutated_during_lifespan_insert_many_or_response_mutation(self):
        products_snapshot = copy.deepcopy(PRODUCTS_SEED)

        async def mutating_insert_many(docs):
            for idx, d in enumerate(docs):
                d["_id"] = f"inserted_{idx}"

        mock_lifespan_db = MagicMock()
        mock_lifespan_db.astrologers = MagicMock()
        mock_lifespan_db.astrologers.count_documents = AsyncMock(return_value=0)
        mock_lifespan_db.astrologers.insert_many = AsyncMock(side_effect=mutating_insert_many)
        mock_lifespan_db.products = MagicMock()
        mock_lifespan_db.products.insert_many = AsyncMock(side_effect=mutating_insert_many)

        with _mock_client(mocked_astro_db=None, mocked_lifespan_db=mock_lifespan_db) as client:
            astro_resp = client.get("/api/astrologers")
            mall_resp = client.get("/api/mall/products")

        self.assertEqual(astro_resp.status_code, 200)
        self.assertEqual(mall_resp.status_code, 200)

        returned_astros = astro_resp.json()["astrologers"]
        returned_astros[0]["skills"].append("Injected Skill")
        returned_astros[0]["_id"] = "leaked"

        returned_products = mall_resp.json()["products"]
        returned_products[0]["name"] = "Mutated Product"
        returned_products[0]["_id"] = "leaked_prod"

        for seed_item in ASTROLOGERS_SEED:
            self.assertNotIn("_id", seed_item)
        for seed_product in PRODUCTS_SEED:
            self.assertNotIn("_id", seed_product)
        self.assertEqual(ASTROLOGERS_SEED, self.seed_snapshot)
        self.assertEqual(PRODUCTS_SEED, products_snapshot)
        mock_lifespan_db.astrologers.insert_many.assert_awaited_once()
        mock_lifespan_db.products.insert_many.assert_awaited_once()


class TestAstrologerDetailEndpoint(unittest.TestCase):
    def setUp(self):
        self.seed_snapshot = copy.deepcopy(ASTROLOGERS_SEED)

    def tearDown(self):
        self.assertEqual(ASTROLOGERS_SEED, self.seed_snapshot)

    def test_get_astrologer_detail_strips_private_fields(self):
        doc = {
            "_id": "mongo_id_1",
            "phone": "9876543210",
            "email": "raghav@example.com",
            "todayEarnings": 2400,
            "totalEarnings": 99000,
            **copy.deepcopy(self.seed_snapshot[0]),
        }
        mock_db = _make_mock_db(find_one_doc=doc)

        with _mock_client(mocked_astro_db=mock_db) as client:
            response = client.get("/api/astrologers/astro_1")

        self.assertEqual(response.status_code, 200)
        mock_db.astrologers.find_one.assert_awaited_once_with(
            {"id": "astro_1"}, astrologers_module.PUBLIC_PROJECTION
        )
        payload = response.json()
        for field in PRIVATE_FIELDS:
            self.assertNotIn(field, payload)
        self.assertEqual(payload, self.seed_snapshot[0])

    def test_get_astrologer_detail_seed_fallback_when_db_none(self):
        with _mock_client(mocked_astro_db=None) as client:
            response = client.get("/api/astrologers/astro_1")

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        for field in PRIVATE_FIELDS:
            self.assertNotIn(field, payload)
        self.assertEqual(payload["id"], "astro_1")

    def test_get_astrologer_detail_returns_404_on_unknown(self):
        mock_db = _make_mock_db(find_one_doc=None)

        with _mock_client(mocked_astro_db=mock_db) as client:
            resp_db = client.get("/api/astrologers/astro_nonexistent_999")

        with _mock_client(mocked_astro_db=None) as client:
            resp_none = client.get("/api/astrologers/astro_nonexistent_999")

        self.assertEqual(resp_db.status_code, 404)
        self.assertEqual(resp_db.json(), {"detail": "Astrologer not found"})
        self.assertEqual(resp_none.status_code, 404)
        self.assertEqual(resp_none.json(), {"detail": "Astrologer not found"})


class TestAstrologerRegisterEndpoint(unittest.TestCase):
    def test_register_astrologer_sets_offline_pending_and_strips_private_fields(self):
        mock_db = _make_mock_db()
        payload = _valid_register_payload()

        with _mock_client(mocked_astro_db=mock_db) as client:
            response = client.post("/api/astrologers/register", json=payload)

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["status"], "success")
        astro = body["astrologer"]
        self.assertIn("token", body)
        self.assertEqual(body["token"], create_astrologer_token(astro["id"]))
        self.assertRegex(body["token"], rf"^{re.escape(astro['id'])}\.[0-9a-f]{{64}}$")
        self.assertIs(astro["isOnline"], False)
        self.assertIs(astro["isBusy"], False)
        self.assertEqual(astro["badge"], "Pending Verification")
        for field in PRIVATE_FIELDS:
            self.assertNotIn(field, astro)

        mock_db.astrologers.insert_one.assert_awaited_once()
        inserted_doc = mock_db.astrologers.insert_one.await_args.args[0]
        self.assertIs(inserted_doc["isOnline"], False)
        self.assertEqual(inserted_doc["badge"], "Pending Verification")
        self.assertEqual(inserted_doc["phone"], payload["phone"])

    def test_register_astrologer_422_on_bad_phone(self):
        bad_phones = ["12345", "5123456789", "987654321a", "98765432101"]
        with _mock_client() as client:
            for phone in bad_phones:
                with self.subTest(phone=phone):
                    resp = client.post(
                        "/api/astrologers/register",
                        json=_valid_register_payload(phone=phone),
                    )
                    self.assertEqual(resp.status_code, 422)

    def test_register_astrologer_422_on_bad_price(self):
        bad_price_cases = [
            {"pricePerMinute": 0, "discountedPrice": None},
            {"pricePerMinute": -10, "discountedPrice": None},
            {"pricePerMinute": 10001, "discountedPrice": None},
            {"pricePerMinute": 30, "discountedPrice": 50},
        ]
        with _mock_client() as client:
            for case in bad_price_cases:
                with self.subTest(case=case):
                    resp = client.post(
                        "/api/astrologers/register",
                        json=_valid_register_payload(**case),
                    )
                    self.assertEqual(resp.status_code, 422)

    def test_register_astrologer_422_on_bad_category(self):
        with _mock_client() as client:
            resp = client.post(
                "/api/astrologers/register",
                json=_valid_register_payload(category="Palmistry"),
            )
        self.assertEqual(resp.status_code, 422)

    def test_register_astrologer_422_on_bad_url(self):
        bad_urls = [
            "http://example.com/avatar.jpg",
            "javascript:alert(1)",
            "not-a-url",
            "https://example.com/bad avatar.jpg",
            "https:///missing-host.jpg",
        ]
        with _mock_client() as client:
            for url in bad_urls:
                with self.subTest(url=url):
                    resp = client.post(
                        "/api/astrologers/register",
                        json=_valid_register_payload(avatar=url),
                    )
                    self.assertEqual(resp.status_code, 422)


class TestAstrologerProtectedEndpoints(unittest.TestCase):
    def test_create_astrologer_token_hmac_sha256_format_and_secret_binding(self):
        with patch.dict(os.environ, {"JWT_SECRET": "unit-test-secret-key"}, clear=False):
            token = create_astrologer_token("astro_1")
            expected_sig = hmac.new(
                b"unit-test-secret-key", b"astro_1", hashlib.sha256
            ).hexdigest()
            self.assertEqual(token, f"astro_1.{expected_sig}")
            self.assertRegex(token, r"^astro_1\.[0-9a-f]{64}$")
            self.assertNotEqual(token, create_astrologer_token("astro_2"))

        with patch.dict(os.environ, {"JWT_SECRET": "other-secret-key"}, clear=False):
            other_secret_token = create_astrologer_token("astro_1")
        self.assertNotEqual(token, other_secret_token)

    def test_status_and_dashboard_401_without_valid_bearer_or_forged_token(self):
        valid_token = create_astrologer_token("astro_1")
        flipped_last = "0" if valid_token[-1] != "0" else "1"
        tampered_sig_token = valid_token[:-1] + flipped_last

        with patch.dict(os.environ, {"JWT_SECRET": "different-signing-secret"}, clear=False):
            wrong_secret_token = create_astrologer_token("astro_1")

        invalid_headers = [
            {},
            {"Authorization": "Basic abc123"},
            {"Authorization": "Bearer "},
            {"Authorization": "Bearer invalid_token_format"},
            {"Authorization": f"Bearer astro_1.{'0' * 64}"},
            {"Authorization": f"Bearer astro_1.{'z' * 64}"},
            {"Authorization": f"Bearer .{'0' * 64}"},
            {"Authorization": f"Bearer {tampered_sig_token}"},
            {"Authorization": f"Bearer {wrong_secret_token}"},
        ]
        with _mock_client() as client:
            for headers in invalid_headers:
                with self.subTest(headers=headers):
                    status_resp = client.post(
                        "/api/astrologers/astro_1/status",
                        json={"isOnline": True, "isBusy": False},
                        headers=headers,
                    )
                    dash_resp = client.get(
                        "/api/astrologers/astro_1/dashboard",
                        headers=headers,
                    )
                    self.assertEqual(status_resp.status_code, 401)
                    self.assertEqual(dash_resp.status_code, 401)

    def test_status_and_dashboard_403_wrong_token(self):
        wrong_headers = {"Authorization": f"Bearer {create_astrologer_token('astro_2')}"}
        with _mock_client() as client:
            status_resp = client.post(
                "/api/astrologers/astro_1/status",
                json={"isOnline": True, "isBusy": False},
                headers=wrong_headers,
            )
            dash_resp = client.get(
                "/api/astrologers/astro_1/dashboard",
                headers=wrong_headers,
            )

        self.assertEqual(status_resp.status_code, 403)
        self.assertEqual(dash_resp.status_code, 403)

    def test_status_and_dashboard_404_missing_astrologer(self):
        mock_db = _make_mock_db(find_one_doc=None, matched_count=0)
        headers = {"Authorization": f"Bearer {create_astrologer_token('astro_missing')}"}

        with _mock_client(mocked_astro_db=mock_db) as client:
            status_resp = client.post(
                "/api/astrologers/astro_missing/status",
                json={"isOnline": True, "isBusy": False},
                headers=headers,
            )
            dash_resp = client.get(
                "/api/astrologers/astro_missing/dashboard",
                headers=headers,
            )

        self.assertEqual(status_resp.status_code, 404)
        self.assertEqual(dash_resp.status_code, 404)

    def test_update_status_200_valid(self):
        mock_db = _make_mock_db(matched_count=1)
        headers = {"Authorization": f"Bearer {create_astrologer_token('astro_1')}"}

        with _mock_client(mocked_astro_db=mock_db) as client:
            response = client.post(
                "/api/astrologers/astro_1/status",
                json={"isOnline": True, "isBusy": False},
                headers=headers,
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {"status": "success", "isOnline": True, "isBusy": False},
        )
        mock_db.astrologers.update_one.assert_awaited_once_with(
            {"id": "astro_1"},
            {"$set": {"isOnline": True, "isBusy": False}},
        )

    def test_get_dashboard_200_valid(self):
        doc = {"_id": "mongo_id_1", **copy.deepcopy(ASTROLOGERS_SEED[0])}
        mock_db = _make_mock_db(find_one_doc=doc)
        headers = {"Authorization": f"Bearer {create_astrologer_token('astro_1')}"}

        with _mock_client(mocked_astro_db=mock_db) as client:
            response = client.get("/api/astrologers/astro_1/dashboard", headers=headers)

        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertNotIn("_id", payload["astrologer"])
        self.assertEqual(payload["astrologer"]["id"], "astro_1")
        self.assertIn("stats", payload)
        self.assertIn("incomingRequest", payload)
        mock_db.astrologers.find_one.assert_awaited_once_with({"id": "astro_1"}, {"_id": 0})


class TestCorsPolicy(unittest.TestCase):
    def test_cors_headers_allowed_origins(self):
        allowed_origins = [
            "https://astroprakash-frontend.onrender.com",
            "https://astroprakash.vercel.app",
            "http://localhost:3000",
        ]
        with _mock_client() as client:
            for origin in allowed_origins:
                with self.subTest(origin=origin):
                    response = client.get("/api/astrologers", headers={"Origin": origin})
                    self.assertEqual(response.status_code, 200)
                    self.assertEqual(
                        response.headers.get("access-control-allow-origin"),
                        origin,
                    )
                    self.assertEqual(
                        response.headers.get("access-control-allow-credentials"),
                        "true",
                    )

    def test_cors_headers_disallowed_origins_rejected(self):
        disallowed_origins = [
            "https://evil.vercel.app",
            "https://evil.example.com",
        ]
        with _mock_client() as client:
            for origin in disallowed_origins:
                with self.subTest(origin=origin):
                    response = client.get("/api/astrologers", headers={"Origin": origin})
                    self.assertEqual(response.status_code, 200)
                    self.assertIsNone(response.headers.get("access-control-allow-origin"))


def _make_auth_mock_db(find_one_doc=None):
    users_col = MagicMock()
    users_col.find_one = AsyncMock(return_value=find_one_doc)
    users_col.insert_one = AsyncMock()
    users_col.update_one = AsyncMock(return_value=MagicMock(matched_count=1))

    db = MagicMock()
    db.users = users_col
    return db


class _AuthTestBase(unittest.TestCase):
    def setUp(self):
        auth_module.OTP_STORE.clear()
        auth_module.IN_MEMORY_USERS.clear()
        auth_module.IN_MEMORY_PHONE_USERS.clear()

    def tearDown(self):
        auth_module.OTP_STORE.clear()
        auth_module.IN_MEMORY_USERS.clear()
        auth_module.IN_MEMORY_PHONE_USERS.clear()


class TestPublicStatsEndpoint(unittest.TestCase):
    def test_get_public_stats_returns_db_counts(self):
        mock_db = MagicMock()
        mock_db.astrologers = MagicMock()
        mock_db.astrologers.count_documents = AsyncMock(side_effect=[0, 125])
        mock_db.astrologers.insert_many = AsyncMock()
        mock_db.products = MagicMock()
        mock_db.products.insert_many = AsyncMock()
        mock_db.consultations = MagicMock()
        mock_db.consultations.count_documents = AsyncMock(return_value=480)
        mock_db.users = MagicMock()
        mock_db.users.count_documents = AsyncMock(return_value=950)

        with _mock_client(mocked_lifespan_db=mock_db) as client:
            response = client.get("/api/stats/public")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {
                "astrologersCount": 125,
                "consultationsCount": 480,
                "seekersCount": 950,
            },
        )

    def test_get_public_stats_fallback_when_db_none(self):
        with _mock_client(mocked_lifespan_db=None) as client:
            response = client.get("/api/stats/public")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {
                "astrologersCount": len(ASTROLOGERS_SEED),
                "consultationsCount": 0,
                "seekersCount": 0,
            },
        )

    def test_get_public_stats_fallback_on_db_exception(self):
        mock_db = MagicMock()
        mock_db.astrologers = MagicMock()
        mock_db.astrologers.count_documents = AsyncMock(
            side_effect=[1, PyMongoError("stats count failed")]
        )
        mock_db.consultations = MagicMock()
        mock_db.consultations.count_documents = AsyncMock(return_value=10)
        mock_db.users = MagicMock()
        mock_db.users.count_documents = AsyncMock(return_value=20)

        with _mock_client(mocked_lifespan_db=mock_db) as client:
            response = client.get("/api/stats/public")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {
                "astrologersCount": len(ASTROLOGERS_SEED),
                "consultationsCount": 0,
                "seekersCount": 0,
            },
        )


class TestEmailSignupEndpoint(_AuthTestBase):
    def test_email_signup_200_success_and_no_password_hash(self):
        mock_db = _make_auth_mock_db(find_one_doc=None)
        payload = {
            "name": "  Asha Verma ",
            "email": "  Asha@Example.com ",
            "password": "StrongPassword123",
            "phone": "9876543210",
            "gender": "female",
            "dob": "1996-05-10",
            "tob": "08:30",
            "pob": "Varanasi, India",
        }

        with (
            patch.dict(os.environ, {"JWT_SECRET": "unit-auth-secret"}, clear=False),
            _mock_client(mocked_auth_db=mock_db) as client,
        ):
            response = client.post("/api/auth/email/signup", json=payload)

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["status"], "success")
        self.assertIn("token", body)
        self.assertNotIn("passwordHash", body)

        user = body["user"]
        self.assertNotIn("passwordHash", user)
        self.assertNotIn("_id", user)
        self.assertEqual(user["email"], "asha@example.com")
        self.assertEqual(user["name"], "Asha Verma")
        self.assertEqual(user["authProvider"], "email")
        self.assertEqual(user["walletBalance"], 100)

        with patch.dict(os.environ, {"JWT_SECRET": "unit-auth-secret"}, clear=False):
            claims = verify_user_token(body["token"])
        self.assertEqual(claims["sub"], user["id"])
        self.assertEqual(claims["type"], "user")

        mock_db.users.insert_one.assert_awaited_once()
        inserted = mock_db.users.insert_one.await_args.args[0]
        self.assertTrue(inserted["passwordHash"].startswith("pbkdf2_sha256$"))
        self.assertNotEqual(inserted["passwordHash"], payload["password"])

    def test_email_signup_409_duplicate_email(self):
        mock_db = _make_auth_mock_db(
            find_one_doc={"id": "existing_1", "email": "asha@example.com"}
        )
        payload = {
            "name": "Asha Verma",
            "email": "Asha@Example.com",
            "password": "StrongPassword123",
        }

        with _mock_client(mocked_auth_db=mock_db) as client:
            response = client.post("/api/auth/email/signup", json=payload)

        self.assertEqual(response.status_code, 409)
        mock_db.users.insert_one.assert_not_awaited()

    def test_email_signup_422_weak_password(self):
        mock_db = _make_auth_mock_db(find_one_doc=None)
        payload = {
            "name": "Asha Verma",
            "email": "asha@example.com",
            "password": "short",
        }

        with _mock_client(mocked_auth_db=mock_db) as client:
            response = client.post("/api/auth/email/signup", json=payload)

        self.assertEqual(response.status_code, 422)

    def test_email_signup_422_bad_email(self):
        mock_db = _make_auth_mock_db(find_one_doc=None)
        payload = {
            "name": "Asha Verma",
            "email": "not-an-email",
            "password": "StrongPassword123",
        }

        with _mock_client(mocked_auth_db=mock_db) as client:
            response = client.post("/api/auth/email/signup", json=payload)

        self.assertEqual(response.status_code, 422)


class TestEmailLoginEndpoint(_AuthTestBase):
    def test_email_login_200_success_with_hmac_token(self):
        pw_hash = auth_module._hash_password("StrongPassword123")
        user_doc = {
            "_id": "mongo_user_1",
            "id": "user_abc123",
            "name": "Asha Verma",
            "email": "asha@example.com",
            "passwordHash": pw_hash,
            "walletBalance": 100,
            "authProvider": "email",
        }
        mock_db = _make_auth_mock_db(find_one_doc=user_doc)

        with (
            patch.dict(os.environ, {"JWT_SECRET": "unit-auth-secret"}, clear=False),
            _mock_client(mocked_auth_db=mock_db) as client,
        ):
            response = client.post(
                "/api/auth/email/login",
                json={"email": "  ASHA@example.com ", "password": "StrongPassword123"},
            )

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["status"], "success")
        self.assertNotIn("passwordHash", body["user"])
        self.assertNotIn("_id", body["user"])
        self.assertEqual(body["user"]["id"], "user_abc123")

        with patch.dict(os.environ, {"JWT_SECRET": "unit-auth-secret"}, clear=False):
            claims = verify_user_token(body["token"])
            self.assertEqual(claims["sub"], "user_abc123")
            self.assertEqual(claims["type"], "user")
            with self.assertRaises(ValueError):
                with patch.dict(os.environ, {"JWT_SECRET": "wrong-secret"}, clear=False):
                    verify_user_token(body["token"])

    def test_email_login_401_wrong_password_or_email(self):
        pw_hash = auth_module._hash_password("StrongPassword123")
        user_doc = {
            "id": "user_abc123",
            "name": "Asha Verma",
            "email": "asha@example.com",
            "passwordHash": pw_hash,
        }
        mock_db_existing = _make_auth_mock_db(find_one_doc=user_doc)
        mock_db_missing = _make_auth_mock_db(find_one_doc=None)

        with _mock_client(mocked_auth_db=mock_db_existing) as client:
            wrong_pw_resp = client.post(
                "/api/auth/email/login",
                json={"email": "asha@example.com", "password": "WrongPassword!"},
            )

        with _mock_client(mocked_auth_db=mock_db_missing) as client:
            wrong_email_resp = client.post(
                "/api/auth/email/login",
                json={"email": "missing@example.com", "password": "StrongPassword123"},
            )

        self.assertEqual(wrong_pw_resp.status_code, 401)
        self.assertEqual(wrong_email_resp.status_code, 401)


class TestGoogleAuthEndpoint(_AuthTestBase):
    def test_google_auth_503_when_client_id_unset(self):
        with (
            patch.dict(os.environ, {"GOOGLE_CLIENT_ID": ""}, clear=False),
            _mock_client() as client,
        ):
            response = client.post(
                "/api/auth/google",
                json={"credential": "mock-google-id-token"},
            )

        self.assertEqual(response.status_code, 503)

    def test_google_auth_200_when_tokeninfo_valid(self):
        client_id = "unit-test-google-client.apps.googleusercontent.com"
        mock_db = _make_auth_mock_db(find_one_doc=None)

        mock_tokeninfo_resp = MagicMock()
        mock_tokeninfo_resp.status_code = 200
        mock_tokeninfo_resp.json.return_value = {
            "aud": client_id,
            "email_verified": "true",
            "email": "seeker.google@example.com",
            "name": "Google Seeker",
            "picture": "https://example.com/avatar.png",
            "sub": "google-sub-999",
        }

        mock_http_client = MagicMock()
        mock_http_client.get = AsyncMock(return_value=mock_tokeninfo_resp)
        mock_http_cm = MagicMock()
        mock_http_cm.__aenter__ = AsyncMock(return_value=mock_http_client)
        mock_http_cm.__aexit__ = AsyncMock(return_value=False)

        with (
            patch.dict(
                os.environ,
                {"GOOGLE_CLIENT_ID": client_id, "JWT_SECRET": "unit-auth-secret"},
                clear=False,
            ),
            patch.object(auth_module.httpx, "AsyncClient", return_value=mock_http_cm),
            _mock_client(mocked_auth_db=mock_db) as client,
        ):
            response = client.post(
                "/api/auth/google",
                json={"credential": "valid-google-id-token"},
            )

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["status"], "success")
        self.assertEqual(body["user"]["email"], "seeker.google@example.com")
        self.assertEqual(body["user"]["authProvider"], "google")
        self.assertNotIn("passwordHash", body["user"])
        self.assertNotIn("_id", body["user"])
        with patch.dict(os.environ, {"JWT_SECRET": "unit-auth-secret"}, clear=False):
            claims = verify_user_token(body["token"])
        self.assertEqual(claims["sub"], body["user"]["id"])
        mock_db.users.insert_one.assert_awaited_once()


class TestOtpEndpoints(_AuthTestBase):
    def test_send_otp_30s_cooldown_returns_429(self):
        with _mock_client() as client:
            first = client.post("/api/auth/send-otp", json={"phone": "9876543210"})
            second = client.post("/api/auth/send-otp", json={"phone": "9876543210"})
            auth_module.OTP_STORE["9876543210"]["created_at"] -= 31
            after_cooldown = client.post("/api/auth/send-otp", json={"phone": "9876543210"})

        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.json()["expiresInSeconds"], 300)
        self.assertEqual(second.status_code, 429)
        self.assertIn("Retry-After", second.headers)
        self.assertEqual(after_cooldown.status_code, 200)

    def test_verify_otp_expired_returns_400(self):
        now = time.time()
        auth_module.OTP_STORE["9876543210"] = {
            "otp": "742915",
            "created_at": now - 400.0,
            "expires_at": now - 1.0,
            "attempts": 0,
        }

        with _mock_client() as client:
            response = client.post(
                "/api/auth/verify-otp",
                json={"phone": "9876543210", "otp": "742915"},
            )

        self.assertEqual(response.status_code, 400)
        self.assertIn("expired", response.json()["detail"].lower())
        self.assertNotIn("9876543210", auth_module.OTP_STORE)

    def test_verify_otp_wrong_otp_returns_400(self):
        now = time.time()
        auth_module.OTP_STORE["9876543210"] = {
            "otp": "742915",
            "created_at": now,
            "expires_at": now + 300.0,
            "attempts": 0,
        }

        with _mock_client() as client:
            response = client.post(
                "/api/auth/verify-otp",
                json={"phone": "9876543210", "otp": "000000"},
            )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(auth_module.OTP_STORE["9876543210"]["attempts"], 1)

    def test_verify_otp_no_123456_bypass(self):
        with _mock_client() as client:
            no_otp_resp = client.post(
                "/api/auth/verify-otp",
                json={"phone": "9876543210", "otp": "123456"},
            )

        now = time.time()
        auth_module.OTP_STORE["9876543210"] = {
            "otp": "742915",
            "created_at": now,
            "expires_at": now + 300.0,
            "attempts": 0,
        }
        with _mock_client() as client:
            mismatch_resp = client.post(
                "/api/auth/verify-otp",
                json={"phone": "9876543210", "otp": "123456"},
            )

        self.assertEqual(no_otp_resp.status_code, 400)
        self.assertEqual(mismatch_resp.status_code, 400)

    def test_verify_otp_200_valid_returns_hmac_token(self):
        mock_db = _make_auth_mock_db(find_one_doc=None)
        now = time.time()
        auth_module.OTP_STORE["9876543210"] = {
            "otp": "742915",
            "created_at": now,
            "expires_at": now + 300.0,
            "attempts": 0,
        }

        with (
            patch.dict(os.environ, {"JWT_SECRET": "unit-auth-secret"}, clear=False),
            _mock_client(mocked_auth_db=mock_db) as client,
        ):
            response = client.post(
                "/api/auth/verify-otp",
                json={"phone": "9876543210", "otp": "742915"},
            )

        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["status"], "success")
        self.assertNotIn("passwordHash", body["user"])
        self.assertNotIn("_id", body["user"])
        with patch.dict(os.environ, {"JWT_SECRET": "unit-auth-secret"}, clear=False):
            claims = verify_user_token(body["token"])
        self.assertEqual(claims["sub"], body["user"]["id"])
        self.assertNotIn("9876543210", auth_module.OTP_STORE)


class TestLegacyAuthEndpoints(_AuthTestBase):
    def test_legacy_signup_409_duplicate_phone(self):
        mock_db = _make_auth_mock_db(
            find_one_doc={"id": "existing_phone_1", "phone": "9876543210"}
        )
        payload = {
            "name": "Rohit Sharma",
            "phone": "9876543210",
            "password": "StrongPassword123",
        }

        with _mock_client(mocked_auth_db=mock_db) as client:
            db_dup_resp = client.post("/api/auth/signup", json=payload)

        self.assertEqual(db_dup_resp.status_code, 409)
        mock_db.users.insert_one.assert_not_awaited()

        with _mock_client(mocked_auth_db=None) as client:
            first_resp = client.post("/api/auth/signup", json=payload)
            mem_dup_resp = client.post("/api/auth/signup", json=payload)

        self.assertEqual(first_resp.status_code, 200)
        self.assertEqual(mem_dup_resp.status_code, 409)

    def test_legacy_login_401_wrong_password_missing_user_or_no_password_hash(self):
        pw_hash = auth_module._hash_password("StrongPassword123")
        user_with_pw = {
            "id": "user_legacy_1",
            "name": "Rohit Sharma",
            "phone": "9876543210",
            "email": "rohit@example.com",
            "passwordHash": pw_hash,
        }
        otp_only_user = {
            "id": "user_otp_1",
            "name": "OTP Seeker",
            "phone": "9998887776",
            "authProvider": "otp",
        }

        with _mock_client(mocked_auth_db=_make_auth_mock_db(find_one_doc=user_with_pw)) as client:
            wrong_pw_resp = client.post(
                "/api/auth/login",
                json={"phoneOrEmail": "9876543210", "password": "WrongPassword!"},
            )

        with _mock_client(mocked_auth_db=_make_auth_mock_db(find_one_doc=None)) as client:
            missing_user_resp = client.post(
                "/api/auth/login",
                json={"phoneOrEmail": "missing@example.com", "password": "StrongPassword123"},
            )

        with _mock_client(mocked_auth_db=_make_auth_mock_db(find_one_doc=otp_only_user)) as client:
            no_pw_hash_resp = client.post(
                "/api/auth/login",
                json={"phoneOrEmail": "9998887776", "password": "StrongPassword123"},
            )

        self.assertEqual(wrong_pw_resp.status_code, 401)
        self.assertEqual(missing_user_resp.status_code, 401)
        self.assertEqual(no_pw_hash_resp.status_code, 401)


if __name__ == "__main__":
    unittest.main(verbosity=2)

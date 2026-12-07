import copy
import logging
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.config import settings
from app.database import connect_to_mongo, close_mongo_connection, get_db
from app.seed_data import ASTROLOGERS_SEED, PRODUCTS_SEED
from app.routes import (
    astrologers, kundli, matching, ai_astrologer,
    horoscope, panchang, mall, consultation, auth, payment
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("astroprakash")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing AstroPrakash Backend...")
    await connect_to_mongo()
    db = get_db()
    if db is not None:
        try:
            count = await db.astrologers.count_documents({})
            if count == 0:
                logger.info("Seeding initial Astrologers and AstroMall data into MongoDB...")
                await db.astrologers.insert_many([copy.deepcopy(item) for item in ASTROLOGERS_SEED])
                await db.products.insert_many([copy.deepcopy(item) for item in PRODUCTS_SEED])
        except Exception as e:
            logger.warning(f"Error during seeding: {e}")
    yield
    await close_mongo_connection()

app = FastAPI(
    title="AstroPrakash API",
    description="Vedic Astrology, Kundli, Razorpay Payment & Prakash AI Platform Backend",
    version="1.0.0",
    lifespan=lifespan
)

def _get_allowed_origins() -> list[str]:
    raw_origins = os.getenv("ALLOWED_ORIGINS", "")
    origins = [o.strip() for o in raw_origins.split(",") if o.strip() and o.strip() != "*"]
    if not origins:
        origins = ["https://astroprakash-frontend.onrender.com"]
    if os.getenv("ENVIRONMENT", "development").lower() != "production":
        for dev_origin in ("http://localhost:3000", "http://127.0.0.1:3000"):
            if dev_origin not in origins:
                origins.append(dev_origin)
    return origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_allowed_origins(),
    allow_origin_regex=r"^https://astroprakash(-[a-z0-9-]+)?\.vercel\.app$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

# Include Routers
app.include_router(auth.router)
app.include_router(payment.router)
app.include_router(astrologers.router)
app.include_router(kundli.router)
app.include_router(matching.router)
app.include_router(ai_astrologer.router)
app.include_router(horoscope.router)
app.include_router(panchang.router)
app.include_router(mall.router)
app.include_router(consultation.router)

@app.get("/")
async def root():
    return {
        "app": "AstroPrakash",
        "tagline": "Divine Light of Vedic Wisdom & AI Astrological Discernment",
        "status": "online",
        "version": "1.0.0"
    }

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.get("/api/stats/public")
async def get_public_stats():
    db = get_db()
    astrologers_count = len(ASTROLOGERS_SEED)
    consultations_count = 0
    seekers_count = 0

    if db is not None:
        try:
            astrologers_count = int(await db.astrologers.count_documents({}))
            consultations_count = int(await db.consultations.count_documents({}))
            seekers_count = int(await db.users.count_documents({}))
        except Exception as exc:
            logger.warning("Failed to fetch public stats from MongoDB: %s", exc)
            astrologers_count = len(ASTROLOGERS_SEED)
            consultations_count = 0
            seekers_count = 0

    return {
        "astrologersCount": astrologers_count,
        "consultationsCount": consultations_count,
        "seekersCount": seekers_count,
    }

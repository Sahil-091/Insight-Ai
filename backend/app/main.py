"""Insight AI backend entrypoint.

Run locally with:
    uvicorn app.main:app --reload
"""

from dotenv import load_dotenv

load_dotenv()
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.base import Base
from app.database.session import engine
from app.routers import chat, cleaning, datasets, eda, insights, ml, reports, users


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Database schema is managed by Alembic
    yield


app = FastAPI(
    debug=True,
    title="Insight AI API",
    description="Automated data cleaning, EDA, and statistics for uploaded datasets.",
    version="0.1.0",
    lifespan=lifespan,
)

# Comma-separated list in CORS_ORIGINS, e.g.:
#   CORS_ORIGINS=http://localhost:3000,https://insight-ai.vercel.app
# A hardcoded localhost origin here would silently stop working the moment
# the frontend is deployed -- Railway (or wherever this runs) needs the real
# Vercel URL in this env var, not just the local dev default.
_default_origins = "http://localhost:3000"
allowed_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", _default_origins).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(datasets.router)
app.include_router(cleaning.router)
app.include_router(eda.router)
app.include_router(insights.router)
app.include_router(chat.router)
app.include_router(ml.router)
app.include_router(reports.router)
app.include_router(users.router)


@app.get("/health")
def health_check():
    return {"status": "ok", "cors_origins": allowed_origins}

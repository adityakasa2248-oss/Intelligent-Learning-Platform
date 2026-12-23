"""FastAPI application entrypoint for PS-4 Intelligent Learning System."""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routes import analytics, assessments, auth, students, subjects, teachers
from app.seed_demo import ensure_initial_data_and_demo


@asynccontextmanager
async def lifespan(_: FastAPI):
    ensure_initial_data_and_demo()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Adaptive Concept-Level Assessment & Teacher Diagnostic Analytics using BKT, Response Prediction, EIG, and Misconception Detection.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(subjects.router)
app.include_router(assessments.router)
app.include_router(students.router)
app.include_router(teachers.router)
app.include_router(analytics.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "app": settings.APP_NAME}

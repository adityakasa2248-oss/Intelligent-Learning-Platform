"""Authentication routes."""
from fastapi import APIRouter, Depends
from app.schemas.auth import (
    AuthTokenResponse,
    LoginRequest,
    StudentRegisterRequest,
    TeacherRegisterRequest,
    UserResponse,
)
from app.services.auth_service import (
    authenticate_user,
    get_current_user,
    register_student,
    register_teacher,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/student/register", response_model=AuthTokenResponse)
def student_register(payload: StudentRegisterRequest):
    return register_student(
        full_name=payload.full_name,
        email=payload.email,
        password=payload.password,
        grade_level=payload.grade_level,
    )


@router.post("/teacher/register", response_model=AuthTokenResponse)
def teacher_register(payload: TeacherRegisterRequest):
    return register_teacher(
        full_name=payload.full_name,
        email=payload.email,
        password=payload.password,
        department=payload.department,
        setup_code=payload.setup_code,
    )


@router.post("/login", response_model=AuthTokenResponse)
def login(payload: LoginRequest):
    return authenticate_user(payload.email, payload.password, payload.role)


@router.post("/logout")
def logout(current_user: dict = Depends(get_current_user)):
    return {"message": "Logged out successfully", "user_id": current_user["id"]}


@router.get("/me", response_model=UserResponse)
def me(current_user: dict = Depends(get_current_user)):
    return current_user

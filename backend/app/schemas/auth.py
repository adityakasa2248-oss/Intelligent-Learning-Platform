"""Authentication and user schemas."""
from pydantic import BaseModel, Field


class StudentRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=160)
    password: str = Field(..., min_length=6, max_length=128)
    grade_level: str = Field(..., min_length=1, max_length=40)


class TeacherRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=160)
    password: str = Field(..., min_length=6, max_length=128)
    department: str = Field(default="All Subjects", max_length=80)
    setup_code: str = Field(..., min_length=4)


class LoginRequest(BaseModel):
    email: str
    password: str
    role: str | None = None  # optional hint: "student" or "teacher"


class UserResponse(BaseModel):
    id: str
    full_name: str
    email: str
    role: str
    grade_level: str | None = None
    department: str | None = None
    created_at: str
    status: str = "active"
    is_demo: bool = False


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

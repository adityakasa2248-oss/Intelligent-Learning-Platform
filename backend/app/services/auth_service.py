"""Authentication, password hashing, JWT, and RBAC dependencies."""
from datetime import datetime, timedelta, timezone
import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.config import settings
from app.utils.json_store import store

security = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, role: str, email: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": user_id,
        "role": role,
        "email": email,
        "exp": expire,
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token has expired") from exc
    except jwt.InvalidTokenError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication token") from exc


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _sanitize_user(record: dict, role: str) -> dict:
    return {
        "id": record["id"],
        "full_name": record["full_name"],
        "email": record["email"],
        "role": role,
        "grade_level": record.get("grade_level"),
        "department": record.get("department"),
        "created_at": record["created_at"],
        "status": record.get("status", "active"),
        "is_demo": record.get("is_demo", False),
    }


def register_student(full_name: str, email: str, password: str, grade_level: str) -> dict:
    norm_email = _normalize_email(email)
    teachers = store.read("teachers.json", default=[])
    default_teacher_id = teachers[0]["id"] if teachers else "TCH-0001"

    def _updater(students: list[dict]) -> list[dict]:
        if any(_normalize_email(s["email"]) == norm_email for s in students):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")
        if any(_normalize_email(t["email"]) == norm_email for t in teachers):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

        seq = len(students) + 1
        existing_ids = {s["id"] for s in students}
        while f"STU-2026-{seq:04d}" in existing_ids:
            seq += 1
        new_student = {
            "id": f"STU-2026-{seq:04d}",
            "full_name": full_name.strip(),
            "email": norm_email,
            "password_hash": hash_password(password),
            "grade_level": grade_level.strip(),
            "assigned_teacher_id": default_teacher_id,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "status": "active",
            "is_demo": False,
        }
        students.append(new_student)
        return students

    updated_students = store.update("students.json", _updater, default=[])
    created = next(s for s in updated_students if s["email"] == norm_email)
    token = create_access_token(created["id"], "student", created["email"])
    return {"access_token": token, "token_type": "bearer", "user": _sanitize_user(created, "student")}


def register_teacher(full_name: str, email: str, password: str, department: str, setup_code: str) -> dict:
    if setup_code.strip() != settings.TEACHER_SETUP_CODE:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid teacher setup code")

    norm_email = _normalize_email(email)
    students = store.read("students.json", default=[])

    def _updater(teachers: list[dict]) -> list[dict]:
        if any(_normalize_email(t["email"]) == norm_email for t in teachers):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")
        if any(_normalize_email(s["email"]) == norm_email for s in students):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

        seq = len(teachers) + 1
        existing_ids = {t["id"] for t in teachers}
        while f"TCH-{seq:04d}" in existing_ids:
            seq += 1
        new_teacher = {
            "id": f"TCH-{seq:04d}",
            "full_name": full_name.strip(),
            "email": norm_email,
            "password_hash": hash_password(password),
            "department": department.strip() or "All Subjects",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "status": "active",
            "is_demo": False,
        }
        teachers.append(new_teacher)
        return teachers

    updated_teachers = store.update("teachers.json", _updater, default=[])
    created = next(t for t in updated_teachers if t["email"] == norm_email)
    token = create_access_token(created["id"], "teacher", created["email"])
    return {"access_token": token, "token_type": "bearer", "user": _sanitize_user(created, "teacher")}


def authenticate_user(email: str, password: str, role_hint: str | None = None) -> dict:
    norm_email = _normalize_email(email)
    students = store.read("students.json", default=[])
    teachers = store.read("teachers.json", default=[])

    if role_hint != "teacher":
        for s in students:
            if _normalize_email(s["email"]) == norm_email and verify_password(password, s["password_hash"]):
                token = create_access_token(s["id"], "student", s["email"])
                return {"access_token": token, "token_type": "bearer", "user": _sanitize_user(s, "student")}

    if role_hint != "student":
        for t in teachers:
            if _normalize_email(t["email"]) == norm_email and verify_password(password, t["password_hash"]):
                token = create_access_token(t["id"], "teacher", t["email"])
                return {"access_token": token, "token_type": "bearer", "user": _sanitize_user(t, "teacher")}

    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")


def get_current_user(credentials: HTTPAuthorizationCredentials | None = Depends(security)) -> dict:
    if credentials is None or not credentials.credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")

    payload = decode_token(credentials.credentials)
    user_id = payload.get("sub")
    role = payload.get("role")

    if role == "student":
        students = store.read("students.json", default=[])
        user = next((s for s in students if s["id"] == user_id), None)
        if user:
            return _sanitize_user(user, "student")
    elif role == "teacher":
        teachers = store.read("teachers.json", default=[])
        user = next((t for t in teachers if t["id"] == user_id), None)
        if user:
            return _sanitize_user(user, "teacher")

    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account not found")


def require_student(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user["role"] != "student":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Student access required")
    return current_user


def require_teacher(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user["role"] != "teacher":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Teacher access required")
    return current_user

"""End-to-end FastAPI API tests for Student, Teacher, Auth, RBAC, 5 Subjects, and CSV Export."""
import shutil
import pytest
from fastapi.testclient import TestClient
from app.config import DATA_DIR, settings
from app.main import app
from app.utils.json_store import store


@pytest.fixture()
def client(tmp_path, monkeypatch):
    shutil.copy2(DATA_DIR / "subjects.json", tmp_path / "subjects.json")
    shutil.copy2(DATA_DIR / "questions.json", tmp_path / "questions.json")
    monkeypatch.setattr(store, "data_dir", tmp_path)
    monkeypatch.setattr(store, "backup_dir", tmp_path / "backups")
    (tmp_path / "backups").mkdir(exist_ok=True)
    for fname in ["students.json", "teachers.json", "attempts.json", "mastery.json", "misconceptions.json", "cycles.json", "assessments.json"]:
        store.write(fname, [])

    with TestClient(app) as c:
        yield c


def test_full_student_and_teacher_workflows(client):
    # 1. Register Teacher
    t_res = client.post(
        "/api/auth/teacher/register",
        json={
            "full_name": "Prof. Test Teacher",
            "email": "prof@test.edu",
            "password": "Password123",
            "department": "STEM",
            "setup_code": settings.TEACHER_SETUP_CODE,
        },
    )
    assert t_res.status_code == 200
    t_token = t_res.json()["access_token"]
    t_headers = {"Authorization": f"Bearer {t_token}"}

    # 2. Register Student
    s_res = client.post(
        "/api/auth/student/register",
        json={
            "full_name": "Test Student",
            "email": "student@test.edu",
            "password": "Password123",
            "grade_level": "Grade 8",
        },
    )
    assert s_res.status_code == 200
    s_data = s_res.json()
    student_id = s_data["user"]["id"]
    s_headers = {"Authorization": f"Bearer {s_data['access_token']}"}

    # 3. RBAC check: student cannot access teacher endpoints
    assert client.get("/api/teachers/dashboard", headers=s_headers).status_code == 403

    # 4. Five subjects available
    subj_res = client.get("/api/subjects", headers=s_headers)
    assert subj_res.status_code == 200
    subjects = subj_res.json()
    assert len(subjects) == 5
    assert sum(s["question_count"] for s in subjects) == 542

    # 5. Student starts adaptive assessment, gets question, submits answer, finishes
    start_res = client.post("/api/assessments/start", json={"subject_id": "math"}, headers=s_headers)
    assert start_res.status_code == 200
    asm_id = start_res.json()["assessment"]["id"]

    q_res = client.get(f"/api/assessments/{asm_id}/next-question", headers=s_headers)
    assert q_res.status_code == 200
    qid = q_res.json()["question"]["id"]

    sub_res = client.post(
        "/api/assessments/submit-answer",
        json={"assessment_id": asm_id, "question_id": qid, "selected_option": "B"},
        headers=s_headers,
    )
    assert sub_res.status_code == 200
    assert "bkt_update" in sub_res.json()

    comp_res = client.post(f"/api/assessments/{asm_id}/complete", headers=s_headers)
    assert comp_res.status_code == 200
    assert comp_res.json()["assessment"]["questions_attempted"] == 1

    # 6. Primary Teacher (TCH-0001) views dashboard, searches student, opens full profile, exports CSV
    t1_login = client.post(
        "/api/auth/login",
        json={"email": "teacher@ps4.edu", "password": "Teacher@123", "role": "teacher"},
    )
    assert t1_login.status_code == 200
    t1_headers = {"Authorization": f"Bearer {t1_login.json()['access_token']}"}

    # Newly registered TCH-0002 should not see TCH-0001's students (RBAC isolation)
    t2_dash = client.get("/api/teachers/dashboard", headers=t_headers)
    assert t2_dash.status_code == 200
    assert t2_dash.json()["summary"]["total_assigned_students"] == 0

    td_res = client.get("/api/teachers/dashboard", headers=t1_headers)
    assert td_res.status_code == 200
    assert td_res.json()["summary"]["total_assigned_students"] >= 1

    search_res = client.get("/api/teachers/students?search=Test+Student", headers=t1_headers)
    assert search_res.status_code == 200
    assert any(r["id"] == student_id for r in search_res.json())

    prof_res = client.get(f"/api/teachers/students/{student_id}", headers=t1_headers)
    assert prof_res.status_code == 200
    prof = prof_res.json()
    assert len(prof["subject_performance"]) == 5
    assert len(prof["question_history"]) == 1
    assert len(prof["assessment_history"]) == 1

    csv_res = client.get(f"/api/teachers/students/{student_id}/export-csv", headers=t1_headers)
    assert csv_res.status_code == 200
    assert "PS-4 Intelligent Learning System - Student Report" in csv_res.text

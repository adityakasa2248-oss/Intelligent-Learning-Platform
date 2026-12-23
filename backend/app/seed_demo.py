"""Seed controlled demo accounts and sample learning histories (clearly marked is_demo=True)."""
from datetime import datetime, timezone
from app.services.assessment_service import complete_assessment, start_assessment, submit_answer
from app.services.auth_service import hash_password
from app.utils.json_store import store


def ensure_initial_data_and_demo():
    """Initialize empty JSON stores if missing and seed demo accounts once if empty."""
    for fname in [
        "students.json",
        "teachers.json",
        "attempts.json",
        "mastery.json",
        "misconceptions.json",
        "cycles.json",
        "assessments.json",
    ]:
        if not (store.data_dir / fname).exists():
            store.write(fname, [])

    teachers = store.read("teachers.json", default=[])
    if not teachers:
        teachers = [
            {
                "id": "TCH-0001",
                "full_name": "Prof. Ananya Sharma",
                "email": "teacher@ps4.edu",
                "password_hash": hash_password("Teacher@123"),
                "department": "All Subjects",
                "created_at": datetime.now(timezone.utc).isoformat(),
                "status": "active",
                "is_demo": True,
            }
        ]
        store.write("teachers.json", teachers)

    students = store.read("students.json", default=[])
    if not students:
        now = datetime.now(timezone.utc).isoformat()
        demo_students = [
            {
                "id": "STU-DEMO-0001",
                "full_name": "Aarav Patel",
                "email": "aarav@ps4.edu",
                "password_hash": hash_password("Student@123"),
                "grade_level": "Grade 7",
                "assigned_teacher_id": "TCH-0001",
                "created_at": now,
                "status": "active",
                "is_demo": True,
            },
            {
                "id": "STU-DEMO-0002",
                "full_name": "Diya Nair",
                "email": "diya@ps4.edu",
                "password_hash": hash_password("Student@123"),
                "grade_level": "Grade 8",
                "assigned_teacher_id": "TCH-0001",
                "created_at": now,
                "status": "active",
                "is_demo": True,
            },
            {
                "id": "STU-DEMO-0003",
                "full_name": "Rohan Verma",
                "email": "rohan@ps4.edu",
                "password_hash": hash_password("Student@123"),
                "grade_level": "Grade 9",
                "assigned_teacher_id": "TCH-0001",
                "created_at": now,
                "status": "active",
                "is_demo": True,
            },
        ]
        store.write("students.json", demo_students)

        # Simulate PS-4 motivating example: Aarav & Diya get similar overall scores
        # in Math & CS, but on completely different concepts & misconceptions!
        a1 = start_assessment("STU-DEMO-0001", "math")["assessment"]["id"]
        submit_answer("STU-DEMO-0001", a1, "MATH-002", "A")  # fraction add misconception
        submit_answer("STU-DEMO-0001", a1, "MATH-011", "A")  # correct
        submit_answer("STU-DEMO-0001", a1, "MATH-015", "C")  # fraction div misconception
        submit_answer("STU-DEMO-0001", a1, "MATH-003", "C")  # correct
        submit_answer("STU-DEMO-0001", a1, "MATH-001", "B")  # correct
        complete_assessment("STU-DEMO-0001", a1)

        a2 = start_assessment("STU-DEMO-0001", "cs")["assessment"]["id"]
        submit_answer("STU-DEMO-0001", a2, "CS-001", "C")
        submit_answer("STU-DEMO-0001", a2, "CS-002", "B")
        submit_answer("STU-DEMO-0001", a2, "CS-003", "B")
        complete_assessment("STU-DEMO-0001", a2)

        d1 = start_assessment("STU-DEMO-0002", "math")["assessment"]["id"]
        submit_answer("STU-DEMO-0002", d1, "MATH-002", "C")  # correct on fractions
        submit_answer("STU-DEMO-0002", d1, "MATH-005", "C")  # area vs perimeter misconception
        submit_answer("STU-DEMO-0002", d1, "MATH-013", "A")  # perimeter vs area misconception
        submit_answer("STU-DEMO-0002", d1, "MATH-003", "C")  # correct
        submit_answer("STU-DEMO-0002", d1, "MATH-001", "B")  # correct
        complete_assessment("STU-DEMO-0002", d1)

        d2 = start_assessment("STU-DEMO-0002", "sci")["assessment"]["id"]
        submit_answer("STU-DEMO-0002", d2, "SCI-001", "B")
        submit_answer("STU-DEMO-0002", d2, "SCI-007", "A")  # photosynthesis gas reversal
        submit_answer("STU-DEMO-0002", d2, "SCI-005", "C")
        complete_assessment("STU-DEMO-0002", d2)
        # Rohan (STU-DEMO-0003) has not started any assessments yet — tests "Not Started" visibility!

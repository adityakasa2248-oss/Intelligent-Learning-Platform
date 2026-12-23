"""Tests for strict no-repetition question cycles and BKT/history preservation."""
import shutil
from pathlib import Path
import pytest
from app.config import DATA_DIR
from app.services import assessment_service
from app.utils.json_store import store


@pytest.fixture()
def isolated_store(tmp_path, monkeypatch):
    # Copy real subjects.json & questions.json into isolated test directory
    shutil.copy2(DATA_DIR / "subjects.json", tmp_path / "subjects.json")
    shutil.copy2(DATA_DIR / "questions.json", tmp_path / "questions.json")
    monkeypatch.setattr(store, "data_dir", tmp_path)
    monkeypatch.setattr(store, "backup_dir", tmp_path / "backups")
    (tmp_path / "backups").mkdir(exist_ok=True)
    for fname in ["students.json", "teachers.json", "attempts.json", "mastery.json", "misconceptions.json", "cycles.json", "assessments.json"]:
        store.write(fname, [])
    return tmp_path


def test_no_repetition_and_automatic_cycle_restart(isolated_store):
    # Use CS (108 questions) and verify 0 repeats in cycle 1, then automatic restart to cycle 2
    student_id = "STU-TEST-1"
    asm = assessment_service.start_assessment(student_id, "cs")["assessment"]
    seen_qids = []

    for _ in range(108):
        nxt = assessment_service.get_next_question_for_assessment(student_id, asm["id"])
        qid = nxt["question"]["id"]
        assert qid not in seen_qids, f"Question {qid} repeated inside Cycle 1!"
        seen_qids.append(qid)
        res = assessment_service.submit_answer(student_id, asm["id"], qid, "B")

    # After 108th submission, cycle should automatically restart to Cycle 2
    assert res["cycle_restarted"] is True
    assert res["cycle_progress"]["cycle_number"] == 2
    assert res["cycle_progress"]["questions_completed"] == 0
    assert res["cycle_progress"]["completed_cycles"] == 1

    # Verify history and BKT mastery were preserved
    attempts = store.read("attempts.json")
    assert len(attempts) == 108
    mastery = store.read("mastery.json")
    assert len(mastery) > 0


def test_independent_student_and_subject_cycles(isolated_store):
    a1 = assessment_service.start_assessment("STU-A", "math")["assessment"]
    q_a = assessment_service.get_next_question_for_assessment("STU-A", a1["id"])["question"]
    assessment_service.submit_answer("STU-A", a1["id"], q_a["id"], "A")

    # Different student STU-B still has 0/108 in math
    cyc_b = assessment_service.get_cycle_progress("STU-B", "math")
    assert cyc_b["questions_completed"] == 0
    assert cyc_b["cycle_number"] == 1

    # Same student STU-A still has 0/108 in eng
    cyc_a_eng = assessment_service.get_cycle_progress("STU-A", "eng")
    assert cyc_a_eng["questions_completed"] == 0
    assert cyc_a_eng["cycle_number"] == 1

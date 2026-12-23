"""Subject, topic, concept, and question bank lookups."""
from app.utils.json_store import store


def get_all_subjects() -> list[dict]:
    return store.read("subjects.json", default=[])


def get_subject_by_id(subject_id: str) -> dict | None:
    subjects = get_all_subjects()
    return next((s for s in subjects if s["id"] == subject_id), None)


def get_all_questions() -> list[dict]:
    return store.read("questions.json", default=[])


def get_questions_for_subject(subject_id: str, topic_id: str | None = None) -> list[dict]:
    questions = get_all_questions()
    filtered = [q for q in questions if q["subject_id"] == subject_id]
    if topic_id:
        filtered = [q for q in filtered if q["topic_id"] == topic_id]
    return filtered


def get_question_by_id(question_id: str) -> dict | None:
    questions = get_all_questions()
    return next((q for q in questions if q["id"] == question_id), None)


def build_concept_lookup() -> dict[str, dict]:
    lookup: dict[str, dict] = {}
    for subj in get_all_subjects():
        for topic in subj.get("topics", []):
            for concept in topic.get("concepts", []):
                lookup[concept["id"]] = {
                    "concept_id": concept["id"],
                    "concept_name": concept["name"],
                    "concept_description": concept.get("description", ""),
                    "topic_id": topic["id"],
                    "topic_name": topic["name"],
                    "grade_level": topic.get("grade_level", ""),
                    "subject_id": subj["id"],
                    "subject_name": subj["name"],
                }
    return lookup

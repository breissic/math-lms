from flask import Blueprint, request, jsonify
import jwt

from backend.models import (
    db,
    User,
    Classroom,
    Enrollment,
    Assignment,
    Problem,
    Submission,
    Skill,
    StudentSkillState,
)
from backend.services.grading import grade_answer, update_mastery

student_bp = Blueprint("student", __name__)
SECRET_KEY = "dev-secret-key"


def get_current_user():
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ")[1]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        return User.query.get(payload["user_id"])
    except:
        return None


@student_bp.route("/assignments", methods=["GET"])
def list_assignments():
    user = get_current_user()
    if not user or user.role != "student":
        return jsonify({"error": "Unauthorized"}), 401

    enrollments = Enrollment.query.filter_by(student_id=user.id).all()
    class_ids = [e.class_id for e in enrollments]

    assignments = Assignment.query.filter(Assignment.class_id.in_(class_ids)).all()
    result = []
    for a in assignments:
        skill = Skill.query.get(a.skill_id)
        problems = Problem.query.filter_by(assignment_id=a.id).all()
        problem_ids = [p.id for p in problems]

        submissions = Submission.query.filter(
            Submission.problem_id.in_(problem_ids), Submission.student_id == user.id
        ).all()

        completed = len(set(s.problem_id for s in submissions))
        correct = sum(1 for s in submissions if s.is_correct)

        result.append(
            {
                "id": a.id,
                "title": a.title,
                "skill_name": skill.name if skill else "Unknown",
                "problem_count": len(problems),
                "completed_count": completed,
                "correct_count": correct,
                "created_at": a.created_at.isoformat(),
            }
        )

    return jsonify(result)


@student_bp.route("/assignments/<int:assignment_id>", methods=["GET"])
def get_assignment(assignment_id):
    user = get_current_user()
    if not user or user.role != "student":
        return jsonify({"error": "Unauthorized"}), 401

    assignment = Assignment.query.get(assignment_id)
    if not assignment:
        return jsonify({"error": "Assignment not found"}), 404

    enrolled = Enrollment.query.filter_by(
        student_id=user.id, class_id=assignment.class_id
    ).first()
    if not enrolled:
        return jsonify({"error": "Not enrolled in this class"}), 403

    skill = Skill.query.get(assignment.skill_id)
    problems = Problem.query.filter_by(assignment_id=assignment_id).all()

    problems_data = []
    for p in problems:
        submission = Submission.query.filter_by(
            problem_id=p.id, student_id=user.id
        ).first()

        problems_data.append(
            {
                "id": p.id,
                "prompt": p.prompt,
                "submitted": submission is not None,
                "is_correct": submission.is_correct if submission else None,
                "student_answer": submission.answer if submission else None,
            }
        )

    return jsonify(
        {
            "id": assignment.id,
            "title": assignment.title,
            "skill_id": assignment.skill_id,
            "skill_name": skill.name if skill else "Unknown",
            "problems": problems_data,
        }
    )


@student_bp.route("/problems/<int:problem_id>/submit", methods=["POST"])
def submit_answer(problem_id):
    user = get_current_user()
    if not user or user.role != "student":
        return jsonify({"error": "Unauthorized"}), 401

    problem = Problem.query.get(problem_id)
    if not problem:
        return jsonify({"error": "Problem not found"}), 404

    assignment = Assignment.query.get(problem.assignment_id)
    enrolled = Enrollment.query.filter_by(
        student_id=user.id, class_id=assignment.class_id
    ).first()
    if not enrolled:
        return jsonify({"error": "Not enrolled in this class"}), 403

    data = request.get_json()
    answer = data.get("answer", "").strip()
    if not answer:
        return jsonify({"error": "Answer required"}), 400

    existing = Submission.query.filter_by(
        problem_id=problem_id, student_id=user.id
    ).first()
    if existing:
        return jsonify({"error": "Already submitted"}), 400

    is_correct = grade_answer(answer, problem.correct_answer)

    submission = Submission(
        problem_id=problem_id, student_id=user.id, answer=answer, is_correct=is_correct
    )
    db.session.add(submission)

    skill_state = StudentSkillState.query.filter_by(
        student_id=user.id, skill_id=assignment.skill_id
    ).first()
    if not skill_state:
        skill_state = StudentSkillState(
            student_id=user.id, skill_id=assignment.skill_id, mastery=0.0
        )
        db.session.add(skill_state)

    skill_state.mastery = update_mastery(skill_state.mastery, is_correct)
    db.session.commit()

    return jsonify(
        {
            "is_correct": is_correct,
            "correct_answer": problem.correct_answer,
            "new_mastery": round(skill_state.mastery, 2),
        }
    )


@student_bp.route("/progress", methods=["GET"])
def get_progress():
    user = get_current_user()
    if not user or user.role != "student":
        return jsonify({"error": "Unauthorized"}), 401

    skills = Skill.query.all()
    result = []
    for skill in skills:
        state = StudentSkillState.query.filter_by(
            student_id=user.id, skill_id=skill.id
        ).first()

        result.append(
            {
                "skill_id": skill.id,
                "skill_name": skill.name,
                "mastery": round(state.mastery, 2) if state else 0.0,
            }
        )

    return jsonify(result)


@student_bp.route("/join", methods=["POST"])
def join_class():
    user = get_current_user()
    if not user or user.role != "student":
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json()
    join_code = data.get("join_code", "").strip().upper()

    if not join_code:
        return jsonify({"error": "Join code required"}), 400

    classroom = Classroom.query.filter_by(join_code=join_code).first()
    if not classroom:
        return jsonify({"error": "Invalid join code"}), 404

    existing = Enrollment.query.filter_by(
        class_id=classroom.id, student_id=user.id
    ).first()
    if existing:
        return jsonify({"error": "Already enrolled in this class"}), 400

    enrollment = Enrollment(class_id=classroom.id, student_id=user.id)
    db.session.add(enrollment)
    db.session.commit()

    return jsonify(
        {
            "message": "Successfully joined class",
            "class_id": classroom.id,
            "class_name": classroom.name,
        }
    )

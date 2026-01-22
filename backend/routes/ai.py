from flask import Blueprint, request, jsonify
import jwt

from backend.models import db, User, Problem, Assignment, Submission, Skill
from backend.services.ai import get_hint, get_explanation, get_student_summary

ai_bp = Blueprint("ai", __name__)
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


@ai_bp.route("/hint", methods=["POST"])
def hint():
    user = get_current_user()
    if not user:
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json()
    problem_id = data.get("problem_id")

    if not problem_id:
        return jsonify({"error": "problem_id required"}), 400

    problem = Problem.query.get(problem_id)
    if not problem:
        return jsonify({"error": "Problem not found"}), 404

    assignment = Assignment.query.get(problem.assignment_id)
    skill = Skill.query.get(assignment.skill_id)

    hint_text = get_hint(problem.prompt, skill.name if skill else "Math")

    return jsonify({"hint_text": hint_text})


@ai_bp.route("/explain", methods=["POST"])
def explain():
    user = get_current_user()
    if not user:
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json()
    problem_id = data.get("problem_id")
    student_answer = data.get("student_answer", "")

    if not problem_id:
        return jsonify({"error": "problem_id required"}), 400

    problem = Problem.query.get(problem_id)
    if not problem:
        return jsonify({"error": "Problem not found"}), 404

    explanation_text = get_explanation(
        problem.prompt, problem.correct_answer, student_answer
    )

    return jsonify({"explanation_text": explanation_text})


@ai_bp.route("/student_summary", methods=["POST"])
def student_summary():
    user = get_current_user()
    if not user or user.role != "teacher":
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json()
    student_id = data.get("student_id")

    if not student_id:
        return jsonify({"error": "student_id required"}), 400

    student = User.query.get(student_id)
    if not student or student.role != "student":
        return jsonify({"error": "Student not found"}), 404

    recent_submissions = (
        Submission.query.filter_by(student_id=student_id)
        .order_by(Submission.created_at.desc())
        .limit(20)
        .all()
    )

    submissions_data = []
    for s in recent_submissions:
        problem = Problem.query.get(s.problem_id)
        submissions_data.append(
            {
                "prompt": problem.prompt if problem else "",
                "answer": s.answer,
                "is_correct": s.is_correct,
            }
        )

    result = get_student_summary(student.name, submissions_data)

    return jsonify(result)

import random
import string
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
from backend.services.problems import generate_problems

teacher_bp = Blueprint("teacher", __name__)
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


def generate_join_code():
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=6))


@teacher_bp.route("/classes", methods=["GET"])
def list_classes():
    user = get_current_user()
    if not user or user.role != "teacher":
        return jsonify({"error": "Unauthorized"}), 401

    classes = Classroom.query.filter_by(teacher_id=user.id).all()
    result = []
    for c in classes:
        student_count = Enrollment.query.filter_by(class_id=c.id).count()
        result.append(
            {
                "id": c.id,
                "name": c.name,
                "join_code": c.join_code,
                "student_count": student_count,
            }
        )
    return jsonify(result)


@teacher_bp.route("/classes", methods=["POST"])
def create_class():
    user = get_current_user()
    if not user or user.role != "teacher":
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json()
    name = data.get("name")
    if not name:
        return jsonify({"error": "Name required"}), 400

    classroom = Classroom(teacher_id=user.id, name=name, join_code=generate_join_code())
    db.session.add(classroom)
    db.session.commit()

    return jsonify(
        {"id": classroom.id, "name": classroom.name, "join_code": classroom.join_code}
    )


@teacher_bp.route("/classes/<int:class_id>", methods=["GET"])
def get_class(class_id):
    user = get_current_user()
    if not user or user.role != "teacher":
        return jsonify({"error": "Unauthorized"}), 401

    classroom = Classroom.query.get(class_id)
    if not classroom or classroom.teacher_id != user.id:
        return jsonify({"error": "Class not found"}), 404

    enrollments = Enrollment.query.filter_by(class_id=class_id).all()
    students = []
    for e in enrollments:
        student = User.query.get(e.student_id)
        if student:
            skill_states = StudentSkillState.query.filter_by(
                student_id=student.id
            ).all()
            avg_mastery = (
                sum(s.mastery for s in skill_states) / len(skill_states)
                if skill_states
                else 0
            )
            students.append(
                {
                    "id": student.id,
                    "name": student.name,
                    "email": student.email,
                    "avg_mastery": round(avg_mastery, 2),
                }
            )

    assignments = Assignment.query.filter_by(class_id=class_id).all()
    assignment_list = []
    for a in assignments:
        skill = Skill.query.get(a.skill_id)
        problem_count = Problem.query.filter_by(assignment_id=a.id).count()
        assignment_list.append(
            {
                "id": a.id,
                "title": a.title,
                "skill_name": skill.name if skill else "Unknown",
                "problem_count": problem_count,
                "created_at": a.created_at.isoformat(),
            }
        )

    return jsonify(
        {
            "id": classroom.id,
            "name": classroom.name,
            "join_code": classroom.join_code,
            "students": students,
            "assignments": assignment_list,
        }
    )


@teacher_bp.route("/classes/<int:class_id>/assignments", methods=["GET"])
def list_assignments(class_id):
    user = get_current_user()
    if not user or user.role != "teacher":
        return jsonify({"error": "Unauthorized"}), 401

    classroom = Classroom.query.get(class_id)
    if not classroom or classroom.teacher_id != user.id:
        return jsonify({"error": "Class not found"}), 404

    assignments = Assignment.query.filter_by(class_id=class_id).all()
    result = []
    for a in assignments:
        skill = Skill.query.get(a.skill_id)
        result.append(
            {
                "id": a.id,
                "title": a.title,
                "skill_name": skill.name if skill else "Unknown",
                "created_at": a.created_at.isoformat(),
            }
        )
    return jsonify(result)


@teacher_bp.route("/classes/<int:class_id>/assignments", methods=["POST"])
def create_assignment(class_id):
    user = get_current_user()
    if not user or user.role != "teacher":
        return jsonify({"error": "Unauthorized"}), 401

    classroom = Classroom.query.get(class_id)
    if not classroom or classroom.teacher_id != user.id:
        return jsonify({"error": "Class not found"}), 404

    data = request.get_json()
    title = data.get("title")
    skill_id = data.get("skill_id")
    problem_count = data.get("problem_count", 5)

    if not title or not skill_id:
        return jsonify({"error": "Title and skill_id required"}), 400

    skill = Skill.query.get(skill_id)
    if not skill:
        return jsonify({"error": "Skill not found"}), 404

    assignment = Assignment(class_id=class_id, skill_id=skill_id, title=title)
    db.session.add(assignment)
    db.session.commit()

    problems_data = generate_problems(skill_id, problem_count)
    for p in problems_data:
        problem = Problem(
            assignment_id=assignment.id,
            prompt=p["prompt"],
            correct_answer=p["correct_answer"],
        )
        db.session.add(problem)
    db.session.commit()

    return jsonify(
        {
            "id": assignment.id,
            "title": assignment.title,
            "skill_id": skill_id,
            "problem_count": problem_count,
        }
    )


@teacher_bp.route("/assignments/<int:assignment_id>", methods=["GET"])
def get_assignment(assignment_id):
    user = get_current_user()
    if not user or user.role != "teacher":
        return jsonify({"error": "Unauthorized"}), 401

    assignment = Assignment.query.get(assignment_id)
    if not assignment:
        return jsonify({"error": "Assignment not found"}), 404

    classroom = Classroom.query.get(assignment.class_id)
    if not classroom or classroom.teacher_id != user.id:
        return jsonify({"error": "Unauthorized"}), 401

    skill = Skill.query.get(assignment.skill_id)
    problems = Problem.query.filter_by(assignment_id=assignment_id).all()

    problem_stats = []
    for p in problems:
        submissions = Submission.query.filter_by(problem_id=p.id).all()
        correct = sum(1 for s in submissions if s.is_correct)
        total = len(submissions)
        problem_stats.append(
            {
                "id": p.id,
                "prompt": p.prompt,
                "correct_answer": p.correct_answer,
                "total_submissions": total,
                "correct_submissions": correct,
            }
        )

    return jsonify(
        {
            "id": assignment.id,
            "title": assignment.title,
            "skill_name": skill.name if skill else "Unknown",
            "created_at": assignment.created_at.isoformat(),
            "problems": problem_stats,
        }
    )


@teacher_bp.route("/students/<int:student_id>", methods=["GET"])
def get_student(student_id):
    user = get_current_user()
    if not user or user.role != "teacher":
        return jsonify({"error": "Unauthorized"}), 401

    student = User.query.get(student_id)
    if not student or student.role != "student":
        return jsonify({"error": "Student not found"}), 404

    skill_states = StudentSkillState.query.filter_by(student_id=student_id).all()
    skills_data = []
    for ss in skill_states:
        skill = Skill.query.get(ss.skill_id)
        skills_data.append(
            {
                "skill_id": ss.skill_id,
                "skill_name": skill.name if skill else "Unknown",
                "mastery": round(ss.mastery, 2),
            }
        )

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
                "id": s.id,
                "prompt": problem.prompt if problem else "",
                "answer": s.answer,
                "is_correct": s.is_correct,
                "created_at": s.created_at.isoformat(),
            }
        )

    return jsonify(
        {
            "id": student.id,
            "name": student.name,
            "email": student.email,
            "skills": skills_data,
            "recent_submissions": submissions_data,
        }
    )


@teacher_bp.route("/skills", methods=["GET"])
def list_skills():
    user = get_current_user()
    if not user or user.role != "teacher":
        return jsonify({"error": "Unauthorized"}), 401

    skills = Skill.query.all()
    return jsonify(
        [{"id": s.id, "name": s.name, "description": s.description} for s in skills]
    )

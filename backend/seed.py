from werkzeug.security import generate_password_hash
from backend.app import create_app
from backend.models import db, User, Classroom, Enrollment, Skill, Assignment, Problem
from backend.services.problems import generate_problems
import random
import string


def generate_join_code():
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=6))


def seed():
    app = create_app()
    with app.app_context():
        db.drop_all()
        db.create_all()

        # Create users
        teacher = User(
            name="Demo Teacher",
            email="teacher@demo.com",
            password_hash=generate_password_hash("demo123"),
            role="teacher",
        )
        student1 = User(
            name="Alex Student",
            email="student1@demo.com",
            password_hash=generate_password_hash("demo123"),
            role="student",
        )
        student2 = User(
            name="Jordan Student",
            email="student2@demo.com",
            password_hash=generate_password_hash("demo123"),
            role="student",
        )
        db.session.add_all([teacher, student1, student2])
        db.session.commit()

        # Create skills
        skills = [
            Skill(
                id=1,
                name="Fraction Addition (Like Denominators)",
                description="Adding fractions with the same denominator",
            ),
            Skill(
                id=2,
                name="Fraction Addition (Unlike Denominators)",
                description="Adding fractions with different denominators",
            ),
            Skill(id=3, name="Order of Operations", description="PEMDAS practice"),
            Skill(
                id=4,
                name="Decimal Addition/Subtraction",
                description="Adding and subtracting decimal numbers",
            ),
        ]
        db.session.add_all(skills)
        db.session.commit()

        # Create classroom
        classroom = Classroom(
            teacher_id=teacher.id, name="Math 6A", join_code=generate_join_code()
        )
        db.session.add(classroom)
        db.session.commit()

        # Enroll students
        db.session.add(Enrollment(class_id=classroom.id, student_id=student1.id))
        db.session.add(Enrollment(class_id=classroom.id, student_id=student2.id))
        db.session.commit()

        # Create a demo assignment
        assignment = Assignment(
            class_id=classroom.id, skill_id=1, title="Fraction Basics Practice"
        )
        db.session.add(assignment)
        db.session.commit()

        # Generate problems for the assignment
        problems_data = generate_problems(skill_id=1, count=5)
        for p in problems_data:
            problem = Problem(
                assignment_id=assignment.id,
                prompt=p["prompt"],
                correct_answer=p["correct_answer"],
            )
            db.session.add(problem)
        db.session.commit()

        print("Seed complete!")
        print(f"Teacher: teacher@demo.com / demo123")
        print(f"Student 1: student1@demo.com / demo123")
        print(f"Student 2: student2@demo.com / demo123")
        print(f"Class join code: {classroom.join_code}")


if __name__ == "__main__":
    seed()

"""Seed deterministic demo records used only by the temporary UI-capture workflow."""
from __future__ import annotations

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.assessment import AssessmentResult, AssessmentTemplate
from app.models.authorization import TeacherClassScope
from app.models.conversation import Conversation
from app.models.message import Message, MessageStatus, SenderType
from app.models.user import User
from app.schemas.assessment import AssessmentSubmit, UserAnswer
from app.services.assessment_service import AssessmentService

PASSWORD = "DemoPass123!"
DEPARTMENT = "计算机学院"
GRADE = "2024级"
CLASS_NAME = "计算机1242"

USERS = [
    ("student.capture@example.com", "林同学", "student"),
    ("teacher.capture@example.com", "陈老师", "teacher"),
    ("student02.capture@example.com", "陈同学", "student"),
    ("student03.capture@example.com", "王同学", "student"),
    ("student04.capture@example.com", "周同学", "student"),
    ("student05.capture@example.com", "赵同学", "student"),
    ("student06.capture@example.com", "孙同学", "student"),
]


def ensure_user(db, email: str, name: str, role: str) -> User:
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        user = User(
            email=email,
            password_hash=hash_password(PASSWORD),
            name=name,
            role=role,
            department=DEPARTMENT,
            grade=GRADE,
            class_name=CLASS_NAME,
            is_active=True,
            account_status="active",
        )
        db.add(user)
    else:
        user.name = name
        user.role = role
        user.department = DEPARTMENT
        user.grade = GRADE
        user.class_name = CLASS_NAME
        user.is_active = True
        user.account_status = "active"
    db.flush()
    return user


def main() -> None:
    db = SessionLocal()
    try:
        by_email = {
            email: ensure_user(db, email, name, role)
            for email, name, role in USERS
        }
        teacher = by_email["teacher.capture@example.com"]
        students = [by_email[email] for email, _, role in USERS if role == "student"]

        scope = db.query(TeacherClassScope).filter(
            TeacherClassScope.teacher_id == teacher.id,
            TeacherClassScope.department == DEPARTMENT,
            TeacherClassScope.grade == GRADE,
            TeacherClassScope.class_name == CLASS_NAME,
        ).first()
        if scope is None:
            db.add(TeacherClassScope(
                teacher_id=teacher.id,
                department=DEPARTMENT,
                grade=GRADE,
                class_name=CLASS_NAME,
                is_active=True,
            ))

        template = db.query(AssessmentTemplate).filter(
            AssessmentTemplate.is_active == True  # noqa: E712
        ).order_by(AssessmentTemplate.id.asc()).first()
        if template is None:
            raise RuntimeError("Assessment catalog is empty; run init-data first")

        primary = by_email["student.capture@example.com"]
        if not db.query(AssessmentResult).filter(AssessmentResult.user_id == primary.id).first():
            questions = sorted(template.questions, key=lambda item: item.question_number)
            answers = []
            for question in questions:
                options = question.parsed_options
                chosen = options[1] if len(options) > 1 else options[0]
                answers.append(UserAnswer(question_id=question.id, answer_value=chosen["value"]))
            AssessmentService.submit_assessment(
                db,
                primary,
                AssessmentSubmit(template_id=template.id, answers=answers),
            )

        demo_levels = [
            ("student02.capture@example.com", "high", 19),
            ("student03.capture@example.com", "moderate", 12),
            ("student04.capture@example.com", "mild", 7),
            ("student05.capture@example.com", "minimal", 3),
            ("student06.capture@example.com", "moderate", 11),
        ]
        for email, level, score in demo_levels:
            student = by_email[email]
            if not db.query(AssessmentResult).filter(AssessmentResult.user_id == student.id).first():
                db.add(AssessmentResult(
                    user_id=student.id,
                    template_id=template.id,
                    answers="[]",
                    total_score=score,
                    result_level=level,
                    interpretation="用于真实界面验收的本地演示数据。",
                ))

        conversation = db.query(Conversation).filter(
            Conversation.user_id == primary.id,
            Conversation.title == "最近有点压力",
        ).first()
        if conversation is None:
            conversation = Conversation(user_id=primary.id, title="最近有点压力")
            db.add(conversation)
            db.flush()
            db.add_all([
                Message(
                    conversation_id=conversation.id,
                    sender=SenderType.USER,
                    content="最近课程和项目堆在一起，我有点焦虑，晚上也总想着没做完的事。",
                    status=MessageStatus.COMPLETED,
                ),
                Message(
                    conversation_id=conversation.id,
                    sender=SenderType.ASSISTANT,
                    content="听起来你这段时间一直处在被任务追着走的状态。我们可以先不急着把所有事都解决，先把最压迫你的那一件事挑出来，再一起拆成下一步能做的小动作。",
                    status=MessageStatus.COMPLETED,
                ),
            ])

        db.commit()
        print("UI capture seed ready")
    finally:
        db.close()


if __name__ == "__main__":
    main()

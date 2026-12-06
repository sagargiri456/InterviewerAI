import json
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.session import InterviewSession
from app.models.qa_item import QAItem
from app.models.report import Report
from app.services.resume import extract_text_from_pdf
from app.services.llm import generate_question, evaluate_interview
from app.services.rag import retrieve_relevant_chunks

class InterviewNotFoundError(Exception):
    pass


class InterviewAlreadyCompletedError(Exception):
    pass


class InterviewNotCompletedError(Exception):
    pass


def start_interview(db: Session, user_id: int, pdf_bytes: bytes, role: str) -> dict:
    # 1. PDF se text extract karein (raises ResumeProcessingError on failure)
    resume_text = extract_text_from_pdf(pdf_bytes)

    # RAG: Resume aur role ke hisab se top 3 reference topics nikalein
    retrieved_chunks = retrieve_relevant_chunks(
        role=role,
        resume_text=resume_text,
        history=[],
        top_k=3,
    )

    # 2. Pehla question generate karein (raises LLMServiceError on failure)
    first_question = generate_question(
        role=role,
        resume_text=resume_text,
        history=[],
        question_number=1,
        retrieved_chunks=retrieved_chunks,
    )

    # 3. Session aur Q1 database mein save karein
    session = InterviewSession(
        user_id=user_id,
        role=role,
        resume_text=resume_text,
        status="in_progress",
        current_question_number=1,
    )
    db.add(session)
    db.flush()  # session.id paane ke liye bina commit kiye flush karein

    q1 = QAItem(
        session_id=session.id,
        question_number=1,
        question_text=first_question,
    )
    db.add(q1)
    db.commit()
    db.refresh(session)

    return {
        "session_id": session.id,
        "question_number": 1,
        "total_questions": 5,
        "question": first_question,
    }


def submit_answer(db: Session, user_id: int, session_id: int, answer_text: str) -> dict:
    session = 
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id
            InterviewSession.user_id==user_id
            )
        .first()
    if not session:
        raise InterviewNotFoundError("Interview session not found.")

    if session.status == "completed":
        raise InterviewAlreadyCompletedError("This interview is already completed.")

    cleaned_answer = answer_text.strip()
    if not cleaned_answer:
        raise ValueError("Answer text cannot be empty.")

    current_q_num = session.current_question_number
    current_qa = (
        db.query(QAItem)
        .filter(
            QAItem.session_id == session.id,
            QAItem.question_number == current_q_num,
        )
        .first()
    )

    if not current_qa:
        raise InterviewNotFoundError(f"Question {current_q_num} not found for this session.")

    current_qa.answer_text = cleaned_answer
    current_qa.answered_at = datetime.now(timezone.utc)

    # Pehle answer commit kar dein taaki LLM evaluation fail hone par bhi 5th answer safe rahe
    db.commit()

    # Saare Q&A items order mein fetch karein
    all_qa = (
        db.query(QAItem)
        .filter(QAItem.session_id == session.id)
        .order_by(QAItem.question_number.asc())
        .all()
    )
    history = [
        {"question_text": item.question_text, "answer_text": item.answer_text}
        for item in all_qa
    ]

    # Agar ye 5th question tha, toh evaluation generate karein aur session complete karein
    if current_q_num >= 5:
        eval_result = evaluate_interview(role=session.role, history=history)

        report = Report(
            session_id=session.id,
            overall_score=eval_result["overall_score"],
            summary=eval_result["summary"],
            strengths=json.dumps(eval_result["strengths"]),
            improvements=json.dumps(eval_result["improvements"]),
        )
        session.status = "completed"
        session.completed_at = datetime.now(timezone.utc)

        db.add(report)
        db.commit()
        return {"status": "completed"}

    # Agar < 5 hai, toh agla question generate karein
    next_q_num = current_q_num + 1
    retrieved_chunks = retrieve_relevant_chunks(
        role=session.role,
        resume_text=session.resume_text,
        history=history,
        top_k=3,
    )
    next_question_text = generate_question(
        role=session.role,
        resume_text=session.resume_text,
        history=history,
        question_number=next_q_num,
        retrieved_chunks=retrieved_chunks,
    )

    next_qa = QAItem(
        session_id=session.id,
        question_number=next_q_num,
        question_text=next_question_text,
    )
    session.current_question_number = next_q_num
    db.add(next_qa)
    db.commit()

    return {
        "status": "in_progress",
        "question_number": next_q_num,
        "total_questions": 5,
        "question": next_question_text,
    }


def get_interview_details(db: Session, user_id: int, session_id: int) -> InterviewSession:
    session = 
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id
            InterviewSession.user_id == user_id    
            )
        .first()
    if not session:
        raise InterviewNotFoundError("Interview session not found.")
    return session

def get_interview_report(db: Session, user_id: int, session_id: int) -> dict:
    session = 
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id
            InterviewSession.user_id == user_id
            )
        .first()
    if not session:
        raise InterviewNotFoundError("Interview session not found.")

    if session.status != "completed" or not session.report:
        raise InterviewNotCompletedError("Interview is not completed yet.")

    return {
        "overall_score": session.report.overall_score,
        "summary": session.report.summary,
        "strengths": json.loads(session.report.strengths),
        "improvements": json.loads(session.report.improvements),
    }

def list_user_interviews(db: Session, user_id: int) -> list[dict]:
    sessions = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == user_id)
        .order_by(InterviewSession.created_at.desc())
        .all()
    )

    return [
        {
            "id": s.id,
            "role": s.role,
            "status": s.status,
            "created_at": s.created_at,
            "overall_score": s.report.overall_score if s.report else None,
        }
        for s in sessions
    ]
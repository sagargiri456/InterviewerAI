from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.core.deps import get_current_user
from app.schemas.interview import (
    AllowedRole,
    StartInterviewResponse,
    SubmitAnswerRequest,
    SubmitAnswerResponse,
    InterviewDetailResponse,
    InterviewHistoryItem,
    QAItemOut,
)
from app.services.interview import (
    start_interview,
    submit_answer,
    get_interview_details,
    get_interview_report,
    list_user_interviews,
    InterviewNotFoundError,
    InterviewAlreadyCompletedError,
    InterviewNotCompletedError,
)
from app.services.resume import ResumeProcessingError
from app.services.llm import LLMServiceError


from app.schemas.report import ReportResponse
from app.core.limiter import limiter


router = APIRouter(prefix="/interviews", tags=["Interviews"])

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

@router.get("", response_model=list[InterviewHistoryItem])
def read_user_interviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_user_interviews(db=db, user_id=current_user.id)

@router.post("", response_model=StartInterviewResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/hour")
async def create_interview(
    request: Request,
    resume: UploadFile = File(...),
    role: AllowedRole = Form(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Content-Type check (415 Unsupported Media Type)
    if resume.content_type != "application/pdf":
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only PDF files are allowed.",
        )

    pdf_bytes = await resume.read()

    # File size check (413 Payload Too Large)
    if len(pdf_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="PDF file size must not exceed 5 MB.",
        )

    try:
        result = start_interview(
            db=db, user_id=current_user.id, pdf_bytes=pdf_bytes, role=role.value
        )
        return result
    except ResumeProcessingError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except LLMServiceError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))


@router.get("/{session_id}", response_model=InterviewDetailResponse)
def read_interview(session_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user),):
    try:
        session = get_interview_details(db=db, user_id=current_user.id, session_id=session_id)
        sorted_qa = sorted(session.qa_items, key=lambda x: x.question_number)
        return InterviewDetailResponse(
            id=session.id,
            role=session.role,
            status=session.status,
            current_question_number=session.current_question_number,
            qa_items=[
                QAItemOut(
                    question_number=item.question_number,
                    question_text=item.question_text,
                    answer_text=item.answer_text,
                )
                for item in sorted_qa
            ],
        )
    except InterviewNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/{session_id}/answers", response_model=SubmitAnswerResponse)
def post_answer(
    session_id: int,
    payload: SubmitAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not payload.answer_text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Answer cannot be empty or whitespace only.",
        )

    try:
        result = submit_answer(
            db=db, session_id=session_id,
            user_id=current_user.id,
            answer_text=payload.answer_text
        )
        return result
    except InterviewNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except InterviewAlreadyCompletedError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except LLMServiceError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))


@router.get("/{session_id}/report", response_model=ReportResponse)
def read_interview_report(session_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        report_data = get_interview_report(db=db, user_id=current_user.id, session_id=session_id)
        return report_data
    except InterviewNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except InterviewNotCompletedError as e:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(e))
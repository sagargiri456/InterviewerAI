from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from fastapi.responses import Response

from app.models.user import User
from app.core.deps import get_current_user
from app.schemas.voice import TranscribeResponse, SpeakRequest
from app.services.voice import transcribe_audio, synthesize_speech, VoiceServiceError

router = APIRouter(prefix="/voice", tags=["Voice"])

MAX_AUDIO_SIZE = 10 * 1024 * 1024  # 10 MB

ALLOWED_AUDIO_PREFIXES = ("audio/", "video/webm")


@router.post("/transcribe", response_model=TranscribeResponse)
async def transcribe_endpoint(
    audio: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    content_type = (audio.content_type or "").lower()
    if not any(content_type.startswith(prefix) for prefix in ALLOWED_AUDIO_PREFIXES):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported audio format ({content_type}). Please upload webm, mp3, wav, or m4a.",
        )

    audio_bytes = await audio.read()

    if len(audio_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Audio file is empty.",
        )

    if len(audio_bytes) > MAX_AUDIO_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Audio file size must not exceed 10 MB.",
        )

    try:
        transcript = transcribe_audio(
            audio_bytes=audio_bytes,
            filename=audio.filename or "recording.webm",
        )
        return TranscribeResponse(transcript=transcript)
    except VoiceServiceError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))


@router.post("/speak")
def speak_endpoint(
    payload: SpeakRequest,
    current_user: User = Depends(get_current_user),
):
    if not payload.text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Text cannot be empty or whitespace only.",
        )

    try:
        mp3_bytes = synthesize_speech(text=payload.text)
        return Response(content=mp3_bytes, media_type="audio/mpeg")
    except VoiceServiceError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))
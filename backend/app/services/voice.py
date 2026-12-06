import io
import logging
from openai import OpenAI, APIError, APITimeoutError, RateLimitError, AuthenticationError
from app.config import settings

logger = logging.getLogger(__name__)

STT_MODEL = "whisper-1"
TTS_MODEL = "tts-1"
TTS_VOICE = "alloy"


class VoiceServiceError(Exception):
    """STT ya TTS calls ke dauran aane wale errors ke liye custom exception."""
    pass


def _get_openai_client() -> OpenAI:
    api_key = settings.OPENAI_API_KEY
    if not api_key:
        raise VoiceServiceError("OPENAI_API_KEY is missing in environment variables.")
    return OpenAI(api_key=api_key, timeout=30.0)


def transcribe_audio(audio_bytes: bytes, filename: str = "recording.webm") -> str:
    """
    Audio bytes ko OpenAI Whisper API ke zariye text transcript mein badalta hai.
    """
    if not audio_bytes:
        raise VoiceServiceError("Uploaded audio file is empty.")

    client = _get_openai_client()

    # OpenAI SDK ko file-like object with .name chahiye hota hai format pehchanne ke liye
    audio_file = io.BytesIO(audio_bytes)
    audio_file.name = filename or "recording.webm"

    try:
        transcript = client.audio.transcriptions.create(
            model=STT_MODEL,
            file=audio_file,
            language="en",
        )
        text = (transcript.text or "").strip()
        if not text:
            raise VoiceServiceError("Could not detect any speech in the audio recording.")
        return text

    except AuthenticationError:
        logger.error("OpenAI authentication failed during STT.")
        raise VoiceServiceError("AI voice service authentication failed.")
    except RateLimitError:
        logger.warning("OpenAI rate limit reached during STT.")
        raise VoiceServiceError("Voice service is temporarily busy. Please try again.")
    except APITimeoutError:
        logger.error("OpenAI request timed out during STT.")
        raise VoiceServiceError("Audio transcription timed out. Please try again.")
    except APIError as e:
        logger.error(f"OpenAI API error during STT: {e}")
        raise VoiceServiceError("Failed to transcribe audio due to an AI service error.")
    except VoiceServiceError:
        raise
    except Exception as e:
        logger.exception(f"Unexpected error in transcribe_audio: {e}")
        raise VoiceServiceError("An unexpected error occurred while transcribing audio.")


def synthesize_speech(text: str) -> bytes:
    """
    Question text ko OpenAI TTS API ke zariye MP3 audio bytes mein badalta hai.
    """
    cleaned_text = text.strip()
    if not cleaned_text:
        raise VoiceServiceError("Text cannot be empty for speech synthesis.")

    client = _get_openai_client()

    try:
        response = client.audio.speech.create(
            model=TTS_MODEL,
            voice=TTS_VOICE,
            input=cleaned_text,
            response_format="mp3",
        )
        return response.content

    except AuthenticationError:
        logger.error("OpenAI authentication failed during TTS.")
        raise VoiceServiceError("AI voice service authentication failed.")
    except RateLimitError:
        logger.warning("OpenAI rate limit reached during TTS.")
        raise VoiceServiceError("Voice service is temporarily busy. Please try again.")
    except APITimeoutError:
        logger.error("OpenAI request timed out during TTS.")
        raise VoiceServiceError("Speech synthesis timed out. Please try again.")
    except APIError as e:
        logger.error(f"OpenAI API error during TTS: {e}")
        raise VoiceServiceError("Failed to generate speech due to an AI service error.")
    except Exception as e:
        logger.exception(f"Unexpected error in synthesize_speech: {e}")
        raise VoiceServiceError("An unexpected error occurred while generating audio.")
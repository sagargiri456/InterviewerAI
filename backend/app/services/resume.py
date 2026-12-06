import pymupdf  # PyMuPDF

MAX_RESUME_CHARS = 6000  # Cost aur token limit control karne ke liye (approx 1,500 tokens)


class ResumeProcessingError(Exception):
    """Resume PDF read ya validate karte waqt aane wale errors ke liye custom exception."""
    pass


def extract_text_from_pdf(pdf_bytes: bytes) -> str:
    """
    PDF bytes se raw text extract karta hai, whitespace clean karta hai,
    aur length cap karta hai.
    """
    if not pdf_bytes:
        raise ResumeProcessingError("Uploaded file is empty.")

    try:
        # Bytes se PDF document open karein
        doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    except Exception:
        raise ResumeProcessingError("Invalid or corrupted PDF file.")

    # Check karein ki ye sach mein PDF hai (e.g., renamed .txt file na ho)
    if not doc.is_pdf:
        doc.close()
        raise ResumeProcessingError("The uploaded file is not a valid PDF.")

    extracted_pages = []
    try:
        for page in doc:
            extracted_pages.append(page.get_text("text"))
    finally:
        doc.close()

    raw_text = "\n".join(extracted_pages)

    # Extra whitespace aur blank lines clean karein
    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
    cleaned_text = "\n".join(lines)

    # Agar text empty hai (jaise scanned image-only PDF ya blank PDF)
    if not cleaned_text:
        raise ResumeProcessingError(
            "Could not extract any text from the PDF. Please upload a text-based PDF (not a scanned image)."
        )

    # Length cap lagayein taaki LLM tokens control mein rahein
    if len(cleaned_text) > MAX_RESUME_CHARS:
        cleaned_text = cleaned_text[:MAX_RESUME_CHARS]

    return cleaned_text
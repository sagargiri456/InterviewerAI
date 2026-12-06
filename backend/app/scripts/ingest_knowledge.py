import sys
from pathlib import Path
from openai import OpenAI
import chromadb


# Backend root path add karein taaki env aur paths consistent rahein
APP_DIR = Path(__file__).resolve().parent.parent        # backend/app
BACKEND_DIR = APP_DIR.parent                            # backend
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))
from app.config import settings

KNOWLEDGE_DIR = BACKEND_DIR / "knowledge"
CHROMA_PATH = settings.CHROMA_PATH
COLLECTION_NAME = "role_knowledge"
EMBEDDING_MODEL = "text-embedding-3-small"

# Folder name ko DB ke role values se map karein
FOLDER_TO_ROLE = {
    "python": "python_developer",
    "react": "react_developer",
    "fullstack": "fullstack_developer",
}


def chunk_text(text: str, chunk_size: int = 600, overlap: int = 100) -> list[str]:
    """Paragraphs aur character limit ke hisab se overlapping chunks banata hai."""
    cleaned = text.strip()
    if not cleaned:
        return []

    chunks = []
    start = 0
    while start < len(cleaned):
        end = start + chunk_size
        chunk = cleaned[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(cleaned):
            break
        start += chunk_size - overlap
    return chunks


def get_embedding(client: OpenAI, text: str) -> list[float]:
    response = client.embeddings.create(
        model=EMBEDDING_MODEL,
        input=text,
    )
    return response.data[0].embedding


def ingest():
    api_key = settings.OPENAI_API_KEY
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY is missing in .env")

    openai_client = OpenAI(api_key=api_key)
    chroma_client = chromadb.PersistentClient(path=CHROMA_PATH)
    collection = chroma_client.get_or_create_collection(name=COLLECTION_NAME)

    ids = []
    documents = []
    embeddings = []
    metadatas = []

    for folder_name, role_name in FOLDER_TO_ROLE.items():
        role_dir = KNOWLEDGE_DIR / folder_name
        if not role_dir.exists():
            print(f"Skipping missing folder: {role_dir}")
            continue

        for md_file in sorted(role_dir.glob("*.md")):
            content = md_file.read_text(encoding="utf-8")
            topic_name = md_file.stem.replace("_", " ")
            chunks = chunk_text(content)

            for idx, chunk in enumerate(chunks):
                # Deterministic ID ensures idempotency (no duplicates on re-run)
                doc_id = f"{role_name}__{md_file.stem}__chunk_{idx}"
                emb = get_embedding(openai_client, chunk)

                ids.append(doc_id)
                documents.append(chunk)
                embeddings.append(emb)
                metadatas.append(
                    {
                        "role": role_name,
                        "topic": topic_name,
                        "source_file": md_file.name,
                    }
                )

    if not ids:
        print("No markdown files found in backend/knowledge/. Nothing ingested.")
        return

    # upsert() inserts new records and updates existing ones without creating duplicates
    collection.upsert(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas,
    )

    print(f"Ingestion complete! Total records in '{COLLECTION_NAME}': {collection.count()}")


if __name__ == "__main__":
    ingest()
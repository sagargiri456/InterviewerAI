import os
import logging
from pathlib import Path
from typing import List, Dict, Optional
from openai import OpenAI
import chromadb
from app.config import settings



logger = logging.getLogger(__name__)

CHROMA_PATH = settings.CHROMA_PATH
COLLECTION_NAME = "role_knowledge"
EMBEDDING_MODEL = "text-embedding-3-small"


def _build_query_text(
    role: str,
    resume_text: str,
    history: Optional[List[Dict[str, Optional[str]]]] = None,
) -> str:
    """
    Resume ke key skills/projects aur recent Q&A ko milakar search query banata hai
    taaki har naye question ke liye fresh relevant topics retrieve hon.
    """
    parts = [f"Role: {role}", f"Candidate Resume:\n{resume_text[:1500]}"]

    if history:
        recent_qa = history[-2:]  # Pichhle 2 Q&A se context lein
        qa_lines = [
            f"Previous Q: {item.get('question_text', '')}\nAnswer: {(item.get('answer_text') or '')[:400]}"
            for item in recent_qa
        ]
        parts.append("Recent Interview Context:\n" + "\n".join(qa_lines))

    return "\n\n".join(parts)


def retrieve_relevant_chunks(
    role: str,
    resume_text: str,
    history: Optional[List[Dict[str, Optional[str]]]] = None,
    top_k: int = 3,
) -> List[str]:
    """
    ChromaDB se role ke mutabik top_k relevant knowledge chunks retrieve karta hai.
    Agar ChromaDB empty ho ya error aaye toh empty list return karta hai (graceful fallback).
    """
    api_key = settings.OPENAI_API_KEY
    if not api_key:
        logger.warning("OPENAI_API_KEY missing; skipping RAG retrieval.")
        return []

    try:
        chroma_client = chromadb.PersistentClient(path=CHROMA_PATH)
        collection = chroma_client.get_or_create_collection(name=COLLECTION_NAME)

        if collection.count() == 0:
            logger.warning(
                f"Chroma collection '{COLLECTION_NAME}' is empty. Falling back to base LLM knowledge."
            )
            return []

        query_text = _build_query_text(role=role, resume_text=resume_text, history=history)

        openai_client = OpenAI(api_key=api_key, timeout=15.0)
        emb_response = openai_client.embeddings.create(
            model=EMBEDDING_MODEL,
            input=query_text,
        )
        query_embedding = emb_response.data[0].embedding

        # Sirf matching role ke documents filter karke top_k results nikalein
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k,
            where={"role": role},
        )

        documents = results.get("documents", [[]])[0]
        metadatas = results.get("metadatas", [[]])[0]

        formatted_chunks = []
        for doc, meta in zip(documents, metadatas):
            topic = (meta or {}).get("topic", "Technical Topic")
            formatted_chunks.append(f"[Topic: {topic}]\n{doc}")

        logger.info(
            f"RAG retrieved {len(formatted_chunks)} chunks for role='{role}'."
        )
        return formatted_chunks

    except Exception as e:
        logger.error(f"RAG retrieval failed (falling back gracefully): {e}")
        return []
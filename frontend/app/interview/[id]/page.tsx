"use client";

import React, { useEffect, useState, FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import QuestionCard from "@/components/QuestionCard";
import { getInterview, submitAnswer, ApiError } from "@/lib/api";
import AuthGuard from "@/components/AuthGuard";

export default function InterviewPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;

  const [role, setRole] = useState<string>("");
  const [questionNumber, setQuestionNumber] = useState<number>(1);
  const [questionText, setQuestionText] = useState<string>("");
  const [answerText, setAnswerText] = useState<string>("");

  const [isLoadingInitial, setIsLoadingInitial] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Page load ya refresh hone par DB se current state fetch karein
  useEffect(() => {
    if (!sessionId) return;

    let isMounted = true;
    setIsLoadingInitial(true);
    setLoadError(null);

    getInterview(sessionId)
      .then((data) => {
        if (!isMounted) return;

        // Agar interview pehle hi complete ho chuka hai toh report page par bhej dein
        if (data.status === "completed") {
          router.replace(`/report/${sessionId}`);
          return;
        }

        const currentItem = data.qa_items.find(
          (item) => item.question_number === data.current_question_number
        );

        if (!currentItem) {
          setLoadError("Could not load the current interview question.");
          setIsLoadingInitial(false);
          return;
        }

        setRole(data.role);
        setQuestionNumber(data.current_question_number);
        setQuestionText(currentItem.question_text);
        setIsLoadingInitial(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        if (err instanceof ApiError) {
          setLoadError(err.detail);
        } else {
          setLoadError("Failed to load interview session.");
        }
        setIsLoadingInitial(false);
      });

    return () => {
      isMounted = false;
    };
  }, [sessionId, router]);

  const handleAnswerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !answerText.trim()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await submitAnswer(sessionId, answerText.trim());

      if (response.status === "completed") {
        router.push(`/report/${sessionId}`);
        return;
      }

      if (response.question && response.question_number) {
        setQuestionNumber(response.question_number);
        setQuestionText(response.question);
        setAnswerText("");
      }
      setIsSubmitting(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.detail);
      } else {
        setSubmitError("Failed to submit answer. Please try again.");
      }
      setIsSubmitting(false);
    }
  };

  if (isLoadingInitial) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <p className="text-gray-600 font-medium">Loading interview session...</p>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-md p-6 text-center space-y-4">
          <p className="text-red-600 font-medium">{loadError}</p>
          <button
            onClick={() => router.push("/")}
            className="py-2 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            Back to Setup
          </button>
        </div>
      </main>
    );
  }

  return (
    <AuthGuard>
      <main className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex justify-between items-center px-1">
          <h1 className="text-xl font-bold text-gray-900">InterviewerAI</h1>
          <span className="text-xs font-medium px-3 py-1 rounded-full bg-gray-200 text-gray-700 capitalize">
            {role.replace("_", " ")}
          </span>
        </div>

        <QuestionCard
          questionNumber={questionNumber}
          totalQuestions={5}
          questionText={questionText}
          answerText={answerText}
          onAnswerChange={setAnswerText}
          onSubmit={handleAnswerSubmit}
          isSubmitting={isSubmitting}
          error={submitError}
        />
      </div>
    </main>
    </AuthGuard>
  );
}
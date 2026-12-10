"use client";

import React, { useEffect, useState, FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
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
      <AuthGuard>
        <main className="py-8 sm:py-10 px-4">
          <div className="max-w-3xl mx-auto space-y-5 animate-pulse">
            <div className="flex justify-between items-center">
              <div className="h-6 w-40 rounded-md bg-slate-200" />
              <div className="h-6 w-28 rounded-full bg-slate-200" />
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex justify-between">
                <div className="h-5 w-28 rounded-full bg-slate-200" />
                <div className="h-4 w-20 rounded bg-slate-200" />
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200" />
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-3">
              <div className="h-4 w-24 rounded bg-slate-200" />
              <div className="h-5 w-full rounded bg-slate-200" />
              <div className="h-5 w-3/4 rounded bg-slate-200" />
            </div>
            <div className="bg-white border border-slate-200 rounded-xl h-56" />
          </div>
        </main>
      </AuthGuard>
    );
  }

  if (loadError) {
    return (
      <AuthGuard>
        <main className="py-16 px-4 flex items-center justify-center">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-4">
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Setup</span>
            </button>
          </div>
        </main>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <main className="py-8 sm:py-10 px-4">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                Technical Interview Session
              </h1>
              <p className="text-xs font-mono text-slate-400 mt-0.5">
                Session #{sessionId}
              </p>
            </div>
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 capitalize shadow-xs">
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

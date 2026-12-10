"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  MessageSquare,
  RotateCcw,
} from "lucide-react";
import AuthGuard from "@/components/AuthGuard";
import {
  getReport,
  getInterview,
  ReportResponse,
  InterviewDetailResponse,
  ApiError,
} from "@/lib/api";

export default function ReportPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;

  const [report, setReport] = useState<ReportResponse | null>(null);
  const [interviewDetail, setInterviewDetail] =
    useState<InterviewDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isIncomplete, setIsIncomplete] = useState<boolean>(false);

  useEffect(() => {
    if (!sessionId) return;

    let isMounted = true;
    setIsLoading(true);
    setError(null);
    setIsIncomplete(false);

    Promise.all([getReport(sessionId), getInterview(sessionId).catch(() => null)])
      .then(([reportData, detailData]) => {
        if (!isMounted) return;
        setReport(reportData);
        setInterviewDetail(detailData);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        if (err instanceof ApiError) {
          if (err.status === 409) {
            setIsIncomplete(true);
            setError("This interview is not completed yet.");
          } else {
            setError(err.detail);
          }
        } else {
          setError("Failed to load the interview report.");
        }
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [sessionId]);

  if (isLoading) {
    return (
      <AuthGuard>
        <main className="py-8 sm:py-10 px-4">
          <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-2">
                  <div className="h-5 w-32 rounded-full bg-slate-200" />
                  <div className="h-7 w-64 rounded bg-slate-200" />
                </div>
                <div className="h-20 w-36 rounded-xl bg-slate-200" />
              </div>
              <div className="h-4 w-full rounded bg-slate-200" />
              <div className="h-4 w-5/6 rounded bg-slate-200" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl h-52" />
              <div className="bg-white border border-slate-200 rounded-xl h-52" />
            </div>
          </div>
        </main>
      </AuthGuard>
    );
  }

  if (error || !report) {
    return (
      <AuthGuard>
        <main className="py-16 px-4 flex items-center justify-center">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-4">
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {isIncomplete && (
                <button
                  type="button"
                  onClick={() => router.push(`/interview/${sessionId}`)}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  <span>Continue Interview</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => router.push("/")}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Start New Interview</span>
              </button>
            </div>
          </div>
        </main>
      </AuthGuard>
    );
  }

  const getScoreStyle = (score: number) => {
    if (score >= 8) {
      return {
        box: "bg-emerald-50 border-emerald-200 text-emerald-700",
        label: "Strong Performance",
      };
    }
    if (score >= 5) {
      return {
        box: "bg-amber-50 border-amber-200 text-amber-700",
        label: "Developing",
      };
    }
    return {
      box: "bg-rose-50 border-rose-200 text-rose-700",
      label: "Needs Practice",
    };
  };

  const scoreStyle = getScoreStyle(report.overall_score);
  const qaItems = interviewDetail?.qa_items ?? [];

  return (
    <AuthGuard>
      <main className="py-8 sm:py-10 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Hero Card: Score + Role + Summary */}
          <section className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-mono text-slate-500">
                    Session #{sessionId}
                  </span>
                  {interviewDetail?.role && (
                    <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 capitalize">
                      {interviewDetail.role.replace("_", " ")}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                  Interview Evaluation Report
                </h1>
              </div>

              <div
                className={`px-5 py-3.5 rounded-xl border text-center sm:min-w-[160px] shrink-0 ${scoreStyle.box}`}
              >
                <div className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider font-semibold">
                  <Award className="h-3.5 w-3.5" />
                  <span>Overall Score</span>
                </div>
                <div className="text-3xl font-bold font-mono mt-1 tracking-tight">
                  {report.overall_score}
                  <span className="text-base font-medium opacity-70"> / 10</span>
                </div>
                <div className="text-[11px] font-medium mt-0.5 opacity-90">
                  {scoreStyle.label}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5 space-y-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Executive Summary
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {report.summary}
              </p>
            </div>
          </section>

          {/* 2-Column Strengths & Improvements */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Key Strengths */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Key Strengths
                </h2>
                <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-mono font-medium text-emerald-700">
                  {report.strengths.length}
                </span>
              </div>

              {report.strengths.length === 0 ? (
                <p className="text-sm text-slate-500 italic">
                  No specific strengths were demonstrated in these answers.
                </p>
              ) : (
                <ul className="space-y-3">
                  {report.strengths.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Areas for Improvement */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Areas for Improvement
                </h2>
                <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-mono font-medium text-amber-700">
                  {report.improvements.length}
                </span>
              </div>

              <ul className="space-y-3">
                {report.improvements.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-50 border border-amber-200 text-amber-700">
                      <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.25]" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 5-Question Q&A Breakdown */}
          {qaItems.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-base font-semibold text-slate-900">
                  Question &amp; Answer Breakdown
                </h2>
                <span className="text-xs font-mono text-slate-400">
                  {qaItems.length} questions
                </span>
              </div>

              <div className="space-y-3">
                {qaItems.map((qa) => (
                  <div
                    key={qa.question_number}
                    className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-6 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-6 shrink-0 items-center rounded-md bg-indigo-50 border border-indigo-200 px-2 text-xs font-mono font-semibold text-indigo-700">
                        Q{qa.question_number}
                      </span>
                      <h3 className="text-sm sm:text-base font-medium text-slate-900 leading-relaxed">
                        {qa.question_text}
                      </h3>
                    </div>

                    <div className="ml-0 sm:ml-9 rounded-lg bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <MessageSquare className="h-3 w-3" />
                        <span>Your Answer</span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                        {qa.answer_text || "No answer recorded."}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push("/history")}
              className="inline-flex items-center gap-2 py-2.5 px-4 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to History</span>
            </button>

            <button
              type="button"
              onClick={() => router.push("/")}
              className="inline-flex items-center gap-2 py-2.5 px-5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors cursor-pointer shadow-xs"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Start Another Mock Interview</span>
            </button>
          </div>
        </div>
      </main>
    </AuthGuard>
  );
}

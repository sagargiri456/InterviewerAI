"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getReport, ReportResponse, ApiError } from "@/lib/api";
import AuthGuard from "@/components/AuthGuard";

export default function ReportPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;

  const [report, setReport] = useState<ReportResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isIncomplete, setIsIncomplete] = useState<boolean>(false);

  useEffect(() => {
    if (!sessionId) return;

    let isMounted = true;
    setIsLoading(true);
    setError(null);
    setIsIncomplete(false);

    getReport(sessionId)
      .then((data) => {
        if (!isMounted) return;
        setReport(data);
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
      <main className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <p className="text-gray-600 font-medium">Loading your evaluation report...</p>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-md p-6 text-center space-y-4">
          <p className="text-red-600 font-medium">{error}</p>
          <div className="flex justify-center gap-3">
            {isIncomplete && (
              <button
                onClick={() => router.push(`/interview/${sessionId}`)}
                className="py-2 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                Continue Interview
              </button>
            )}
            <button
              onClick={() => router.push("/")}
              className="py-2 px-4 rounded-lg bg-gray-200 text-gray-800 text-sm font-semibold hover:bg-gray-300"
            >
              Start New Interview
            </button>
          </div>
        </div>
      </main>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 8) return "text-green-600 bg-green-50 border-green-200";
    if (score >= 5) return "text-yellow-700 bg-yellow-50 border-yellow-200";
    return "text-red-600 bg-red-50 border-red-200";
  };

  return (
    <AuthGuard>
        <main className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header & Overall Score */}
        <div className="bg-white rounded-xl shadow-md p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Interview Evaluation Report
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Session #{sessionId}
            </p>
          </div>

          <div
            className={`px-6 py-4 rounded-xl border text-center ${getScoreColor(
              report.overall_score
            )}`}
          >
            <div className="text-xs uppercase tracking-wider font-semibold">
              Overall Score
            </div>
            <div className="text-3xl font-extrabold mt-1">
              {report.overall_score} <span className="text-lg font-medium">/ 10</span>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-white rounded-xl shadow-md p-8 space-y-2">
          <h2 className="text-lg font-semibold text-gray-900">Summary</h2>
          <p className="text-gray-700 leading-relaxed">{report.summary}</p>
        </div>

        {/* Strengths & Improvements */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Strengths */}
          <div className="bg-white rounded-xl shadow-md p-6 space-y-4">
            <h2 className="text-lg font-semibold text-green-700">
              Key Strengths
            </h2>
            {report.strengths.length === 0 ? (
              <p className="text-sm text-gray-500 italic">
                No specific strengths were demonstrated in these answers.
              </p>
            ) : (
              <ul className="space-y-3">
                {report.strengths.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-gray-700"
                  >
                    <span className="text-green-600 font-bold mt-0.5">+</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Improvements */}
          <div className="bg-white rounded-xl shadow-md p-6 space-y-4">
            <h2 className="text-lg font-semibold text-amber-700">
              Areas to Improve
            </h2>
            <ul className="space-y-3">
              {report.improvements.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm text-gray-700"
                >
                  <span className="text-amber-600 font-bold mt-0.5">!</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex justify-center pt-2">
          <button
            onClick={() => router.push("/")}
            className="py-3 px-6 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors"
          >
            Start Another Mock Interview
          </button>
        </div>
      </div>
    </main>
    </AuthGuard>
  );
}
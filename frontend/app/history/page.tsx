"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AuthGuard from "@/components/AuthGuard";
import {
  getInterviewHistory,
  InterviewHistoryItem,
  ApiError,
} from "@/lib/api";

export default function HistoryPage() {
  const [interviews, setInterviews] = useState<InterviewHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    getInterviewHistory()
      .then((data) => {
        if (!isMounted) return;
        setInterviews(data);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        if (err instanceof ApiError) {
          setError(err.detail);
        } else {
          setError("Failed to load interview history.");
        }
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <AuthGuard>
      <main className="py-10 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Interview History
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Review your past mock interviews and evaluation reports.
              </p>
            </div>

            <Link
              href="/"
              className="py-2 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
            >
              + New Interview
            </Link>
          </div>

          {isLoading ? (
            <div className="bg-white rounded-xl shadow-md p-8 text-center text-gray-600">
              Loading your interviews...
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700 text-sm">
              {error}
            </div>
          ) : interviews.length === 0 ? (
            <div className="bg-white rounded-xl shadow-md p-10 text-center space-y-4">
              <p className="text-gray-600">
                You haven't taken any mock interviews yet.
              </p>
              <Link
                href="/"
                className="inline-block py-2.5 px-5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                Start Your First Interview
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {interviews.map((item) => {
                const isCompleted = item.status === "completed";
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h2 className="font-semibold text-gray-900 capitalize">
                          {item.role.replace("_", " ")}
                        </h2>
                        <span
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                            isCompleted
                              ? "bg-green-100 text-green-700"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {isCompleted ? "Completed" : "In Progress"}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">
                        Session #{item.id} • {formatDate(item.created_at)}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      {isCompleted && item.overall_score !== null && (
                        <div className="text-right">
                          <span className="text-xs text-gray-500 block">
                            Score
                          </span>
                          <span className="font-bold text-gray-900">
                            {item.overall_score} / 10
                          </span>
                        </div>
                      )}

                      <Link
                        href={
                          isCompleted
                            ? `/report/${item.id}`
                            : `/interview/${item.id}`
                        }
                        className={`py-2 px-4 rounded-lg text-sm font-semibold transition-colors ${
                          isCompleted
                            ? "bg-gray-100 text-gray-800 hover:bg-gray-200"
                            : "bg-blue-600 text-white hover:bg-blue-700"
                        }`}
                      >
                        {isCompleted ? "View Report" : "Resume"}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </AuthGuard>
  );
}
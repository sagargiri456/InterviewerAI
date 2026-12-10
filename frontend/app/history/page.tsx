"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ClipboardList,
  Plus,
} from "lucide-react";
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

  const getScoreBadgeClass = (score: number) => {
    if (score >= 8) return "bg-emerald-50 border-emerald-200 text-emerald-700";
    if (score >= 5) return "bg-amber-50 border-amber-200 text-amber-700";
    return "bg-rose-50 border-rose-200 text-rose-700";
  };

  return (
    <AuthGuard>
      <main className="py-8 sm:py-10 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Interview History
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Review past mock interviews, scores, and detailed feedback reports.
              </p>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 py-2 px-4 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors shadow-xs"
            >
              <Plus className="h-4 w-4" />
              <span>New Interview</span>
            </Link>
          </div>

          {isLoading ? (
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden animate-pulse">
              <div className="h-10 bg-slate-50 border-b border-slate-200" />
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="px-6 py-4 border-b last:border-b-0 border-slate-100 flex items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="h-4 w-40 rounded bg-slate-200" />
                    <div className="h-3 w-24 rounded bg-slate-100" />
                  </div>
                  <div className="h-6 w-20 rounded-full bg-slate-200" />
                  <div className="h-8 w-24 rounded-lg bg-slate-200" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 bg-rose-50 border border-rose-200 rounded-xl p-4 text-rose-700 text-sm"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          ) : interviews.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-12 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 border border-slate-200 text-slate-400">
                <ClipboardList className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">
                  No interviews yet
                </h2>
                <p className="text-sm text-slate-600 max-w-sm mx-auto">
                  You haven&apos;t completed any mock interviews yet. Upload your resume to start your first session.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex items-center gap-2 py-2.5 px-5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors shadow-xs"
              >
                <span>Start Your First Interview</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-5">Role</th>
                      <th className="py-3 px-5">Date</th>
                      <th className="py-3 px-5">Status</th>
                      <th className="py-3 px-5">Score</th>
                      <th className="py-3 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {interviews.map((item) => {
                      const isCompleted = item.status === "completed";
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-4 px-5">
                            <div className="font-medium text-slate-900 capitalize">
                              {item.role.replace("_", " ")}
                            </div>
                            <div className="text-xs font-mono text-slate-400 mt-0.5">
                              Session #{item.id}
                            </div>
                          </td>

                          <td className="py-4 px-5 text-slate-600 whitespace-nowrap font-mono text-xs">
                            {formatDate(item.created_at)}
                          </td>

                          <td className="py-4 px-5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                                isCompleted
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                                  : "bg-amber-50 border-amber-200 text-amber-700"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  isCompleted ? "bg-emerald-500" : "bg-amber-500"
                                }`}
                              />
                              {isCompleted ? "Completed" : "In Progress"}
                            </span>
                          </td>

                          <td className="py-4 px-5 whitespace-nowrap">
                            {isCompleted && item.overall_score !== null ? (
                              <span
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-mono font-semibold ${getScoreBadgeClass(
                                  item.overall_score
                                )}`}
                              >
                                {item.overall_score} / 10
                              </span>
                            ) : (
                              <span className="text-xs font-mono text-slate-400">
                                —
                              </span>
                            )}
                          </td>

                          <td className="py-4 px-5 text-right whitespace-nowrap">
                            <Link
                              href={
                                isCompleted
                                  ? `/report/${item.id}`
                                  : `/interview/${item.id}`
                              }
                              className={`inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-medium transition-colors ${
                                isCompleted
                                  ? "text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
                                  : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs"
                              }`}
                            >
                              <span>
                                {isCompleted ? "View Report" : "Resume"}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </AuthGuard>
  );
}

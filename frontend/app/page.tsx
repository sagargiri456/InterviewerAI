"use client";

import React, { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Code2,
  Layers,
  Loader2,
  Terminal,
} from "lucide-react";
import ResumeUpload from "@/components/ResumeUpload";
import { startInterview, AllowedRole, ApiError } from "@/lib/api";
import AuthGuard from "@/components/AuthGuard";

const ROLES: { value: AllowedRole; label: string; description: string }[] = [
  {
    value: "python_developer",
    label: "Python Developer",
    description: "Core Python, FastAPI/Django, APIs, databases, and backend concepts",
  },
  {
    value: "react_developer",
    label: "React Developer",
    description: "React hooks, state management, component architecture, and TypeScript",
  },
  {
    value: "fullstack_developer",
    label: "Full Stack Developer",
    description: "End-to-end web architecture, frontend UI, backend APIs, and SQL",
  },
];

const ROLE_ICONS: Record<AllowedRole, React.ComponentType<{ className?: string }>> = {
  python_developer: Terminal,
  react_developer: Code2,
  fullstack_developer: Layers,
};

export default function SetupPage() {
  const router = useRouter();

  const [selectedRole, setSelectedRole] = useState<AllowedRole | "">("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedRole) {
      setError("Please select a target job role before starting.");
      return;
    }

    if (!resumeFile) {
      setError("Please upload your resume in PDF format.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await startInterview(resumeFile, selectedRole);
      router.push(`/interview/${response.session_id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("An unexpected error occurred while starting the interview.");
      }
      setIsLoading(false);
    }
  };

  return (
    <AuthGuard>
      <main className="py-10 sm:py-14 px-4">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-mono font-medium text-slate-600 shadow-xs">
              <span>5 Questions</span>
              <span className="text-slate-300">•</span>
              <span>Voice + Text</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Configure your mock interview
            </h1>
            <p className="text-sm text-slate-600">
              Select your target engineering role and upload your resume to generate tailored technical questions.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Role Selection */}
              <div className="space-y-3">
                <label className="block text-sm font-medium text-slate-900">
                  Target Role
                </label>
                <div className="grid grid-cols-1 gap-3">
                  {ROLES.map((role) => {
                    const isSelected = selectedRole === role.value;
                    const Icon = ROLE_ICONS[role.value];
                    return (
                      <button
                        key={role.value}
                        type="button"
                        disabled={isLoading}
                        onClick={() => {
                          setSelectedRole(role.value);
                          setError(null);
                        }}
                        className={`flex items-start justify-between gap-4 text-left p-4 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? "border-indigo-600 bg-indigo-50/60 ring-4 ring-indigo-500/15"
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 bg-white"
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        <div className="flex items-start gap-3.5">
                          <span
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                              isSelected
                                ? "border-indigo-200 bg-indigo-600 text-white"
                                : "border-slate-200 bg-slate-50 text-slate-600"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {role.label}
                            </div>
                            <div className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                              {role.description}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isSelected
                              ? "border-indigo-600 bg-indigo-600 text-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Resume Upload */}
              <ResumeUpload
                file={resumeFile}
                onFileSelect={setResumeFile}
                onValidationError={setError}
                disabled={isLoading}
              />

              {/* Error Alert */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer shadow-xs"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing Resume & Preparing Question 1...</span>
                  </>
                ) : (
                  <>
                    <span>Start Mock Interview</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </main>
    </AuthGuard>
  );
}

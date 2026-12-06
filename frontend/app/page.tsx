"use client";

import React, { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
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
      <main className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="max-w-xl w-full bg-white rounded-xl shadow-md p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">InterviewerAI</h1>
            <p className="text-sm text-gray-600 mt-1">
              Upload your resume and select a role to start a 5-question AI mock interview.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Role Selection */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">
                Select Target Role
              </label>
              <div className="grid grid-cols-1 gap-3">
                {ROLES.map((role) => {
                  const isSelected = selectedRole === role.value;
                  return (
                    <button
                      key={role.value}
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        setSelectedRole(role.value);
                        setError(null);
                      }}
                      className={`text-left p-4 rounded-lg border transition-all ${
                        isSelected
                          ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
                          : "border-gray-200 hover:border-gray-300 bg-white"
                      } disabled:opacity-50`}
                    >
                      <div className="font-semibold text-gray-900">{role.label}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {role.description}
                      </div>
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
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-lg bg-blue-600 text-white font-semibold
                hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
            >
              {isLoading
                ? "Analyzing Resume & Preparing Question 1..."
                : "Start Mock Interview"}
            </button>
          </form>
        </div>
      </main>
    </AuthGuard>
  );
}
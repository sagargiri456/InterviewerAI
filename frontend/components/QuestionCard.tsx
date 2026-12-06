"use client";

import React, { FormEvent } from "react";

interface QuestionCardProps {
  questionNumber: number;
  totalQuestions?: number;
  questionText: string;
  answerText: string;
  onAnswerChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  isSubmitting: boolean;
  error: string | null;
}

export default function QuestionCard({
  questionNumber,
  totalQuestions = 5,
  questionText,
  answerText,
  onAnswerChange,
  onSubmit,
  isSubmitting,
  error,
}: QuestionCardProps) {
  const progressPercent = (questionNumber / totalQuestions) * 100;

  return (
    <div className="bg-white rounded-xl shadow-md p-8 space-y-6">
      {/* Progress Header */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-sm font-medium text-gray-600">
          <span>
            Question {questionNumber} of {totalQuestions}
          </span>
          <span>{Math.round(progressPercent)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Question Text */}
      <div className="p-5 bg-blue-50 border border-blue-100 rounded-lg">
        <p className="text-xs uppercase tracking-wider font-semibold text-blue-700 mb-1">
          Interviewer
        </p>
        <h2 className="text-lg font-medium text-gray-900 leading-relaxed">
          {questionText}
        </h2>
      </div>

      {/* Answer Form */}
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="candidate-answer"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Your Answer
          </label>
          <textarea
            id="candidate-answer"
            rows={6}
            value={answerText}
            onChange={(e) => onAnswerChange(e.target.value)}
            disabled={isSubmitting}
            placeholder="Type your detailed answer here..."
            className="w-full rounded-lg border border-gray-300 p-3 text-gray-900
              focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none
              disabled:bg-gray-100 disabled:text-gray-500"
          />
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || !answerText.trim()}
            className="py-2.5 px-6 rounded-lg bg-blue-600 text-white font-semibold
              hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
          >
            {isSubmitting
              ? questionNumber === totalQuestions
                ? "Evaluating Interview..."
                : "Loading Next Question..."
              : questionNumber === totalQuestions
              ? "Finish & Generate Report"
              : "Submit Answer"}
          </button>
        </div>
      </form>
    </div>
  );
}
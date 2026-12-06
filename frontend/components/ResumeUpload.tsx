"use client";

import React, { ChangeEvent } from "react";

interface ResumeUploadProps {
  file: File | null;
  onFileSelect: (file: File | null) => void;
  onValidationError: (error: string | null) => void;
  disabled?: boolean;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export default function ResumeUpload({
  file,
  onFileSelect,
  onValidationError,
  disabled = false,
}: ResumeUploadProps) {
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] || null;
    onValidationError(null);

    if (!selectedFile) {
      onFileSelect(null);
      return;
    }

    // Check 1: File type PDF hona chahiye
    const isPdfType = selectedFile.type === "application/pdf";
    const isPdfExt = selectedFile.name.toLowerCase().endsWith(".pdf");

    if (!isPdfType && !isPdfExt) {
      onFileSelect(null);
      onValidationError("Only PDF files are allowed. Please select a .pdf file.");
      e.target.value = "";
      return;
    }

    // Check 2: File size 5 MB se zyada na ho
    if (selectedFile.size > MAX_FILE_SIZE) {
      onFileSelect(null);
      onValidationError("File size exceeds 5 MB. Please upload a smaller PDF.");
      e.target.value = "";
      return;
    }

    onFileSelect(selectedFile);
  };

  return (
    <div className="space-y-2">
      <label
        htmlFor="resume-upload"
        className="block text-sm font-medium text-gray-700"
      >
        Upload Resume (PDF, max 5 MB)
      </label>

      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition-colors bg-gray-50">
        <input
          id="resume-upload"
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          disabled={disabled}
          className="block w-full text-sm text-gray-600
            file:mr-4 file:py-2 file:px-4
            file:rounded-md file:border-0
            file:text-sm file:font-semibold
            file:bg-blue-600 file:text-white
            hover:file:bg-blue-700
            disabled:opacity-50 cursor-pointer"
        />

        {file ? (
          <p className="mt-3 text-sm text-green-700 font-medium">
            Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
          </p>
        ) : (
          <p className="mt-2 text-xs text-gray-500">
            Text-based PDF resumes work best (scanned images are not supported).
          </p>
        )}
      </div>
    </div>
  );
}
"use client";

import React, { ChangeEvent } from "react";
import { CheckCircle2, FileText, UploadCloud } from "lucide-react";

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
      <div className="flex items-center justify-between">
        <span className="block text-sm font-medium text-slate-900">
          Resume
        </span>
        <span className="text-xs font-mono text-slate-400">PDF up to 5MB</span>
      </div>

      <label
        htmlFor="resume-upload"
        className={`group flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-7 text-center transition-all ${
          disabled
            ? "border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed"
            : file
            ? "border-indigo-300 bg-indigo-50/40 hover:border-indigo-400 cursor-pointer"
            : "border-slate-200 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30 cursor-pointer"
        }`}
      >
        <input
          id="resume-upload"
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          disabled={disabled}
          className="sr-only"
        />

        <div
          className={`mb-3 flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
            file
              ? "border-indigo-200 bg-white text-indigo-600 shadow-xs"
              : "border-slate-200 bg-white text-slate-500 group-hover:border-indigo-200 group-hover:text-indigo-600 shadow-xs"
          }`}
        >
          <UploadCloud className="h-5 w-5" />
        </div>

        <p className="text-sm font-medium text-slate-900">
          {file ? "Click to replace resume PDF" : "Click to upload your resume"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Text-based PDFs work best (scanned image PDFs are not supported)
        </p>

        {file && (
          <div className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate max-w-[220px] sm:max-w-xs">{file.name}</span>
            <span className="font-mono text-emerald-600 shrink-0">
              ({(file.size / 1024).toFixed(1)} KB)
            </span>
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          </div>
        )}
      </label>
    </div>
  );
}

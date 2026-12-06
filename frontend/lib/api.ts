const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

// --- Types matching Backend Pydantic Schemas ---

export type AllowedRole =
  | "python_developer"
  | "react_developer"
  | "fullstack_developer";

export interface StartInterviewResponse {
  session_id: number;
  question_number: number;
  total_questions: number;
  question: string;
}

export interface QAItem {
  question_number: number;
  question_text: string;
  answer_text: string | null;
}

export interface InterviewDetailResponse {
  id: number;
  role: string;
  status: "in_progress" | "completed";
  current_question_number: number;
  qa_items: QAItem[];
}

export interface SubmitAnswerResponse {
  status: "in_progress" | "completed";
  question_number?: number;
  total_questions: number;
  question?: string;
}

export interface ReportResponse {
  overall_score: number;
  summary: string;
  strengths: string[];
  improvements: string[];
}

// --- Consistent Custom Error Class ---

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

// --- Core Fetch Helper ---

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let detail = "Something went wrong. Please try again.";
    try {
      const errorData = await response.json();
      if (errorData?.detail) {
        detail =
          typeof errorData.detail === "string"
            ? errorData.detail
            : JSON.stringify(errorData.detail);
      }
    } catch {
      // Agar response JSON nahi hai toh default message use karein
    }
    throw new ApiError(response.status, detail);
  }

  return response.json() as Promise<T>;
}

async function safeFetch(url: string, options?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, options);
  } catch {
    throw new ApiError(
      0,
      "Unable to connect to the server. Please check if the backend is running."
    );
  }
}

// --- API Functions ---

export async function checkHealth(): Promise<{ status: string }> {
  const res = await safeFetch(`${API_BASE_URL}/health`);
  return handleResponse<{ status: string }>(res);
}

export async function startInterview(
  resumeFile: File,
  role: AllowedRole
): Promise<StartInterviewResponse> {
  const formData = new FormData();
  formData.append("resume", resumeFile);
  formData.append("role", role);

  // Note: FormData bhejte waqt Content-Type header manually set NA karein;
  // browser automatically boundary ke saath multipart/form-data set karta hai.
  const res = await safeFetch(`${API_BASE_URL}/interviews`, {
    method: "POST",
    body: formData,
  });

  return handleResponse<StartInterviewResponse>(res);
}

export async function getInterview(
  sessionId: number | string
): Promise<InterviewDetailResponse> {
  const res = await safeFetch(`${API_BASE_URL}/interviews/${sessionId}`);
  return handleResponse<InterviewDetailResponse>(res);
}

export async function submitAnswer(
  sessionId: number | string,
  answerText: string
): Promise<SubmitAnswerResponse> {
  const res = await safeFetch(`${API_BASE_URL}/interviews/${sessionId}/answers`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ answer_text: answerText }),
  });

  return handleResponse<SubmitAnswerResponse>(res);
}

export async function getReport(
  sessionId: number | string
): Promise<ReportResponse> {
  const res = await safeFetch(`${API_BASE_URL}/interviews/${sessionId}/report`);
  return handleResponse<ReportResponse>(res);
}
import { getToken, clearToken } from "./auth";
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

export interface TranscribeResponse {
  transcript: string;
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
//Auth types
export interface UserResponse {
  id: number;
  email: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

// InterviewHistory type
export interface InterviewHistoryItem {
  id: number;
  role: string;
  status: "in_progress" | "completed";
  created_at: string;
  overall_score: number | null;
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

// --- Auth Header Helper ---
function getAuthHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const token = getToken();
  if (token) {
    return {
      ...extraHeaders,
      Authorization: `Bearer ${token}`,
    };
  }
  return extraHeaders;
}

// --- Core Fetch Helper ---

async function handleResponse<T>(
  response: Response,
  redirectOn401: boolean = true
): Promise<T> {
  if (!response.ok) {
    if (response.status === 401 && redirectOn401 && typeof window !== "undefined") {
      clearToken();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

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
      // Ignore JSON parse error
    }
    throw new ApiError(response.status, detail);
  }

  return response.json() as Promise<T>;
}

async function safeFetch(url: string, options?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, options);
  } catch (err) {
    // Allow intentional request cancellations (e.g. AbortController cleanup) to propagate
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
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
    headers: getAuthHeaders(),
    body: formData,
  });

  return handleResponse<StartInterviewResponse>(res);
}

export async function getInterview(
  sessionId: number | string
): Promise<InterviewDetailResponse> {
  const res = await safeFetch(`${API_BASE_URL}/interviews/${sessionId}`,{
    headers:getAuthHeaders()
  });
  return handleResponse<InterviewDetailResponse>(res);
}

export async function submitAnswer(
  sessionId: number | string,
  answerText: string
): Promise<SubmitAnswerResponse> {
  const res = await safeFetch(`${API_BASE_URL}/interviews/${sessionId}/answers`, {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ answer_text: answerText }),
  });

  return handleResponse<SubmitAnswerResponse>(res);
}

export async function getReport(
  sessionId: number | string
): Promise<ReportResponse> {
  const res = await safeFetch(`${API_BASE_URL}/interviews/${sessionId}/report`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<ReportResponse>(res);
}

// --- Auth API Functions ---
export async function signupUser(
  email: string,
  password: string
): Promise<UserResponse> {
  const res = await safeFetch(`${API_BASE_URL}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return handleResponse<UserResponse>(res, false);
}

export async function loginUser(
  email: string,
  password: string
): Promise<TokenResponse> {
  const res = await safeFetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return handleResponse<TokenResponse>(res, false);
}

export async function getCurrentUser(): Promise<UserResponse> {
  const res = await safeFetch(`${API_BASE_URL}/auth/me`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<UserResponse>(res);
}

// Helper function to get the Interview History from the backend.
export async function getInterviewHistory(): Promise<InterviewHistoryItem[]> {
  const res = await safeFetch(`${API_BASE_URL}/interviews`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<InterviewHistoryItem[]>(res);
}

export async function transcribeAudio(
  audioBlob: Blob,
  filename: string = "recording.webm"
): Promise<TranscribeResponse> {
  const formData = new FormData();
  formData.append("audio", audioBlob, filename);

  const res = await safeFetch(`${API_BASE_URL}/voice/transcribe`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: formData,
  });

  return handleResponse<TranscribeResponse>(res);
}

export async function synthesizeSpeech(
  text: string,
  signal?: AbortSignal
): Promise<Blob> {
  const res = await safeFetch(`${API_BASE_URL}/voice/speak`, {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ text }),
    signal,
  });

  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      clearToken();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    let detail = "Failed to generate speech audio.";
    try {
      const errorData = await res.json();
      if (errorData?.detail) detail = errorData.detail;
    } catch {
      // Ignore JSON parse error
    }
    throw new ApiError(res.status, detail);
  }

  return res.blob();
}
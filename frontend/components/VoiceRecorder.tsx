"use client";

import React, { useState, useRef, useEffect } from "react";
import { AlertCircle, Loader2, Mic, Square } from "lucide-react";
import { transcribeAudio, ApiError } from "@/lib/api";
import AudioWaveform from "./AudioWaveform";

interface VoiceRecorderProps {
  onTranscriptReady: (transcript: string) => void;
  disabled?: boolean;
}

export default function VoiceRecorder({
  onTranscriptReady,
  disabled = false,
}: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    setMicError(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setMicError(
        "Microphone recording is not supported in this browser. Please type your answer below."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setActiveStream(stream);
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";
      const mediaRecorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        // Mic hardware release karein taaki browser tab ka red dot band ho jaye
        stream.getTracks().forEach((track) => track.stop());
        setActiveStream(null);

        const audioBlob = new Blob(audioChunksRef.current, {
          type: mediaRecorder.mimeType || "audio/webm",
        });

        if (audioBlob.size === 0) {
          setMicError("No audio was captured. Please try speaking again.");
          return;
        }

        setIsTranscribing(true);
        try {
          const result = await transcribeAudio(audioBlob, "answer.webm");
          onTranscriptReady(result.transcript);
        } catch (err) {
          if (err instanceof ApiError) {
            setMicError(err.detail);
          } else {
            setMicError(
              "Could not transcribe audio. You can still type your answer below."
            );
          }
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setSecondsElapsed(0);

      timerRef.current = setInterval(() => {
        setSecondsElapsed((prev) => prev + 1);
      }, 1000);
    } catch {
      setMicError(
        "Microphone permission denied or unavailable. Please type your answer below."
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setActiveStream(null);
    setIsRecording(false);
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remSec = sec % 60;
    return `${mins}:${remSec < 10 ? "0" : ""}${remSec}`;
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        {!isRecording ? (
          <button
            type="button"
            onClick={startRecording}
            disabled={disabled || isTranscribing}
            className="inline-flex items-center gap-2 py-2 px-3.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-medium hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-xs"
          >
            {isTranscribing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                <span>Transcribing...</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 text-indigo-600" />
                <span>Record Voice Answer</span>
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-2 py-2 px-3.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs sm:text-sm font-medium hover:bg-rose-100 transition-colors cursor-pointer"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-600" />
            </span>
            <Square className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
            <span>Stop Recording</span>
            <span className="font-mono text-xs text-rose-600">
              {formatTimer(secondsElapsed)}
            </span>
          </button>
        )}

        <span className="text-xs text-slate-400">
          {isRecording
            ? "Listening... click stop when finished"
            : isTranscribing
            ? "Converting speech to editable text..."
            : "Speak or edit text directly"}
        </span>
      </div>

      <AudioWaveform
        isActive={isRecording}
        stream={activeStream}
        variant="rose"
        label="Listening"
      />

      {micError && (
        <div
          role="alert"
          className="flex items-start gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-600" />
          <span>{micError}</span>
        </div>
      )}
    </div>
  );
}

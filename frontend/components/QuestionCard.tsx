"use client";

import React, { FormEvent, useState, useEffect, useRef } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Square,
  Volume2,
} from "lucide-react";
import VoiceRecorder from "./VoiceRecorder";
import AudioWaveform from "./AudioWaveform";
import { synthesizeSpeech } from "@/lib/api";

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

  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [activeAudioElement, setActiveAudioElement] =
    useState<HTMLAudioElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  // Track active TTS request ID & AbortController so React Strict Mode double-mounts
  // or rapid question changes cancel stale async requests and never play audio twice simultaneously.
  const abortControllerRef = useRef<AbortController | null>(null);
  const audioRequestIdRef = useRef(0);

  const cleanupAudio = () => {
    audioRequestIdRef.current += 1;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setIsPlayingAudio(false);
    setIsLoadingAudio(false);
    setActiveAudioElement(null);
  };

  const playQuestionAudio = async () => {
    if (!questionText) return;
    cleanupAudio();

    const requestId = audioRequestIdRef.current;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoadingAudio(true);
    setAudioError(null);

    try {
      const mp3Blob = await synthesizeSpeech(questionText, controller.signal);

      // Ignore stale responses if cleanupAudio() or a newer TTS request ran while fetching
      if (controller.signal.aborted || requestId !== audioRequestIdRef.current) {
        return;
      }

      const url = URL.createObjectURL(mp3Blob);
      audioUrlRef.current = url;

      const audio = new Audio(url);
      audioRef.current = audio;
      setActiveAudioElement(audio);

      audio.onplay = () => setIsPlayingAudio(true);
      audio.onended = () => {
        setIsPlayingAudio(false);
        setActiveAudioElement(null);
      };
      audio.onerror = () => {
        setIsPlayingAudio(false);
        setActiveAudioElement(null);
        setAudioError("Could not play question audio.");
      };

      await audio.play();
    } catch {
      if (controller.signal.aborted || requestId !== audioRequestIdRef.current) {
        return;
      }
      // Browser autoplay block ya TTS error hone par user button click karke sun sakta hai
      setAudioError("Click 'Play Audio' to hear this question.");
    } finally {
      if (requestId === audioRequestIdRef.current) {
        setIsLoadingAudio(false);
      }
    }
  };

  // Har naye question par audio fetch karke play karne ki koshish karein
  // Deferring via setTimeout avoids synchronous setState in the effect and lets
  // React Strict Mode's simulated unmount cancel the timer before a duplicate TTS fetch fires.
  useEffect(() => {
    const timerId = setTimeout(() => {
      playQuestionAudio();
    }, 0);
    return () => {
      clearTimeout(timerId);
      cleanupAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionText]);

  const handleTranscriptReady = (transcript: string) => {
    const updated = answerText.trim()
      ? `${answerText.trim()} ${transcript}`
      : transcript;
    onAnswerChange(updated);
  };

  const formattedQNum = String(questionNumber).padStart(2, "0");
  const formattedTotal = String(totalQuestions).padStart(2, "0");

  return (
    <div className="space-y-5">
      {/* Progress Header */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 sm:px-6 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-mono font-medium text-indigo-700">
              Question {questionNumber} of {totalQuestions}
            </span>
            <span className="hidden sm:inline text-xs font-mono text-slate-400">
              {formattedQNum} / {formattedTotal}
            </span>
          </div>
          <span className="text-xs font-mono font-medium text-slate-500">
            {Math.round(progressPercent)}% complete
          </span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-indigo-600 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Elevated Interviewer Question Card */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <MessageSquare className="h-4 w-4" />
            <span>Interviewer</span>
          </div>

          <button
            type="button"
            onClick={isPlayingAudio ? cleanupAudio : playQuestionAudio}
            disabled={isLoadingAudio}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors disabled:opacity-50 cursor-pointer ${
              isPlayingAudio
                ? "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"
            }`}
          >
            {isLoadingAudio ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                <span>Loading Audio...</span>
              </>
            ) : isPlayingAudio ? (
              <>
                <Square className="h-3.5 w-3.5 fill-indigo-600 text-indigo-600" />
                <span>Stop Audio</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-indigo-600" />
                <span>Play / Replay Audio</span>
              </>
            )}
          </button>
        </div>

        <h2 className="text-lg sm:text-xl font-medium text-slate-900 leading-relaxed">
          {questionText}
        </h2>

        <AudioWaveform
          isActive={isPlayingAudio}
          audioElement={activeAudioElement}
          variant="indigo"
          label="Speaking"
        />

        {audioError && (
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Volume2 className="h-3.5 w-3.5 text-slate-400" />
            <span>{audioError}</span>
          </p>
        )}
      </div>

      {/* Answer Card */}
      <form
        onSubmit={onSubmit}
        className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden"
      >
        <div className="px-5 sm:px-6 pt-4 pb-1 flex items-center justify-between">
          <label
            htmlFor="candidate-answer"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Your Response
          </label>
          <span className="text-xs font-mono text-slate-400">
            {answerText.trim().length} chars
          </span>
        </div>

        <textarea
          id="candidate-answer"
          rows={6}
          value={answerText}
          onChange={(e) => onAnswerChange(e.target.value)}
          disabled={isSubmitting}
          placeholder="Record your voice answer below or type your technical explanation directly..."
          className="w-full border-0 bg-white px-5 sm:px-6 py-3 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:ring-0 outline-none resize-y disabled:bg-slate-50 disabled:text-slate-500"
        />

        {error && (
          <div className="px-5 sm:px-6 pb-4">
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          </div>
        )}

        <div className="bg-slate-50 border-t border-slate-200 px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1 min-w-0">
            <VoiceRecorder
              onTranscriptReady={handleTranscriptReady}
              disabled={isSubmitting}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !answerText.trim()}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0 shadow-xs"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>
                  {questionNumber === totalQuestions
                    ? "Evaluating Interview..."
                    : "Loading Next Question..."}
                </span>
              </>
            ) : questionNumber === totalQuestions ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Finish & Generate Report</span>
              </>
            ) : (
              <>
                <span>Submit Answer</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

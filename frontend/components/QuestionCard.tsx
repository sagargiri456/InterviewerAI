"use client";

import React, { FormEvent, useState, useEffect, useRef } from "react";
import VoiceRecorder from "./VoiceRecorder";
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

      audio.onplay = () => setIsPlayingAudio(true);
      audio.onended = () => setIsPlayingAudio(false);
      audio.onerror = () => {
        setIsPlayingAudio(false);
        setAudioError("Could not play question audio.");
      };

      await audio.play();
    } catch {
      if (controller.signal.aborted || requestId !== audioRequestIdRef.current) {
        return;
      }
      // Browser autoplay block ya TTS error hone par user button click karke sun sakta hai
      setAudioError("Click 'Listen to Question' to play audio.");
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

      {/* Question Text + Audio Controls */}
      <div className="p-5 bg-blue-50 border border-blue-100 rounded-lg space-y-3">
        <div className="flex justify-between items-center">
          <p className="text-xs uppercase tracking-wider font-semibold text-blue-700">
            Interviewer
          </p>
          <button
            type="button"
            onClick={isPlayingAudio ? cleanupAudio : playQuestionAudio}
            disabled={isLoadingAudio}
            className="text-xs font-semibold px-3 py-1 rounded-md bg-white border border-blue-200 text-blue-700 hover:bg-blue-100 transition-colors disabled:opacity-50"
          >
            {isLoadingAudio
              ? "Loading Audio..."
              : isPlayingAudio
              ? "⏹ Stop Audio"
              : "🔊 Listen to Question"}
          </button>
        </div>

        <h2 className="text-lg font-medium text-gray-900 leading-relaxed">
          {questionText}
        </h2>

        {audioError && (
          <p className="text-xs text-blue-700">{audioError}</p>
        )}
      </div>

      {/* Answer Form (Voice + Text Fallback) */}
      <form onSubmit={onSubmit} className="space-y-4">
        <VoiceRecorder
          onTranscriptReady={handleTranscriptReady}
          disabled={isSubmitting}
        />

        <div>
          <label
            htmlFor="candidate-answer"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Your Answer (Speak above or type/edit directly)
          </label>
          <textarea
            id="candidate-answer"
            rows={6}
            value={answerText}
            onChange={(e) => onAnswerChange(e.target.value)}
            disabled={isSubmitting}
            placeholder="Your voice transcription will appear here, or you can type your answer directly..."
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
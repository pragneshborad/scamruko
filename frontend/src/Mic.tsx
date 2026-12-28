import { useEffect, useRef, useState } from "react";
import { AppError } from "./api";
import { MAX_SECONDS, allowSound, startRecording } from "./media";
import type { Recording } from "./media";
import type { ErrorCode, Words } from "./words";

interface Props {
  words: Words;
  label: string;
  /** What the app is doing now. The button waits until it is null. */
  busy: string | null;
  onRecording: (on: boolean) => void;
  onVoice: (getWav: () => Promise<Blob>) => void;
  onError: (code: ErrorCode | null) => void;
}

export function Mic({ words, label, busy, onRecording, onVoice, onError }: Props) {
  const [left, setLeft] = useState<number | null>(null); // seconds left, or null when not recording
  const recording = useRef<Recording | null>(null);
  const starting = useRef(false);
  const gone = useRef(false);
  const isRecording = left !== null;

  // Leaving the screen always switches the microphone off, even while the phone still asks for permission.
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      recording.current?.cancel();
      recording.current = null;
    };
  }, []);

  function finish() {
    const current = recording.current;
    if (!current) return;
    recording.current = null;
    setLeft(null);
    onRecording(false);
    onVoice(() => current.stop());
  }

  useEffect(() => {
    if (left === null) return;
    if (left === 0) {
      finish();
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  const latest = useRef(finish);
  latest.current = finish;

  async function press() {
    allowSound();
    if (isRecording) {
      finish();
      return;
    }
    if (starting.current) return;
    starting.current = true;
    onError(null);
    try {
      const started = await startRecording(() => latest.current()); // one tap is enough: silence ends it
      if (gone.current) {
        started.cancel();
        return;
      }
      recording.current = started;
      setLeft(MAX_SECONDS);
      onRecording(true);
    } catch (problem) {
      onError(problem instanceof AppError ? problem.code : "mic_missing");
    } finally {
      starting.current = false;
    }
  }

  return (
    <>
      <button
        type="button"
        className="mic"
        data-state={isRecording ? "recording" : busy ? "busy" : "ready"}
        disabled={busy !== null}
        onClick={press}
        aria-label={isRecording ? words.micStop : label}
      >
        {isRecording ? (
          <span className="seconds">{left}</span>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15Zm6.5-3.5a6.5 6.5 0 0 1-13 0h-2a8.5 8.5 0 0 0 7.5 8.44V23h2v-3.06a8.5 8.5 0 0 0 7.5-8.44Z" />
          </svg>
        )}
      </button>
      <p className="mic-label" role="status">
        {busy ?? (isRecording ? words.micStop : label)}
        {isRecording && (
          <small aria-hidden="true">
            {left} {words.secondsLeft}
          </small>
        )}
      </p>
      <p className="notice">{words.notice}</p>
    </>
  );
}

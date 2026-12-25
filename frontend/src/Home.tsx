import { useEffect, useRef, useState } from "react";
import { AppError } from "./api";
import type { Step } from "./App";
import { Call1930 } from "./Call1930";
import { MAX_SECONDS, startRecording } from "./media";
import type { Recording } from "./media";
import { LANGUAGES } from "./words";
import type { ErrorCode, Lang, Words } from "./words";

interface Props {
  words: Words;
  lang: Lang;
  onLang: (lang: Lang) => void;
  text: string;
  onText: (text: string) => void;
  step: Step | null;
  error: string | null;
  onError: (code: ErrorCode | null) => void;
  onTap: () => void;
  onVoice: (getWav: () => Promise<Blob>) => void;
  onPhoto: (file: File) => void;
  onCheck: () => void;
}

export function Home(props: Props) {
  const { words, lang, text, step, error } = props;
  const [left, setLeft] = useState<number | null>(null); // seconds left, or null when not recording
  const recording = useRef<Recording | null>(null);
  const starting = useRef(false);
  const photo = useRef<HTMLInputElement>(null);
  const isRecording = left !== null;
  const isBusy = step !== null;

  // Leaving this screen always switches the microphone off.
  useEffect(
    () => () => {
      recording.current?.cancel();
      recording.current = null;
    },
    [],
  );

  function finish() {
    const current = recording.current;
    if (!current) return;
    recording.current = null;
    setLeft(null);
    props.onVoice(() => current.stop());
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

  async function pressMic() {
    props.onTap();
    if (isRecording) {
      finish();
      return;
    }
    if (starting.current) return;
    starting.current = true;
    props.onError(null);
    try {
      recording.current = await startRecording();
      setLeft(MAX_SECONDS);
    } catch (problem) {
      props.onError(problem instanceof AppError ? problem.code : "mic_missing");
    } finally {
      starting.current = false;
    }
  }

  return (
    <main className="home">
      <header>
        <span className="name">Ruko</span>
        <div className="languages" role="group" aria-label="Language">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              lang={l.id}
              aria-pressed={l.id === lang}
              disabled={isBusy || isRecording}
              onClick={() => props.onLang(l.id)}
            >
              {l.name}
            </button>
          ))}
        </div>
      </header>

      <h1>{words.headline}</h1>

      <button
        className="mic"
        data-state={isRecording ? "recording" : isBusy ? "busy" : "ready"}
        disabled={isBusy}
        onClick={pressMic}
        aria-describedby="mic-label"
        aria-label={isRecording ? words.micStop : words.micStart}
      >
        {isRecording ? (
          <span className="seconds">{left}</span>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15Zm6.5-3.5a6.5 6.5 0 0 1-13 0h-2a8.5 8.5 0 0 0 7.500 8.440V23h2v-3.060a8.500 8.500 0 0 0 7.500-8.440Z" />
          </svg>
        )}
      </button>
      <p className="mic-label" id="mic-label" role="status">
        {step ? words[step] : isRecording ? words.micStop : words.micStart}
        {isRecording && (
          <small aria-hidden="true">
            {left} {words.secondsLeft}
          </small>
        )}
      </p>
      <p className="notice">{words.notice}</p>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          props.onTap();
          props.onCheck();
        }}
      >
        <label htmlFor="message">{words.orType}</label>
        <textarea
          id="message"
          rows={4}
          maxLength={4000}
          placeholder={words.placeholder}
          value={text}
          disabled={isBusy || isRecording}
          onChange={(event) => props.onText(event.target.value)}
        />
        <div className="actions">
          <button
            type="button"
            className="plain"
            disabled={isBusy || isRecording}
            onClick={() => {
              props.onTap();
              photo.current?.click();
            }}
          >
            {words.photo}
          </button>
          <button className="strong" disabled={isBusy || isRecording || !text.trim()}>
            {words.check}
          </button>
        </div>
        <input
          ref={photo}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = ""; // so the same photo can be chosen again
            if (file) props.onPhoto(file);
          }}
        />
      </form>

      <Call1930 words={words} />
      <footer>
        <p>{words.privacy}</p>
        <p>{words.about}</p>
      </footer>
    </main>
  );
}

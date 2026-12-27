import { useEffect, useRef, useState } from "react";
import type { PracticeCall } from "./practiceCall";
import { TOUR } from "./tour";
import { errorText } from "./words";
import type { ErrorCode, Lang, Words } from "./words";

const MOST_SECONDS = 120; // a call is paid by the minute

function reason(problem: unknown): ErrorCode {
  const name = problem instanceof Error ? problem.name : "";
  if (name === "NotAllowedError") return "mic_refused";
  if (name === "NotFoundError" || name === "NotReadableError") return "mic_missing";
  return name === "RateLimitError" ? "visitor_limit" : "failed";
}

/** A practice call with a made-up scammer, played by our agent on Sarvam's Voice Agents. Hidden until it is set up. */
export function Practice({ words, lang, disabled }: { words: Words; lang: Lang; disabled: boolean }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<"idle" | "connecting" | "talking">("idle");
  const [lines, setLines] = useState<{ isCaller: boolean; text: string }[]>([]);
  const [error, setError] = useState<ErrorCode | null>(null);
  const call = useRef<PracticeCall | null>(null);
  const run = useRef(0); // leaving the screen or ending the call makes older answers count for nothing

  useEffect(() => {
    let here = true;
    fetch("/api/practice")
      .then((reply) => reply.json())
      .then((reply) => here && setReady(reply.ready === true), () => {});
    return () => {
      here = false;
      end();
    };
  }, []);

  useEffect(() => {
    if (state !== "talking") return;
    const timer = setTimeout(end, MOST_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [state]);

  function end() {
    run.current++;
    void call.current?.stop().catch(() => {});
    call.current = null;
    setState("idle");
  }

  async function start() {
    const id = ++run.current;
    setError(null);
    setLines([]);
    setState("connecting");
    try {
      const { startPractice } = await import("./practiceCall");
      const started = await startPractice(
        lang,
        (isCaller, text) => run.current === id && setLines((old) => [...old, { isCaller, text }]),
        () => run.current === id && end(),
      );
      if (run.current !== id) {
        await started.stop();
        return;
      }
      call.current = started;
      setState("talking");
    } catch (problem) {
      if (run.current !== id) return;
      setState("idle");
      setError(reason(problem));
    }
  }

  if (!ready) return null;
  return (
    <section className="practice">
      <div className="wrap two">
        <div>
          <h2>{words.practice}</h2>
          <p>{words.practiceNote}</p>
        </div>
        <div className="phone" data-state={state}>
          <span className="tag">DEMO</span>
          <svg className="face" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="50" />
            <path d="M50 21a17 17 0 1 0 0 34 17 17 0 0 0 0-34zM16 87a34 30 0 0 1 68 0 50 50 0 0 1-68 0z" />
          </svg>
          <b>{TOUR[lang].caller}</b>
          {lines.map((line, i) => (
            <p key={i} className="line" data-caller={line.isCaller || undefined}>
              {line.text}
            </p>
          ))}
          <button
            type="button"
            className="strong wide"
            disabled={disabled || state === "connecting"}
            onClick={() => (state === "talking" ? end() : void start())}
          >
            {state === "idle" ? words.practiceStart : state === "connecting" ? words.practiceWait : words.practiceEnd}
          </button>
          {error && (
            <p className="error" role="alert">
              {errorText(error, lang)}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

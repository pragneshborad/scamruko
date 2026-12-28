import { useEffect, useRef, useState } from "react";
import { AppError, findDetails, speakQuestion, tellStory } from "./api";
import type { Details, Facts, FieldName } from "./api";
import { ASK, QUESTIONS } from "./ask";
import type { AskName } from "./ask";
import { Icon } from "./Icon";
import { LONG_PAUSE, MAX_SECONDS, SHORT_PAUSE, allowSound, playThrough, startRecording, stopSound } from "./media";
import type { Recording } from "./media";
import type { ErrorCode, Lang, Words } from "./words";

const ORDER: AskName[] = [
  "story",
  "amount",
  "when",
  "bank",
  "name",
  "mobile",
  "email",
  "state",
  "scammer_phone",
  "scammer_upi",
  "utr",
  "dob",
];
const SHOW_ANSWER = 2600; // milliseconds, before the next question
const AFTER_VOICE = 1000;

interface Props {
  words: Words;
  lang: Lang;
  details: Details;
  disabled: boolean;
  onAsking: (on: boolean) => void;
  onStory: (said: string) => void;
  onFound: (found: Facts) => void;
  onClear: (field: FieldName) => void;
  onError: (code: ErrorCode | null) => void;
  /** Every question has been asked. */
  onDone: () => void;
}

type Phase = "asking" | "listening" | "thinking" | "answer" | "unclear";

/** Asks aloud for every box that is still empty, listens, and moves on by itself. The user checks everything at the end. */
export function AskMe(props: Props) {
  const { words, lang, details, disabled } = props;
  const ask = ASK[lang];
  const [now, setNow] = useState<{ field: AskName; phase: Phase } | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const run = useRef(0); // stopping, skipping or leaving makes older work count for nothing
  const recording = useRef<Recording | null>(null);
  const finish = useRef(() => {});
  const passed = useRef(new Set<AskName>());

  useEffect(() => quit, []);

  const isOpen = now !== null;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isOpen) box.current?.scrollIntoView({ block: "center" });
  }, [isOpen]);

  function quit() {
    run.current++;
    recording.current?.cancel();
    recording.current = null;
    stopSound();
  }

  function stop() {
    quit();
    setNow(null);
    props.onAsking(false);
  }

  function next() {
    const field = ORDER.find((name) => !latest.current.details[name] && !passed.current.has(name));
    if (field) return void question(field);
    stop();
    props.onDone();
  }

  /** The question, the answer, and once more if it was not clear. */
  async function question(field: AskName, isSecond = false) {
    quit();
    const id = run.current;
    const isOld = () => run.current !== id;
    setNow({ field, phase: isSecond ? "unclear" : "asking" });
    try {
      const sound = await speakQuestion(field, lang).catch(() => null); // the question is also on the screen
      if (isOld()) return;
      if (sound) await playThrough(sound);
      if (isOld()) return;
      let end = () => {};
      const ended = new Promise<void>((done) => (end = done));
      finish.current = end;
      const started = await startRecording(end, field === "story" ? LONG_PAUSE : SHORT_PAUSE);
      if (isOld()) return started.cancel();
      recording.current = started;
      setNow({ field, phase: "listening" });
      const limit = setTimeout(end, MAX_SECONDS * 1000);
      await ended;
      clearTimeout(limit);
      if (isOld()) return;
      recording.current = null;
      setNow({ field, phase: "thinking" });
      const said = await tellStory(await started.stop());
      if (isOld()) return;
      if (field === "story") latest.current.onStory(said);
      const found = await findDetails(said, field === "story" ? undefined : field);
      if (isOld()) return;
      if (found.skip) {
        passed.current.add(field); // "I do not know" or "leave it"
        return next();
      }
      latest.current.onFound(found);
      if (field !== "story" && !found[field]) throw new AppError("no_speech");
      setNow({ field, phase: "answer" });
      const value = field === "story" ? undefined : found[field];
      const back = value ? await speakQuestion(field, lang, value).catch(() => null) : null;
      if (isOld()) return;
      if (back) await playThrough(back);
      if (isOld()) return;
      await new Promise((done) => setTimeout(done, back ? AFTER_VOICE : SHOW_ANSWER));
      if (!isOld()) next();
    } catch (problem) {
      if (isOld()) return;
      const code = problem instanceof AppError ? problem.code : "failed";
      if (code !== "no_speech") {
        stop();
        props.onError(code);
      } else if (isSecond) {
        passed.current.add(field); // it stays empty, and the user can type it
        next();
      } else {
        void question(field, true);
      }
    }
  }

  if (!now) {
    return (
      <div className="ask">
        <button
          type="button"
          className="strong wide"
          disabled={disabled}
          onClick={() => {
            allowSound();
            props.onError(null);
            props.onAsking(true);
            passed.current.clear();
            next();
          }}
        >
          <Icon name="talk" />
          {ask.start}
        </button>
        <p className="notice">{ask.note}</p>
      </div>
    );
  }

  const { field, phase } = now;
  const left = ORDER.filter((name) => !details[name] && !passed.current.has(name)).length;
  return (
    <div className="ask" data-phase={phase} ref={box}>
      <p className="count" aria-hidden="true">
        {ORDER.length - left} / {ORDER.length}
      </p>
      <h3 aria-live="polite">{QUESTIONS[lang][field]}</h3>
      {phase === "answer" ? (
        <p className="said" role="status">
          {details[field]}
        </p>
      ) : (
        <button
          type="button"
          className="mic"
          data-state={phase === "listening" ? "recording" : "busy"}
          disabled={phase !== "listening"}
          aria-label={words.micStop}
          onClick={() => finish.current()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15Zm6.5-3.5a6.5 6.5 0 0 1-13 0h-2a8.5 8.5 0 0 0 7.5 8.44V23h2v-3.06a8.5 8.5 0 0 0 7.5-8.44Z" />
          </svg>
        </button>
      )}
      <p className="state" role="status">
        {phase === "listening" ? words.micStop : phase === "thinking" ? words.hearing : phase === "unclear" ? ask.unclear : ""}
      </p>
      <div className="actions">
        <button
          type="button"
          className="plain"
          onClick={() => {
            if (phase === "answer" && field !== "story") props.onClear(field);
            void question(field);
          }}
        >
          {ask.again}
        </button>
        <button
          type="button"
          className="plain"
          onClick={() => {
            passed.current.add(field);
            next();
          }}
        >
          {ask.skip}
        </button>
        <button type="button" className="plain" onClick={stop}>
          {ask.stop}
        </button>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { AppError, checkText, readImage, readVoice, speakResult } from "./api";
import type { CheckResult } from "./api";
import { Home } from "./Home";
import { allowSound, playSound, replay, shrinkImage, stopSound } from "./media";
import { Result } from "./Result";
import type { Voice } from "./Result";
import { ERRORS, LANGUAGES, WORDS } from "./words";
import type { ErrorCode, Lang } from "./words";

export type Source = "heard" | "read" | "typed";
export type Step = "hearing" | "reading" | "checking";

const SAVED_LANGUAGE = "ruko-language";

function firstLanguage(): Lang {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(SAVED_LANGUAGE);
  } catch {
    // private browsing: use the phone's language
  }
  const wanted = saved ?? navigator.language.slice(0, 2);
  return LANGUAGES.find((l) => l.id === wanted)?.id ?? "hi";
}

export function App() {
  const [lang, setLang] = useState(firstLanguage);
  const [text, setText] = useState("");
  const [source, setSource] = useState<Source>("typed");
  const [step, setStep] = useState<Step | null>(null);
  const [error, setError] = useState<ErrorCode | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [voice, setVoice] = useState<Voice>("preparing");
  const run = useRef(0); // a new check, or leaving the result, makes older answers count for nothing

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(SAVED_LANGUAGE, lang);
    } catch {
      // private browsing: nothing is saved
    }
  }, [lang]);

  // The phone's Back button goes from the result to the first screen, not out of the app.
  useEffect(() => {
    const goHome = () => {
      run.current++;
      stopSound();
      setResult(null);
    };
    window.addEventListener("popstate", goHome);
    return () => window.removeEventListener("popstate", goHome);
  }, []);

  async function check(from: Source, getText: () => Promise<string>) {
    const id = ++run.current;
    setError(null);
    setSource(from);
    try {
      if (from !== "typed") setStep(from === "heard" ? "hearing" : "reading");
      const words = await getText();
      setText(words);
      setStep("checking");
      const answer = await checkText(words, lang);
      if (run.current !== id) return;
      setVoice("preparing");
      setResult(answer);
      history.pushState(null, "");
      void speak(answer, id);
    } catch (problem) {
      if (run.current === id) setError(problem instanceof AppError ? problem.code : "failed");
    } finally {
      if (run.current === id) setStep(null);
    }
  }

  async function speak(answer: CheckResult, id: number) {
    try {
      const sound = await speakResult(answer, lang);
      if (run.current !== id) return;
      await playSound(sound);
      setVoice("ready");
    } catch {
      // The result is already on the screen, so a missing voice is not an error to stop for.
      if (run.current === id) setVoice("missing");
    }
  }

  if (result) {
    return (
      <Result
        words={WORDS[lang]}
        result={result}
        text={text}
        source={source}
        voice={voice}
        onListen={() => void replay()}
        onBack={(keepText) => {
          if (!keepText) setText("");
          history.back();
        }}
      />
    );
  }
  return (
    <Home
      words={WORDS[lang]}
      lang={lang}
      onLang={setLang}
      text={text}
      onText={setText}
      step={step}
      error={error && ERRORS[error][lang]}
      onError={setError}
      onTap={allowSound}
      onVoice={(getWav) => void check("heard", async () => readVoice(await getWav()))}
      onPhoto={(file) => void check("read", async () => readImage(await shrinkImage(file)))}
      onCheck={() => void check("typed", async () => text.trim())}
    />
  );
}

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AppError, checkText, readImage, readVoice, speakResult } from "./api";
import type { CheckResult, Details } from "./api";
import { Home } from "./Home";
import { Lost } from "./Lost";
import { playSound, replay, shrinkImage, stopSound } from "./media";
import { Result } from "./Result";
import type { Voice } from "./Result";
import { sampleText } from "./samples";
import { errorText, LANGUAGES, wordsIn } from "./words";
import type { ErrorCode, Lang } from "./words";

export type Source = "heard" | "read" | "typed" | "sample";
export type Step = "hearing" | "reading" | "checking";
type Screen = "home" | "result" | "lost";

const SAVED_LANGUAGE = "scamruko-language";
const NO_DETAILS: Details = {
  name: "",
  mobile: "",
  email: "",
  state: "",
  dob: "",
  bank: "",
  amount: "",
  when: "",
  utr: "",
  scammer_phone: "",
  scammer_upi: "",
  story: "",
  proof: [],
};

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
  const [screen, setScreen] = useState<Screen>("home");
  const [text, setText] = useState("");
  const [source, setSource] = useState<Source>("typed");
  const [step, setStep] = useState<Step | null>(null);
  const [error, setError] = useState<ErrorCode | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [voice, setVoice] = useState<Voice>("preparing");
  // Kept here, in the page's memory only, so pressing Back by mistake does not lose what the user filled in.
  const [details, setDetails] = useState(NO_DETAILS);
  const run = useRef(0); // a new check, or leaving the screen, makes older answers count for nothing

  // Before the page is painted, because the language also chooses the letters.
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(SAVED_LANGUAGE, lang);
    } catch {
      // private browsing: nothing is saved
    }
  }, [lang]);

  // The phone's Back button moves between our screens instead of leaving the app.
  useEffect(() => {
    history.replaceState("home", "");
    const move = (event: PopStateEvent) => {
      run.current++;
      stopSound();
      setStep(null);
      setScreen(event.state === "result" || event.state === "lost" ? event.state : "home");
    };
    window.addEventListener("popstate", move);
    return () => window.removeEventListener("popstate", move);
  }, []);

  function open(next: Screen) {
    history.pushState(next, "");
    setScreen(next);
  }

  function openLost() {
    run.current++;
    stopSound();
    setStep(null);
    setError(null);
    setVoice((old) => (old === "preparing" ? "missing" : old));
    // A screenshot holds the scammer's words and a DEMO is made up, so only the user's own words are carried over.
    if (source === "heard" || source === "typed") setDetails((old) => ({ ...old, story: old.story || text.trim() }));
    open("lost");
  }

  async function check(from: Source, getText: () => Promise<string>) {
    const id = ++run.current;
    setError(null);
    setSource(from);
    try {
      if (from === "heard") setStep("hearing");
      if (from === "read") setStep("reading");
      const words = await getText();
      if (run.current !== id) return;
      setText(words);
      setStep("checking");
      const answer = await checkText(words, lang);
      if (run.current !== id) return;
      setVoice("preparing");
      setResult(answer);
      open("result");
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

  if (screen === "lost") {
    return (
      <Lost
        words={wordsIn(lang)}
        lang={lang}
        details={details}
        onDetails={setDetails}
        onHome={() => {
          setText("");
          setResult(null);
          open("home");
        }}
      />
    );
  }
  if (screen === "result" && result) {
    return (
      <Result
        words={wordsIn(lang)}
        lang={lang}
        result={result}
        text={text}
        source={source}
        voice={voice}
        onListen={() => void replay()}
        onLost={openLost}
        onBack={(keepText) => {
          if (!keepText) setText("");
          stopSound();
          run.current++;
          setResult(null); // Back must not show an old result next to a changed message
          open("home");
        }}
      />
    );
  }
  return (
    <Home
      words={wordsIn(lang)}
      lang={lang}
      onLang={setLang}
      text={text}
      onText={(changed) => {
        setText(changed);
        setSource("typed");
      }}
      step={step}
      error={error && errorText(error, lang)}
      onError={setError}
      onVoice={(getWav) => void check("heard", async () => readVoice(await getWav()))}
      onPhoto={(file) => void check("read", async () => readImage(await shrinkImage(file)))}
      onCheck={() => void check(source === "sample" ? "sample" : "typed", async () => text.trim())}
      onSample={(id) => void check("sample", async () => sampleText(id, lang))}
      onLost={openLost}
    />
  );
}

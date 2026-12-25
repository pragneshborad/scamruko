import { useState } from "react";
import { AppError, MAX_TRANSLATE, translateText } from "./api";
import { inOtherScript } from "./script";
import { errorText } from "./words";
import type { ErrorCode, Lang, Words } from "./words";

/** Lets the user read a message that came in another language. The scam check itself always uses the original words. */
export function Translation({ words, lang, text }: { words: Words; lang: Lang; text: string }) {
  const [translated, setTranslated] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);
  if (!inOtherScript(text, lang) || text.length > MAX_TRANSLATE) return null;

  async function translate() {
    setBusy(true);
    setError(null);
    try {
      setTranslated(await translateText(text, lang));
    } catch (problem) {
      setError(problem instanceof AppError ? problem.code : "failed");
    } finally {
      setBusy(false);
    }
  }

  if (translated) {
    return (
      <div className="translation" role="status">
        <p className="message">{translated}</p>
        <small>{words.translated}</small>
      </div>
    );
  }
  return (
    <div className="translation">
      <button className="plain" onClick={() => void translate()} disabled={busy}>
        {busy ? words.translating : words.translate}
      </button>
      {error && (
        <p className="error" role="alert">
          {errorText(error, lang)}
        </p>
      )}
    </div>
  );
}

import { useEffect, useRef } from "react";
import type { CheckResult } from "./api";
import type { Source } from "./App";
import { Call1930 } from "./Call1930";
import { Sign } from "./Icon";
import { marked } from "./marked";
import { Translation } from "./Translation";
import type { Lang, Words } from "./words";

export type Voice = "preparing" | "ready" | "missing";

interface Props {
  words: Words;
  lang: Lang;
  result: CheckResult;
  text: string;
  source: Source;
  voice: Voice;
  onListen: () => void;
  onBack: (keepText: boolean) => void;
  onLost: () => void;
}

/** Quotes and the message are shown as plain text, so nothing inside them can act as a link or as code. */
export function Result({ words, lang, result, text, source, voice, onListen, onBack, onLost }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus();
  }, []);

  return (
    <main className="result" data-verdict={result.verdict}>
      <div className="verdict">
        {result.verdict === "scam" && <Sign />}
        <h1 ref={title} tabIndex={-1}>
          {result.title}
        </h1>
        {voice !== "missing" && (
          <button className="listen" onClick={onListen} disabled={voice === "preparing"}>
            {voice === "preparing" ? words.preparing : words.listen}
          </button>
        )}
      </div>

      <section>
        <h2>{words.todo}</h2>
        {result.advice.map((line) => (
          <p className="advice" key={line}>
            {line}
          </p>
        ))}
        {result.question && <p className="advice">{result.question}</p>}
        {result.source && (
          <p className="source">
            {words.official}{" "}
            <a href={result.source.url} target="_blank" rel="noreferrer">
              {result.source.name}
            </a>
          </p>
        )}
      </section>

      {result.reasons.length > 0 && (
        <section>
          <h2>{words.why}</h2>
          <ul>
            {result.reasons.map((r) => (
              <li key={r.sign}>
                {r.reason}
                <q>{r.quote}</q>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>{words[source]}</h2>
        <p className="message">{marked(text, result.reasons.map((r) => r.quote))}</p>
        <Translation words={words} lang={lang} text={text} />
        <button className="link" onClick={() => onBack(true)}>
          {words.edit}
        </button>
      </section>

      <Call1930 words={words} />
      <button className="plain wide" onClick={onLost}>
        {words.prepare}
      </button>
      <button className="strong wide" onClick={() => onBack(false)}>
        {words.again}
      </button>
      <footer>
        <p>{words.about}</p>
      </footer>
    </main>
  );
}

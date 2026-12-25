import { useState } from "react";
import type { Step } from "./App";
import { Call1930 } from "./Call1930";
import { Lesson } from "./Lesson";
import { allowSound } from "./media";
import { Mic } from "./Mic";
import { PhotoButton } from "./PhotoButton";
import { Practice } from "./Practice";
import { SAMPLES } from "./samples";
import type { DemoId } from "./samples";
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
  onVoice: (getWav: () => Promise<Blob>) => void;
  onPhoto: (file: File) => void;
  onCheck: () => void;
  onSample: (id: DemoId) => void;
  onLost: () => void;
}

export function Home(props: Props) {
  const { words, lang, text, step, error } = props;
  const [isRecording, setRecording] = useState(false);
  const isBusy = step !== null || isRecording;

  return (
    <main className="home">
      <header>
        <span className="name">ScamRuko</span>
        {/* The phone's own list: large, easy to tap, and every language is written in its own script. */}
        <label className="language">
          <span aria-hidden="true">अ/A</span>
          <select
            aria-label="Language"
            value={lang}
            disabled={isBusy}
            onChange={(event) => props.onLang(event.target.value as Lang)}
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id} lang={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
      </header>

      <h1>{words.headline}</h1>

      <Mic
        words={words}
        label={words.micStart}
        busy={step && words[step]}
        onRecording={setRecording}
        onVoice={props.onVoice}
        onError={props.onError}
      />

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          allowSound();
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
          disabled={isBusy}
          onChange={(event) => props.onText(event.target.value)}
        />
        <div className="actions">
          <PhotoButton label={words.photo} disabled={isBusy} onPhoto={props.onPhoto} />
          <button className="strong" disabled={isBusy || !text.trim()}>
            {words.check}
          </button>
        </div>
      </form>

      <section className="samples">
        <h2>{words.trySample}</h2>
        <div className="actions">
          {SAMPLES.map((id) => (
            <button
              key={id}
              type="button"
              className="plain"
              disabled={isBusy}
              onClick={() => {
                allowSound();
                props.onSample(id);
              }}
            >
              {words.samples[id]}
            </button>
          ))}
        </div>
      </section>

      <Call1930 words={words} />
      <button className="plain wide" disabled={isBusy} onClick={props.onLost}>
        {words.prepare}
      </button>
      <Practice words={words} lang={lang} disabled={isBusy} />
      <Lesson words={words} lang={lang} />
      <footer>
        <p>{words.privacy}</p>
        <p>{words.about}</p>
      </footer>
    </main>
  );
}

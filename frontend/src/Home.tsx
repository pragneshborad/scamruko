import { useEffect, useRef, useState } from "react";
import type { Step } from "./App";
import { Icon, Sign } from "./Icon";
import { Lesson } from "./Lesson";
import { allowSound } from "./media";
import { Mic } from "./Mic";
import { PhotoButton } from "./PhotoButton";
import { Practice } from "./Practice";
import { RoadView } from "./RoadView";
import { SAMPLES } from "./samples";
import type { DemoId } from "./samples";
import { TOUR } from "./tour";
import { LANGUAGES } from "./words";
import type { ErrorCode, Lang, Words } from "./words";

const SAMPLE_ICONS = { call: "bank", job: "job", real: "bill", other: "talk" } as const;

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
  const tour = TOUR[lang];
  const [isRecording, setRecording] = useState(false);
  const [board, setBoard] = useState(-1);
  const [isAway, setAway] = useState(false); // the checker has been scrolled out of sight
  const checker = useRef<HTMLElement>(null);
  const isBusy = step !== null || isRecording;

  useEffect(() => {
    const watch = new IntersectionObserver(([x]) => setAway(!x?.isIntersecting));
    if (checker.current) watch.observe(checker.current);
    return () => watch.disconnect();
  }, []);

  // A link to #check would count as a new page in the browser's history, and Back would then stop a running check.
  const toChecker = () => checker.current?.scrollIntoView();

  return (
    <main className="home">
      <RoadView words={words} lang={lang} onBoard={setBoard} />

      <header className="top">
        <span className="name">
          <Sign />
          ScamRuko
        </span>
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
        <a className="help" href="tel:1930">
          <Icon name="call" />
          {words.call}
        </a>
      </header>

      <section className="hero" ref={checker} data-road>
        <div className="wrap">
          <h1>{words.headline}</h1>
          <div className="checker">
            <div className="speak">
              <Mic
                words={words}
                label={words.micStart}
                busy={step && words[step]}
                onRecording={setRecording}
                onVoice={props.onVoice}
                onError={props.onError}
              />
            </div>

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
                rows={2}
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
          </div>
        </div>
      </section>

      <section id="trap" data-road>
        <div className="stage">
          {tour.story.map(([title, says, tip], i) => (
            <article key={i} className="board" data-on={board === i || undefined} data-end={i === 3 || undefined}>
              <h2>{title}</h2>
              <p>{says}</p>
              <strong>{tip}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="how">
        <div className="wrap">
          <h2>{tour.howTitle}</h2>
          <ol>
            {tour.how.map(([title, says], i) => (
              <li key={i}>
                <span className="number" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{title}</h3>
                <p>{says}</p>
              </li>
            ))}
          </ol>
          <div className="languages">
            <h3>{tour.languages}</h3>
            <p translate="no">
              {LANGUAGES.map((l) => (
                <span key={l.id} lang={l.id}>
                  {l.name}
                </span>
              ))}
            </p>
          </div>
        </div>
      </section>

      <section className="samples">
        <div className="wrap">
          <h2>{words.trySample}</h2>
          <div className="tiles">
            {SAMPLES.map((id) => (
              <button
                key={id}
                type="button"
                data-sample={id}
                disabled={isBusy}
                onClick={() => {
                  allowSound();
                  toChecker(); // the progress and any error are shown there
                  props.onSample(id);
                }}
              >
                <Icon name={SAMPLE_ICONS[id]} />
                {words.samples[id]}
              </button>
            ))}
          </div>
        </div>
      </section>

      <Practice words={words} lang={lang} disabled={isBusy} />
      <Lesson words={words} lang={lang} />

      <section id="lost" data-road>
        <div className="wrap">
          <div className="sign">
            <h2>{words.lost}</h2>
            {/* The number is fixed here. It never comes from the model or from a message. */}
            <a className="big" href="tel:1930" aria-label={words.call}>
              <Icon name="call" />
              1930
            </a>
            <strong>{words.call}</strong>
            <p>{words.lostNote}</p>
            <button className="strong wide" disabled={isBusy} onClick={props.onLost}>
              {words.prepare}
            </button>
          </div>
        </div>
      </section>

      <section className="trust">
        <div className="wrap">
          <h2>{tour.trustTitle}</h2>
          {/* From docs/DETECTION.md, "Testing". Change them together. */}
          <div className="proof">
            <p>
              <b>
                53<small>/53</small>
              </b>
              {tour.caught}
            </p>
            <p>
              <b>
                0<small>/42</small>
              </b>
              {tour.wrong}
            </p>
            <p>{tour.test}</p>
          </div>
          <div className="facts">
            {[tour.decides, tour.official].map(([title, says]) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>{says}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <p>{words.privacy}</p>
          <p>{words.about}</p>
        </div>
      </footer>

      <nav className="thumb" data-on={isAway || undefined}>
        <button className="strong" onClick={toChecker}>
          <Icon name="mic" />
          {words.check}
        </button>
        <a className="help" href="tel:1930" aria-label={words.call}>
          <Icon name="call" />
          1930
        </a>
      </nav>
    </main>
  );
}

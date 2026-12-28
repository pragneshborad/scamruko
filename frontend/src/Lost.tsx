import { useEffect, useRef, useState } from "react";
import { AppError, findDetails, findFacts, readPayment, tellStory, writeLetters } from "./api";
import type { Details, Facts, FieldName, Letters, Proof } from "./api";
import { ASK } from "./ask";
import { AskMe } from "./AskMe";
import { Call1930 } from "./Call1930";
import { shrinkImage } from "./media";
import { Mic } from "./Mic";
import { makePdf, saveFile } from "./pdf";
import type { PdfPart } from "./pdf";
import { PhotoButton } from "./PhotoButton";
import { errorText } from "./words";
import type { ErrorCode, Lang, Words } from "./words";

const PAYMENT_FIELDS: FieldName[] = ["amount", "when", "utr", "bank", "scammer_upi", "scammer_phone"];
const PERSON_FIELDS: FieldName[] = ["name", "mobile", "email", "state", "dob"];
const PROOFS: Proof[] = ["payment", "messages", "calls", "statement"];
const KEYBOARD: Partial<Record<FieldName, "decimal" | "tel" | "email">> = {
  amount: "decimal",
  mobile: "tel",
  scammer_phone: "tel",
  email: "email",
};
const FILL: Partial<Record<FieldName, string>> = { name: "name", mobile: "tel-national", email: "email", dob: "bday" };

interface Props {
  words: Words;
  lang: Lang;
  details: Details;
  onDetails: (change: (old: Details) => Details) => void;
  onHome: () => void;
}

/** After a loss: call 1930 first, then collect the details, let the user check them, and fill the letters. */
export function Lost({ words, lang, details, onDetails, onHome }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [isRecording, setRecording] = useState(false);
  const [isAsking, setAsking] = useState(false);
  const form = useRef<HTMLHeadingElement>(null);
  const [error, setError] = useState<ErrorCode | null>(null);
  const [toCheck, setToCheck] = useState<Set<FieldName>>(new Set()); // filled by us, not yet touched by the user
  const [confirmed, setConfirmed] = useState(false);
  const [letters, setLetters] = useState<Letters | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const filled = [...PAYMENT_FIELDS, ...PERSON_FIELDS].filter((name) => toCheck.has(name) && details[name]);
  const isBusy = busy !== null || isRecording || isAsking;
  const latest = useRef({ details, toCheck }); // answers arrive later, so they must see the newest values
  latest.current = { details, toCheck };

  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus();
  }, [letters]);

  // The story already told on the first screen may hold the amount or the UPI ID.
  useEffect(() => {
    if (details.story) findFacts(details.story).then(suggest, () => {});
  }, []);

  function change(field: FieldName | "story", value: string) {
    onDetails((old) => ({ ...old, [field]: value }));
    if (field !== "story") setToCheck((old) => new Set([...old].filter((f) => f !== field)));
    setConfirmed(false);
  }

  /** Never replaces what the user wrote. A payment screenshot may replace what we took from the story. */
  function suggest(found: Facts, fromScreenshot = false) {
    const now = latest.current;
    const names = (Object.keys(found) as FieldName[]).filter(
      (name) => !now.details[name] || (fromScreenshot && now.toCheck.has(name)),
    );
    if (!names.length) return;
    setConfirmed(false);
    onDetails((old) => ({ ...old, ...Object.fromEntries(names.map((name) => [name, found[name]])) }));
    setToCheck((old) => new Set([...old, ...names]));
  }

  function addStory(said: string) {
    onDetails((old) => ({ ...old, story: [old.story, said].filter(Boolean).join("\n").slice(0, 4000) }));
    setConfirmed(false);
  }

  async function run(message: string, work: () => Promise<void>) {
    setError(null);
    setBusy(message);
    try {
      await work();
    } catch (problem) {
      setError(problem instanceof AppError ? problem.code : "failed");
    } finally {
      setBusy(null);
    }
  }

  const field = (name: FieldName) => (
    <div className="field" key={name}>
      <label htmlFor={name}>{words.fields[name]}</label>
      <input
        id={name}
        value={details[name]}
        maxLength={120}
        inputMode={KEYBOARD[name]}
        autoComplete={FILL[name] ?? "off"}
        aria-describedby={`${name}-note`}
        data-check={toCheck.has(name) || undefined}
        onChange={(event) => change(name, event.target.value)}
      />
      <small id={`${name}-note`}>
        {toCheck.has(name) && details[name] ? words.pleaseCheck : words.hints[name]}
      </small>
    </div>
  );

  if (letters) {
    return (
      <Documents
        words={words}
        details={details}
        letters={letters}
        title={title}
        onChange={() => setLetters(null)}
        onHome={onHome}
      />
    );
  }

  return (
    <main className="lost">
      <h1 ref={title} tabIndex={-1}>
        {words.lostTitle}
      </h1>
      <Call1930 words={words} />
      <p className="lost-note">{words.lostNote}</p>

      <section>
        <h2>{words.stepPhoto}</h2>
        <PhotoButton
          label={words.paymentPhoto}
          dropLabel={ASK[lang].drop}
          disabled={isBusy}
          onPhoto={(file) =>
            void run(words.reading, async () => {
              suggest(await readPayment(await shrinkImage(file)), true);
              onDetails((old) => ({ ...old, proof: [...new Set<Proof>([...old.proof, "payment"])] }));
            })
          }
        />
      </section>

      <section className="tell" data-asking={isAsking || undefined}>
        <h2>{words.stepStory}</h2>
        <p>{words.sayAlso}</p>
        <Mic
          words={words}
          label={words.micStart}
          busy={busy}
          onRecording={setRecording}
          onError={setError}
          onVoice={(getWav) =>
            void run(words.hearing, async () => {
              const said = await tellStory(await getWav());
              addStory(said);
              suggest(await findDetails(said));
            })
          }
        />
        <AskMe
          words={words}
          lang={lang}
          details={details}
          disabled={busy !== null || isRecording}
          onAsking={setAsking}
          onStory={addStory}
          onFound={suggest}
          onClear={(name) => change(name, "")}
          onError={setError}
          onDone={() => {
            form.current?.scrollIntoView({ block: "start" });
            form.current?.focus({ preventScroll: true });
          }}
        />
        {error && (
          <p className="error" role="alert">
            {errorText(error, lang)}
          </p>
        )}
        {/* Said aloud by screen readers, because the boxes are further down. */}
        <p className="filled" role="status">
          {filled.length > 0 && (
            <>
              <b>{filled.map((name) => words.fields[name]).join(" · ")}</b>
              {words.pleaseCheck}
            </>
          )}
        </p>
        <label htmlFor="story">{words.fields.story}</label>
        <textarea
          id="story"
          rows={5}
          maxLength={4000}
          value={details.story}
          disabled={isBusy}
          onChange={(event) => change("story", event.target.value)}
        />
      </section>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void run(words.writing, async () => setLetters(await writeLetters(details, lang)));
        }}
      >
        <h2 ref={form} tabIndex={-1}>
          {words.stepCheck}
        </h2>
        {PAYMENT_FIELDS.map(field)}
        {PERSON_FIELDS.map(field)}
        <fieldset>
          <legend>{words.proof}</legend>
          {PROOFS.map((proof) => (
            <label className="tick" key={proof}>
              <input
                type="checkbox"
                checked={details.proof.includes(proof)}
                onChange={(event) => {
                  const on = event.target.checked;
                  onDetails((old) => ({ ...old, proof: PROOFS.filter((p) => (p === proof ? on : old.proof.includes(p))) }));
                }}
              />
              {words.proofs[proof]}
            </label>
          ))}
        </fieldset>
        <label className="tick confirm">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
          {words.confirm}
        </label>
        <button className="strong wide" disabled={isBusy || !confirmed}>
          {words.write}
        </button>
      </form>
      <footer>
        <p>{words.privacy}</p>
        <p>{words.lostPrivacy}</p>
      </footer>
    </main>
  );
}

const PORTAL_ORDER: (FieldName | "story")[] = [
  "amount",
  "when",
  "utr",
  "bank",
  "scammer_upi",
  "scammer_phone",
  "story",
  "name",
  "mobile",
  "email",
  "dob",
  "state",
];

const FILE_NAME = { portal: "online-form", police: "police-letter", bank: "bank-letter" };

interface DocumentsProps {
  words: Words;
  details: Details;
  letters: Letters;
  title: React.RefObject<HTMLHeadingElement | null>;
  onChange: () => void;
  onHome: () => void;
}

function Documents({ words, details, letters, title, onChange, onHome }: DocumentsProps) {
  const [tab, setTab] = useState<"portal" | "police" | "bank">("portal");
  const [copied, setCopied] = useState("");
  const [isSaving, setSaving] = useState(false);

  async function copy(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
    } catch {
      setCopied("");
    }
  }

  /** The open tab as a file. The words are exactly the ones on the screen. */
  async function download() {
    const parts: PdfPart[] =
      tab === "portal"
        ? [
            { text: `${words.tabs.portal}: cybercrime.gov.in`, as: "title" },
            ...PORTAL_ORDER.flatMap((name): PdfPart[] => [
              { text: words.fields[name], as: "label", gap: 9 },
              { text: details[name] || words.empty },
            ]),
          ]
        : [{ text: letters[tab] }];
    setSaving(true);
    try {
      saveFile(await makePdf(parts), `ScamRuko-${FILE_NAME[tab]}.pdf`);
    } catch {
      window.print(); // the phone's own print page can save a PDF too
    } finally {
      setSaving(false);
    }
  }

  const pdfButton = (
    <button className="strong" disabled={isSaving} onClick={() => void download()}>
      {words.downloadPdf}
    </button>
  );

  return (
    <main className="documents">
      <h1 ref={title} tabIndex={-1}>
        {words.readyTitle}
      </h1>
      <Call1930 words={words} />
      <div className="tabs" role="group" aria-label={words.readyTitle}>
        {(["portal", "police", "bank"] as const).map((id) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {words.tabs[id]}
          </button>
        ))}
      </div>

      {tab === "portal" ? (
        <section>
          <p>{words.portalNote}</p>
          <a className="site" href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">
            cybercrime.gov.in
          </a>
          <dl>
            {PORTAL_ORDER.map((name) => (
              <div key={name}>
                <dt>{words.fields[name]}</dt>
                <dd data-empty={!details[name] || undefined}>{details[name] || words.empty}</dd>
                {details[name] && (
                  <button
                    className="plain"
                    aria-label={`${words.copy}: ${words.fields[name]}`}
                    onClick={() => void copy(name, details[name])}
                  >
                    {copied === name ? words.copied : words.copy}
                  </button>
                )}
              </div>
            ))}
          </dl>
          <div className="actions">{pdfButton}</div>
        </section>
      ) : (
        <section>
          <p className="paper">{letters[tab]}</p>
          <div className="actions">
            <button className="plain" onClick={() => void copy(tab, letters[tab])}>
              {copied === tab ? words.copied : words.copyAll}
            </button>
            <button className="plain" onClick={() => window.print()}>
              {words.print}
            </button>
            {pdfButton}
          </div>
        </section>
      )}

      <button className="plain wide" onClick={onChange}>
        {words.changeDetails}
      </button>
      <button className="link" onClick={onHome}>
        {words.home}
      </button>
      <footer>
        <p>{words.lostPrivacy}</p>
      </footer>
    </main>
  );
}

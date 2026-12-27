import type { Lang, Words } from "./words";

/** A short safety video to send to the family. Made in Hindi, and dubbed with Sarvam's Dubbing API (scripts/dub.py). */
export function Lesson({ words, lang }: { words: Words; lang: Lang }) {
  const video = `/lesson/${lang}.mp4`;
  return (
    <section className="lesson">
      <div className="wrap two">
        <div>
          <h2>{words.lesson}</h2>
          <a className="strong" href={video} download={`ScamRuko-${lang}.mp4`}>
            {words.lessonSave}
          </a>
        </div>
        {/* The key makes the player start again when the language changes. */}
        <video key={lang} src={video} poster="/lesson/poster.png" controls playsInline preload="none" />
      </div>
    </section>
  );
}

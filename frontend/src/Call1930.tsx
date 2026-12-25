import type { Words } from "./words";

/** The number is fixed here. It never comes from the model or from a message. */
export function Call1930({ words }: { words: Words }) {
  return (
    <a className="call" href="tel:1930">
      <span>{words.lost}</span>
      <strong>{words.call}</strong>
      <small>{words.callNote}</small>
    </a>
  );
}

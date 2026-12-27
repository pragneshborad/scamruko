import type { ReactNode } from "react";

/** The message with every quoted part marked. Quotes can overlap, so each letter is marked first. */
export function marked(text: string, quotes: string[]): ReactNode[] {
  const on = new Array<boolean>(text.length).fill(false);
  for (const quote of quotes) {
    const at = quote ? text.indexOf(quote) : -1; // a quote with other spaces than the message is simply not marked
    if (at >= 0) on.fill(true, at, at + quote.length);
  }
  const parts: ReactNode[] = [];
  for (let start = 0, i = 1; i <= text.length; i++) {
    if (i < text.length && on[i] === on[start]) continue;
    const part = text.slice(start, i);
    parts.push(on[start] ? <mark key={start}>{part}</mark> : part);
    start = i;
  }
  return parts;
}

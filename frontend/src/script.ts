import type { Lang } from "./words";

type Script = "Latin" | "Devanagari" | "Gujarati" | "Bengali" | "Tamil" | "Telugu" | "Kannada" | "Malayalam" | "Gurmukhi" | "Oriya";

const LETTERS: Record<Script, RegExp> = {
  Latin: /\p{Script=Latin}/gu,
  Devanagari: /\p{Script=Devanagari}/gu,
  Gujarati: /\p{Script=Gujarati}/gu,
  Bengali: /\p{Script=Bengali}/gu,
  Tamil: /\p{Script=Tamil}/gu,
  Telugu: /\p{Script=Telugu}/gu,
  Kannada: /\p{Script=Kannada}/gu,
  Malayalam: /\p{Script=Malayalam}/gu,
  Gurmukhi: /\p{Script=Gurmukhi}/gu,
  Oriya: /\p{Script=Oriya}/gu,
};

const WRITTEN_IN: Record<Lang, Script> = {
  hi: "Devanagari",
  mr: "Devanagari",
  gu: "Gujarati",
  en: "Latin",
  bn: "Bengali",
  ta: "Tamil",
  te: "Telugu",
  kn: "Kannada",
  ml: "Malayalam",
  pa: "Gurmukhi",
  or: "Oriya",
};

/** Is most of the message in other letters than the user's language? Words such as OTP or KYC do not count for much. */
export function inOtherScript(text: string, lang: Lang): boolean {
  const own = text.match(LETTERS[WRITTEN_IN[lang]])?.length ?? 0;
  const all = Object.values(LETTERS).reduce((sum, letters) => sum + (text.match(letters)?.length ?? 0), 0);
  return all > 0 && own < all / 2;
}

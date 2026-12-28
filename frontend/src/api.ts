import type { ErrorCode, Lang } from "./words";
import { isErrorCode } from "./words";

export type Verdict = "scam" | "unsure" | "no_signs";

export interface CheckResult {
  verdict: Verdict;
  title: string;
  reasons: { sign: string; reason: string; quote: string }[];
  advice: string[];
  scam: string | null;
  source: { name: string; url: string } | null;
  question: string | null;
}

/** Holds a short code. words.ts has the sentence for it in each language. */
export class AppError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}

async function post(path: string, body: Blob | object): Promise<Response> {
  const isFile = body instanceof Blob;
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "content-type": isFile ? body.type : "application/json" },
      body: isFile ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new AppError("offline");
  }
  if (!response.ok) {
    const reply: unknown = await response.json().catch(() => null);
    const code = reply && typeof reply === "object" && "detail" in reply ? reply.detail : null;
    throw new AppError(isErrorCode(code) ? code : "failed");
  }
  return response;
}

export async function readVoice(wav: Blob): Promise<string> {
  return (await (await post("/api/voice", wav)).json()).text;
}

/** What happened, spoken for the complaint. Slips such as "5,000, no, 18,000" come back corrected. */
export async function tellStory(wav: Blob): Promise<string> {
  return (await (await post("/api/story", wav)).json()).text;
}

export const MAX_TRANSLATE = 2000; // the same as MAX_TRANSLATE_CHARS on the server

export async function translateText(text: string, language: Lang): Promise<string> {
  return (await (await post("/api/translate", { text, language })).json()).text;
}

export async function readImage(image: Blob): Promise<string> {
  return (await (await post("/api/image", image)).json()).text;
}

export type FieldName =
  | "name"
  | "mobile"
  | "email"
  | "state"
  | "dob"
  | "bank"
  | "amount"
  | "when"
  | "utr"
  | "scammer_phone"
  | "scammer_upi";
export type Proof = "payment" | "messages" | "calls" | "statement";
export type Facts = Partial<Record<FieldName, string>>;
export type Details = Record<FieldName, string> & { story: string; proof: Proof[] };

export interface Letters {
  police: string;
  bank: string;
}

export async function readPayment(image: Blob): Promise<Facts> {
  return (await post("/api/payment", image)).json();
}

export async function findFacts(text: string): Promise<Facts> {
  return (await post("/api/facts", { text })).json();
}

/** Name, mobile, email, bank and payment details from what was said for the form. */
export async function findDetails(text: string, asked?: FieldName): Promise<Facts & { skip?: string }> {
  return (await post("/api/details", { text, asked })).json();
}

/** One of our own questions, spoken. With a value, that answer is read back instead. */
export async function speakQuestion(field: FieldName | "story", language: Lang, value?: string): Promise<Blob> {
  return (await post("/api/ask", { field, language, value })).blob();
}

/** Called only after the user ticks "I have checked every detail". */
export async function writeLetters(details: Details, language: Lang): Promise<Letters> {
  return (await post("/api/letters", { details, confirmed: true, language })).json();
}

export async function checkText(text: string, language: Lang): Promise<CheckResult> {
  return (await post("/api/check", { text, language })).json();
}

/** The server builds the sentences itself. We only say which result to speak. */
export async function speakResult(result: CheckResult, language: Lang): Promise<Blob> {
  const response = await post("/api/speak", {
    verdict: result.verdict,
    signs: result.reasons.map((r) => r.sign),
    scam: result.scam,
    question: result.question !== null,
    language,
  });
  return response.blob();
}

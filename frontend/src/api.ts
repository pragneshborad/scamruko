import type { ErrorCode, Lang } from "./words";
import { isErrorCode } from "./words";

export type Verdict = "scam" | "unsure" | "no_signs";

export interface CheckResult {
  verdict: Verdict;
  title: string;
  reasons: { sign: string; reason: string; quote: string }[];
  advice: string[];
  scam: string | null;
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

export async function readImage(image: Blob): Promise<string> {
  return (await (await post("/api/image", image)).json()).text;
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

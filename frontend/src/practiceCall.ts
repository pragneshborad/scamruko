import { BrowserAudioInterface, ConversationAgent, InteractionType } from "@sarvam/voice-agents-sdk/browser";
import type { Lang } from "./words";

/** Loaded only when someone starts a practice call, because Sarvam's web kit is not needed for anything else. */

// The names our voice agent uses for its languages.
const NAMES: Record<Lang, string> = {
  en: "English",
  hi: "Hindi",
  gu: "Gujarati",
  mr: "Marathi",
  bn: "Bengali",
  ta: "Tamil",
  te: "Telugu",
  kn: "Kannada",
  ml: "Malayalam",
  pa: "Punjabi",
  or: "Odia",
};

export interface PracticeCall {
  stop: () => Promise<void>;
}

export async function startPractice(
  lang: Lang,
  onLine: (isCaller: boolean, text: string) => void,
  onEnd: () => void,
): Promise<PracticeCall> {
  // Ask for the microphone before the call exists, so a refusal costs nothing and gets its own error message.
  const permission = await navigator.mediaDevices.getUserMedia({ audio: true });
  permission.getTracks().forEach((track) => track.stop());

  let started = false; // the kit also reports an "end" when a call never began
  const sound = new BrowserAudioInterface(16_000);
  // The kit builds its microphone script inside the page. Ours comes from our own server (public/practice-mic.js).
  Object.assign(sound, { loadWorklet: (context: AudioContext) => context.audioWorklet.addModule("/practice-mic.js") });
  const agent = new ConversationAgent({
    apiKey: "", // our server adds the key, and also decides which agent is called
    baseUrl: "/api/practice/",
    config: {
      org_id: "-",
      workspace_id: "-",
      app_id: "-",
      user_identifier: "visitor", // the same for everyone, so nobody can be recognised
      user_identifier_type: "custom",
      interaction_type: InteractionType.CALL,
      input_sample_rate: 16_000,
      output_sample_rate: 16_000,
      initial_language_name: NAMES[lang] as never,
    },
    audioInterface: sound,
    transcriptCallback: async (line) => onLine(String(line.role) === "bot", line.content),
    endCallback: async () => {
      if (started) onEnd();
    },
  });
  try {
    await agent.start();
    if (!(await agent.waitForConnect(12))) throw new Error("not connected");
    started = true;
  } catch (problem) {
    await agent.stop().catch(() => {});
    throw problem;
  }
  return { stop: () => agent.stop() };
}

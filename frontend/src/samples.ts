import { isMore, MORE } from "./words";
import type { Lang, MainLang } from "./words";

export type SampleId = "call" | "job" | "real";

export type DemoId = SampleId | "other";

export const SAMPLES: DemoId[] = ["call", "job", "real", "other"];

/** Made-up messages for trying the app. They go through the same check as any other message. */
export function sampleText(id: DemoId, lang: Lang): string {
  // "other" is the job message in a language the user probably cannot read, to try the translation.
  if (id === "other") return sampleText("job", lang === "ta" ? "hi" : "ta");
  return isMore(lang) ? MORE[lang].samples[id] : SAMPLE_TEXT[id][lang];
}

const SAMPLE_TEXT: Record<SampleId, Record<MainLang, string>> = {
  call: {
    en: "A man called and said he is from my bank. He said my KYC has expired and I must send ₹18,000 now, or my account will be closed.",
    hi: "एक आदमी का कॉल आया, बोला बैंक से हूँ। कहा कि आपकी KYC खत्म हो गई है, अभी ₹18,000 भेजिए, नहीं तो खाता बंद हो जाएगा।",
    gu: "એક માણસનો ફોન આવ્યો, કહ્યું કે બેંકમાંથી બોલું છું. તમારી KYC પૂરી થઈ ગઈ છે, હમણાં જ ₹18,000 મોકલો, નહીં તો ખાતું બંધ થઈ જશે.",
  },
  job: {
    en: "Congratulations! You are selected for a work from home job, ₹30,000 a month. Pay a registration fee of ₹999 today to confirm your seat.",
    hi: "बधाई हो! आप घर बैठे काम के लिए चुने गए हैं, महीने के ₹30,000। अपनी सीट पक्की करने के लिए आज ही ₹999 रजिस्ट्रेशन फ़ीस भेजिए।",
    gu: "અભિનંદન! ઘરે બેઠાં કામ માટે તમારી પસંદગી થઈ છે, મહિને ₹30,000. તમારી જગ્યા પાકી કરવા આજે જ ₹999 રજિસ્ટ્રેશન ફી મોકલો.",
  },
  real: {
    en: "Your electricity bill of ₹1,240 is due on 5 January. You can pay in our official app or at any bill counter.",
    hi: "आपका बिजली का बिल ₹1,240 है। आखिरी तारीख 5 जनवरी है। आप हमारे असली ऐप में या किसी भी बिल काउंटर पर भर सकते हैं।",
    gu: "તમારું વીજળીનું બિલ ₹1,240 છે. છેલ્લી તારીખ 5 જાન્યુઆરી છે. તમે અમારી સાચી ઍપમાં કે કોઈ પણ બિલ કાઉન્ટર પર ભરી શકો છો.",
  },
};

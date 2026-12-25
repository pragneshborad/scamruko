export type Lang = "hi" | "gu" | "en";

export const LANGUAGES: { id: Lang; name: string }[] = [
  { id: "hi", name: "हिन्दी" },
  { id: "gu", name: "ગુજરાતી" },
  { id: "en", name: "English" },
];

const en = {
  headline: "Check before you pay",
  micStart: "Tap and tell us what happened",
  micStop: "Listening. Tap when you finish",
  notice: "It is sent to Sarvam AI to be read. Never say an OTP or PIN.",
  secondsLeft: "seconds left",
  orType: "Or paste the message here",
  placeholder: "The SMS, WhatsApp message or your story",
  check: "Check this",
  photo: "Add a screenshot",
  hearing: "Understanding your voice…",
  reading: "Reading the screenshot…",
  checking: "Looking for scam signs…",
  heard: "What you told us",
  read: "What the screenshot says",
  typed: "Your message",
  edit: "Something wrong? Change it",
  why: "Why we say this",
  todo: "What to do now",
  listen: "Listen again",
  preparing: "Getting the voice ready…",
  again: "Check something else",
  lost: "Money already gone?",
  call: "Call 1930 now",
  callNote: "The national cyber fraud helpline",
  privacy:
    "Your voice, text and screenshots go to Sarvam AI to be read. Sarvam may keep screenshots for up to 45 days. We do not keep them. Never tell us an OTP, PIN or password.",
  about: "Ruko is free. It is not a government or bank app, and it never asks for an OTP, PIN or payment. It can make mistakes.",
};

export type Words = typeof en;

const hi: Words = {
  headline: "पैसे देने से पहले जाँच लीजिए",
  micStart: "दबाइए और बताइए क्या हुआ",
  micStop: "सुन रहे हैं। बात पूरी होने पर दबाइए",
  notice: "यह समझने के लिए Sarvam AI को भेजा जाता है। OTP या PIN कभी मत बोलिए।",
  secondsLeft: "सेकंड बाकी",
  orType: "या संदेश यहाँ डालिए",
  placeholder: "SMS, WhatsApp संदेश या आपकी बात",
  check: "जाँच कीजिए",
  photo: "स्क्रीनशॉट डालिए",
  hearing: "आपकी बात समझ रहे हैं…",
  reading: "स्क्रीनशॉट पढ़ रहे हैं…",
  checking: "ठगी के संकेत देख रहे हैं…",
  heard: "आपने यह बताया",
  read: "स्क्रीनशॉट में यह लिखा है",
  typed: "आपका संदेश",
  edit: "कुछ गलत है? बदलिए",
  why: "हम ऐसा क्यों कह रहे हैं",
  todo: "अब क्या करें",
  listen: "फिर से सुनिए",
  preparing: "आवाज़ तैयार हो रही है…",
  again: "कुछ और जाँचिए",
  lost: "पैसे चले गए?",
  call: "अभी 1930 पर कॉल कीजिए",
  callNote: "राष्ट्रीय साइबर ठगी हेल्पलाइन",
  privacy:
    "आपकी आवाज़, संदेश और स्क्रीनशॉट पढ़ने के लिए Sarvam AI को भेजे जाते हैं। Sarvam स्क्रीनशॉट 45 दिन तक रख सकता है। हम इन्हें नहीं रखते। हमें OTP, PIN या पासवर्ड कभी मत बताइए।",
  about:
    "Ruko मुफ़्त है। यह सरकार या बैंक का ऐप नहीं है, और कभी OTP, PIN या पैसे नहीं माँगता। इससे गलती हो सकती है।",
};

const gu: Words = {
  headline: "પૈસા આપતાં પહેલાં તપાસી લો",
  micStart: "દબાવો અને કહો શું થયું",
  micStop: "સાંભળીએ છીએ. વાત પૂરી થાય ત્યારે દબાવો",
  notice: "આ સમજવા માટે Sarvam AI ને મોકલાય છે. OTP કે PIN ક્યારેય ન બોલો.",
  secondsLeft: "સેકન્ડ બાકી",
  orType: "અથવા સંદેશ અહીં મૂકો",
  placeholder: "SMS, WhatsApp સંદેશ કે તમારી વાત",
  check: "તપાસ કરો",
  photo: "સ્ક્રીનશૉટ મૂકો",
  hearing: "તમારી વાત સમજીએ છીએ…",
  reading: "સ્ક્રીનશૉટ વાંચીએ છીએ…",
  checking: "છેતરપિંડીની નિશાનીઓ જોઈએ છીએ…",
  heard: "તમે આ કહ્યું",
  read: "સ્ક્રીનશૉટમાં આ લખ્યું છે",
  typed: "તમારો સંદેશ",
  edit: "કંઈ ખોટું છે? બદલો",
  why: "અમે આવું કેમ કહીએ છીએ",
  todo: "હવે શું કરવું",
  listen: "ફરી સાંભળો",
  preparing: "અવાજ તૈયાર થાય છે…",
  again: "બીજું કંઈ તપાસો",
  lost: "પૈસા જતા રહ્યા?",
  call: "હમણાં 1930 પર ફોન કરો",
  callNote: "રાષ્ટ્રીય સાયબર છેતરપિંડી હેલ્પલાઇન",
  privacy:
    "તમારો અવાજ, સંદેશ અને સ્ક્રીનશૉટ વાંચવા માટે Sarvam AI ને મોકલાય છે. Sarvam સ્ક્રીનશૉટ 45 દિવસ સુધી રાખી શકે છે. અમે તે રાખતા નથી. અમને OTP, PIN કે પાસવર્ડ ક્યારેય ન કહો.",
  about:
    "Ruko મફત છે. તે સરકાર કે બેંકની ઍપ નથી, અને ક્યારેય OTP, PIN કે પૈસા માંગતી નથી. તેનાથી ભૂલ થઈ શકે છે.",
};

export const WORDS: Record<Lang, Words> = { hi, gu, en };

export const ERRORS = {
  visitor_limit: {
    en: "You have checked many times. Please wait a little and try again.",
    hi: "आपने कई बार जाँच की है। थोड़ा रुककर फिर कोशिश कीजिए।",
    gu: "તમે ઘણી વાર તપાસ કરી છે. થોડી વાર પછી ફરી પ્રયાસ કરો.",
  },
  busy: {
    en: "Many people are checking right now. Please try again in a minute. Do not pay until then.",
    hi: "अभी बहुत लोग जाँच कर रहे हैं। एक मिनट बाद कोशिश कीजिए। तब तक पैसे मत दीजिए।",
    gu: "હમણાં ઘણા લોકો તપાસ કરે છે. એક મિનિટ પછી પ્રયાસ કરો. ત્યાં સુધી પૈસા ન આપો.",
  },
  failed: {
    en: "The check could not be completed. Do not pay yet. Please try again.",
    hi: "जाँच पूरी नहीं हो सकी। अभी पैसे मत दीजिए। फिर कोशिश कीजिए।",
    gu: "તપાસ પૂરી ન થઈ શકી. હમણાં પૈસા ન આપો. ફરી પ્રયાસ કરો.",
  },
  offline: {
    en: "No connection to Ruko. Check your internet and try again.",
    hi: "Ruko से संपर्क नहीं हो रहा। इंटरनेट देखकर फिर कोशिश कीजिए।",
    gu: "Ruko સાથે જોડાણ થતું નથી. ઇન્ટરનેટ તપાસીને ફરી પ્રયાસ કરો.",
  },
  too_big: {
    en: "This file is too big. Try a smaller screenshot.",
    hi: "यह फ़ाइल बहुत बड़ी है। छोटा स्क्रीनशॉट डालिए।",
    gu: "આ ફાઇલ બહુ મોટી છે. નાનો સ્ક્રીનશૉટ મૂકો.",
  },
  too_long: {
    en: "That was too long. Please tell it in under half a minute.",
    hi: "बात लंबी हो गई। आधे मिनट से कम में बताइए।",
    gu: "વાત લાંબી થઈ ગઈ. અડધી મિનિટથી ઓછામાં કહો.",
  },
  text_too_long: {
    en: "This message is too long. Use only the part that worries you.",
    hi: "यह संदेश बहुत लंबा है। सिर्फ़ वह हिस्सा डालिए जिस पर शक है।",
    gu: "આ સંદેશ બહુ લાંબો છે. જેના પર શંકા હોય એટલો જ ભાગ મૂકો.",
  },
  bad_file: {
    en: "This file could not be opened. Use a photo or a screenshot.",
    hi: "यह फ़ाइल नहीं खुली। कोई फ़ोटो या स्क्रीनशॉट डालिए।",
    gu: "આ ફાઇલ ખૂલી નહીં. કોઈ ફોટો કે સ્ક્રીનશૉટ મૂકો.",
  },
  no_speech: {
    en: "We could not hear you. Tap the button and speak close to the phone.",
    hi: "आपकी आवाज़ सुनाई नहीं दी। बटन दबाकर फ़ोन के पास बोलिए।",
    gu: "તમારો અવાજ સંભળાયો નહીં. બટન દબાવીને ફોનની નજીક બોલો.",
  },
  no_text: {
    en: "We found no words in this picture. Try a clearer screenshot.",
    hi: "इस तस्वीर में कोई शब्द नहीं मिला। साफ़ स्क्रीनशॉट डालिए।",
    gu: "આ ચિત્રમાં કોઈ શબ્દ મળ્યો નહીં. ચોખ્ખો સ્ક્રીનશૉટ મૂકો.",
  },
  mic_refused: {
    en: "The microphone is blocked. Allow it in your browser settings, or type the message.",
    hi: "माइक बंद है। ब्राउज़र की सेटिंग में उसे चालू कीजिए, या संदेश लिखिए।",
    gu: "માઇક બંધ છે. બ્રાઉઝરના સેટિંગમાં તેને ચાલુ કરો, અથવા સંદેશ લખો.",
  },
  mic_missing: {
    en: "The microphone does not work here. Please type the message.",
    hi: "यहाँ माइक काम नहीं कर रहा। संदेश लिखकर डालिए।",
    gu: "અહીં માઇક કામ કરતું નથી. સંદેશ લખીને મૂકો.",
  },
} satisfies Record<string, Record<Lang, string>>;

export type ErrorCode = keyof typeof ERRORS;

export function isErrorCode(code: unknown): code is ErrorCode {
  return typeof code === "string" && Object.hasOwn(ERRORS, code);
}

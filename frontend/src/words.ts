import { bn } from "./lang/bn";
import { kn } from "./lang/kn";
import { ml } from "./lang/ml";
import { mr } from "./lang/mr";
import { or } from "./lang/or";
import { pa } from "./lang/pa";
import { ta } from "./lang/ta";
import { te } from "./lang/te";
import type { SampleId } from "./samples";

/** Hindi, Gujarati and English are written in this file and samples.ts. Every other language is one file in lang/. */
export type MainLang = "hi" | "gu" | "en";
export type MoreLang = "mr" | "bn" | "ta" | "te" | "kn" | "ml" | "pa" | "or";
export type Lang = MainLang | MoreLang;

export interface Pack {
  words: Words;
  errors: Record<ErrorCode, string>;
  samples: Record<SampleId, string>;
}

export const MORE: Record<MoreLang, Pack> = { mr, bn, ta, te, kn, ml, pa, or };

export function isMore(lang: Lang): lang is MoreLang {
  return Object.hasOwn(MORE, lang);
}

export const LANGUAGES: { id: Lang; name: string }[] = [
  { id: "hi", name: "हिन्दी" },
  { id: "gu", name: "ગુજરાતી" },
  { id: "en", name: "English" },
  { id: "mr", name: "मराठी" },
  { id: "bn", name: "বাংলা" },
  { id: "ta", name: "தமிழ்" },
  { id: "te", name: "తెలుగు" },
  { id: "kn", name: "ಕನ್ನಡ" },
  { id: "ml", name: "മലയാളം" },
  { id: "pa", name: "ਪੰਜਾਬੀ" },
  { id: "or", name: "ଓଡ଼ିଆ" },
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
  sample: "DEMO message, made up by us",
  lesson: "A 12-second lesson for your family",
  lessonSave: "Save the video to share it",
  practice: "Practise saying no to a scammer",
  practiceNote: "DEMO call with an AI voice. The caller is not real. Sarvam AI records this call, so do not say any real details.",
  practiceStart: "Start the practice call",
  practiceWait: "Connecting…",
  practiceEnd: "End the call",
  trySample: "Just looking? Try a DEMO",
  samples: { call: "Fake bank call", job: "Job offer message", real: "Real bill message", other: "Message in another language" },
  translate: "Read this in English",
  translating: "Translating…",
  translated: "Translated by a computer, so it can have mistakes.",
  edit: "Something wrong? Change it",
  why: "Why we say this",
  todo: "What to do now",
  official: "Official warning:",
  listen: "Listen again",
  preparing: "Getting the voice ready…",
  again: "Check something else",
  lost: "Money already gone?",
  call: "Call 1930 now",
  callNote: "The national cyber fraud helpline",
  prepare: "Prepare my complaint",
  lostTitle: "Call 1930 first",
  lostNote: "Calling early gives the best chance to stop the money. We cannot promise it will come back. After the call, we will help you write the complaint.",
  stepPhoto: "1. Add the payment screenshot",
  paymentPhoto: "Choose the screenshot",
  stepStory: "2. Tell us what happened",
  sayAlso: "You can say it all together: what happened, how much money went, your name, mobile number, email and bank. Tap again to add more. Spell the email letter by letter.",
  stepCheck: "3. Check every detail",
  pleaseCheck: "We filled this in. Please check it.",
  fields: {
    amount: "Amount lost (₹)",
    when: "Date and time of payment",
    utr: "UTR or transaction number",
    bank: "Your bank",
    scammer_upi: "UPI ID or account that got the money",
    scammer_phone: "Scammer's phone number",
    name: "Your name",
    mobile: "Your mobile number",
    email: "Your email",
    state: "Your state",
    dob: "Your date of birth",
    story: "What happened",
  },
  hints: { utr: "Usually 12 digits, in the payment details of your app" } as Partial<Record<string, string>>,
  proof: "What proof do you have?",
  proofs: { payment: "Payment screenshot", messages: "Messages or chat", calls: "Call record", statement: "Bank statement" },
  confirm: "I have checked every detail. Blank boxes will stay blank.",
  write: "Make my letters",
  writing: "Making your letters…",
  readyTitle: "Your complaint is ready",
  tabs: { portal: "Online form", police: "Police letter", bank: "Bank letter" },
  portalNote: "Log in to the government website yourself, then copy each answer into it. We do not send anything for you.",
  empty: "Not filled",
  copy: "Copy",
  copied: "Copied",
  copyAll: "Copy the letter",
  print: "Print or save",
  downloadPdf: "Download PDF",
  changeDetails: "Change the details",
  home: "Back to the first screen",
  lostPrivacy: "We do not store these details. They are gone when you close this page.",
  privacy:
    "Your voice, text and screenshots go to Sarvam AI to be read. Sarvam may keep screenshots for up to 45 days. We do not keep them. Never tell us an OTP, PIN or password.",
  about: "ScamRuko is free. It is not a government or bank app, and it never asks for an OTP, PIN or payment. It can make mistakes.",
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
  sample: "DEMO संदेश, हमने बनाया है",
  lesson: "परिवार के लिए 12 सेकंड की सीख",
  lessonSave: "भेजने के लिए वीडियो सेव कीजिए",
  practice: "ठग को ना कहने का अभ्यास कीजिए",
  practiceNote: "AI आवाज़ वाली DEMO कॉल। फ़ोन करने वाला असली नहीं है। Sarvam AI यह कॉल रिकॉर्ड करता है, इसलिए अपनी कोई असली जानकारी मत बताइए।",
  practiceStart: "अभ्यास कॉल शुरू कीजिए",
  practiceWait: "जोड़ रहे हैं…",
  practiceEnd: "कॉल बंद कीजिए",
  trySample: "बस देखना है? DEMO आज़माइए",
  samples: { call: "नकली बैंक कॉल", job: "नौकरी का संदेश", real: "असली बिल का संदेश", other: "दूसरी भाषा का संदेश" },
  translate: "इसे हिन्दी में पढ़िए",
  translating: "अनुवाद हो रहा है…",
  translated: "यह अनुवाद कंप्यूटर ने किया है, इसमें गलती हो सकती है।",
  edit: "कुछ गलत है? बदलिए",
  why: "हम ऐसा क्यों कह रहे हैं",
  todo: "अब क्या करें",
  official: "सरकारी चेतावनी:",
  listen: "फिर से सुनिए",
  preparing: "आवाज़ तैयार हो रही है…",
  again: "कुछ और जाँचिए",
  lost: "पैसे चले गए?",
  call: "अभी 1930 पर कॉल कीजिए",
  callNote: "राष्ट्रीय साइबर ठगी हेल्पलाइन",
  prepare: "मेरी शिकायत तैयार कीजिए",
  lostTitle: "पहले 1930 पर कॉल कीजिए",
  lostNote: "जल्दी कॉल करने से पैसे रुकने की संभावना सबसे ज़्यादा होती है। पैसे वापस आएँगे, यह वादा हम नहीं कर सकते। कॉल के बाद हम शिकायत लिखने में मदद करेंगे।",
  stepPhoto: "1. भुगतान का स्क्रीनशॉट डालिए",
  paymentPhoto: "स्क्रीनशॉट चुनिए",
  stepStory: "2. बताइए क्या हुआ",
  sayAlso: "सब एक साथ बोल सकते हैं: क्या हुआ, कितने पैसे गए, आपका नाम, मोबाइल नंबर, ईमेल और बैंक। और बताने के लिए फिर से दबाइए। ईमेल एक-एक अक्षर करके बोलिए।",
  stepCheck: "3. हर जानकारी जाँच लीजिए",
  pleaseCheck: "यह हमने भरा है। कृपया जाँच लीजिए।",
  fields: {
    amount: "कितने पैसे गए (₹)",
    when: "भुगतान की तारीख और समय",
    utr: "UTR या लेन-देन नंबर",
    bank: "आपका बैंक",
    scammer_upi: "जिस UPI ID या खाते में पैसे गए",
    scammer_phone: "ठग का फ़ोन नंबर",
    name: "आपका नाम",
    mobile: "आपका मोबाइल नंबर",
    email: "आपका ईमेल",
    state: "आपका राज्य",
    dob: "आपकी जन्मतिथि",
    story: "क्या हुआ",
  },
  hints: { utr: "अक्सर 12 अंक, आपके ऐप में भुगतान की जानकारी में" },
  proof: "आपके पास क्या सबूत है?",
  proofs: { payment: "भुगतान का स्क्रीनशॉट", messages: "संदेश या चैट", calls: "कॉल का रिकॉर्ड", statement: "बैंक स्टेटमेंट" },
  confirm: "मैंने हर जानकारी जाँच ली है। खाली जगह खाली रहेगी।",
  write: "मेरे पत्र बनाइए",
  writing: "आपके पत्र बन रहे हैं…",
  readyTitle: "आपकी शिकायत तैयार है",
  tabs: { portal: "ऑनलाइन फ़ॉर्म", police: "पुलिस को पत्र", bank: "बैंक को पत्र" },
  portalNote: "सरकारी वेबसाइट पर आप खुद लॉग इन कीजिए, फिर हर जवाब वहाँ कॉपी कीजिए। हम आपकी तरफ़ से कुछ नहीं भेजते।",
  empty: "नहीं भरा",
  copy: "कॉपी",
  copied: "कॉपी हो गया",
  copyAll: "पत्र कॉपी कीजिए",
  print: "प्रिंट या सेव कीजिए",
  downloadPdf: "PDF डाउनलोड कीजिए",
  changeDetails: "जानकारी बदलिए",
  home: "पहली स्क्रीन पर जाइए",
  lostPrivacy: "हम यह जानकारी नहीं रखते। यह पेज बंद करते ही सब मिट जाता है।",
  privacy:
    "आपकी आवाज़, संदेश और स्क्रीनशॉट पढ़ने के लिए Sarvam AI को भेजे जाते हैं। Sarvam स्क्रीनशॉट 45 दिन तक रख सकता है। हम इन्हें नहीं रखते। हमें OTP, PIN या पासवर्ड कभी मत बताइए।",
  about:
    "ScamRuko मुफ़्त है। यह सरकार या बैंक का ऐप नहीं है, और कभी OTP, PIN या पैसे नहीं माँगता। इससे गलती हो सकती है।",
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
  sample: "DEMO સંદેશ, અમે બનાવેલો છે",
  lesson: "પરિવાર માટે 12 સેકન્ડની શીખ",
  lessonSave: "મોકલવા માટે વીડિયો સેવ કરો",
  practice: "ઠગને ના કહેવાની પ્રેક્ટિસ કરો",
  practiceNote: "AI અવાજવાળો DEMO કૉલ. ફોન કરનાર સાચો નથી. Sarvam AI આ કૉલ રેકોર્ડ કરે છે, એટલે તમારી કોઈ સાચી માહિતી ન આપો.",
  practiceStart: "પ્રેક્ટિસ કૉલ શરૂ કરો",
  practiceWait: "જોડી રહ્યા છીએ…",
  practiceEnd: "કૉલ બંધ કરો",
  trySample: "ફક્ત જોવું છે? DEMO અજમાવો",
  samples: { call: "નકલી બેંક કૉલ", job: "નોકરીનો સંદેશ", real: "સાચા બિલનો સંદેશ", other: "બીજી ભાષાનો સંદેશ" },
  translate: "આને ગુજરાતીમાં વાંચો",
  translating: "અનુવાદ થઈ રહ્યો છે…",
  translated: "આ અનુવાદ કમ્પ્યુટરે કર્યો છે, તેમાં ભૂલ હોઈ શકે છે.",
  edit: "કંઈ ખોટું છે? બદલો",
  why: "અમે આવું કેમ કહીએ છીએ",
  todo: "હવે શું કરવું",
  official: "સરકારી ચેતવણી:",
  listen: "ફરી સાંભળો",
  preparing: "અવાજ તૈયાર થાય છે…",
  again: "બીજું કંઈ તપાસો",
  lost: "પૈસા જતા રહ્યા?",
  call: "હમણાં 1930 પર ફોન કરો",
  callNote: "રાષ્ટ્રીય સાયબર છેતરપિંડી હેલ્પલાઇન",
  prepare: "મારી ફરિયાદ તૈયાર કરો",
  lostTitle: "પહેલાં 1930 પર ફોન કરો",
  lostNote: "વહેલો ફોન કરવાથી પૈસા રોકાવાની શક્યતા સૌથી વધારે છે. પૈસા પાછા આવશે એવું વચન અમે આપી શકતા નથી. ફોન પછી અમે ફરિયાદ લખવામાં મદદ કરીશું.",
  stepPhoto: "1. ચુકવણીનો સ્ક્રીનશૉટ મૂકો",
  paymentPhoto: "સ્ક્રીનશૉટ પસંદ કરો",
  stepStory: "2. કહો શું થયું",
  sayAlso: "બધું એક સાથે બોલી શકો છો: શું થયું, કેટલા પૈસા ગયા, તમારું નામ, મોબાઇલ નંબર, ઈમેલ અને બેંક. વધુ કહેવા ફરીથી દબાવો. ઈમેલ એક-એક અક્ષર કરીને બોલો.",
  stepCheck: "3. દરેક વિગત તપાસી લો",
  pleaseCheck: "આ અમે ભર્યું છે. કૃપા કરીને તપાસી લો.",
  fields: {
    amount: "કેટલા પૈસા ગયા (₹)",
    when: "ચુકવણીની તારીખ અને સમય",
    utr: "UTR કે વ્યવહાર નંબર",
    bank: "તમારી બેંક",
    scammer_upi: "જે UPI ID કે ખાતામાં પૈસા ગયા",
    scammer_phone: "ઠગનો ફોન નંબર",
    name: "તમારું નામ",
    mobile: "તમારો મોબાઇલ નંબર",
    email: "તમારો ઈમેલ",
    state: "તમારું રાજ્ય",
    dob: "તમારી જન્મતારીખ",
    story: "શું થયું",
  },
  hints: { utr: "મોટે ભાગે 12 આંકડા, તમારી ઍપમાં ચુકવણીની વિગતોમાં" },
  proof: "તમારી પાસે કયા પુરાવા છે?",
  proofs: { payment: "ચુકવણીનો સ્ક્રીનશૉટ", messages: "સંદેશ કે ચેટ", calls: "કૉલનો રેકોર્ડ", statement: "બેંક સ્ટેટમેન્ટ" },
  confirm: "મેં દરેક વિગત તપાસી લીધી છે. ખાલી જગ્યા ખાલી રહેશે.",
  write: "મારા પત્રો બનાવો",
  writing: "તમારા પત્રો બને છે…",
  readyTitle: "તમારી ફરિયાદ તૈયાર છે",
  tabs: { portal: "ઑનલાઇન ફોર્મ", police: "પોલીસને પત્ર", bank: "બેંકને પત્ર" },
  portalNote: "સરકારી વેબસાઇટ પર તમે પોતે લૉગ ઇન કરો, પછી દરેક જવાબ ત્યાં કૉપી કરો. અમે તમારા વતી કંઈ મોકલતા નથી.",
  empty: "ભર્યું નથી",
  copy: "કૉપી",
  copied: "કૉપી થયું",
  copyAll: "પત્ર કૉપી કરો",
  print: "પ્રિન્ટ કે સેવ કરો",
  downloadPdf: "PDF ડાઉનલોડ કરો",
  changeDetails: "વિગતો બદલો",
  home: "પહેલી સ્ક્રીન પર જાઓ",
  lostPrivacy: "અમે આ વિગતો રાખતા નથી. આ પેજ બંધ કરતાં જ બધું જતું રહે છે.",
  privacy:
    "તમારો અવાજ, સંદેશ અને સ્ક્રીનશૉટ વાંચવા માટે Sarvam AI ને મોકલાય છે. Sarvam સ્ક્રીનશૉટ 45 દિવસ સુધી રાખી શકે છે. અમે તે રાખતા નથી. અમને OTP, PIN કે પાસવર્ડ ક્યારેય ન કહો.",
  about:
    "ScamRuko મફત છે. તે સરકાર કે બેંકની ઍપ નથી, અને ક્યારેય OTP, PIN કે પૈસા માંગતી નથી. તેનાથી ભૂલ થઈ શકે છે.",
};

const MAIN: Record<MainLang, Words> = { hi, gu, en };

export function wordsIn(lang: Lang): Words {
  return isMore(lang) ? MORE[lang].words : MAIN[lang];
}

export function errorText(code: ErrorCode, lang: Lang): string {
  return isMore(lang) ? MORE[lang].errors[code] : ERRORS[code][lang];
}

const ERRORS = {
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
    en: "No connection to ScamRuko. Check your internet and try again.",
    hi: "ScamRuko से संपर्क नहीं हो रहा। इंटरनेट देखकर फिर कोशिश कीजिए।",
    gu: "ScamRuko સાથે જોડાણ થતું નથી. ઇન્ટરનેટ તપાસીને ફરી પ્રયાસ કરો.",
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
  no_details: {
    en: "We found no payment details in this picture. Try another screenshot, or fill the boxes yourself.",
    hi: "इस तस्वीर में भुगतान की जानकारी नहीं मिली। दूसरा स्क्रीनशॉट डालिए, या खुद भरिए।",
    gu: "આ ચિત્રમાં ચુકવણીની વિગતો મળી નહીં. બીજો સ્ક્રીનશૉટ મૂકો, અથવા જાતે ભરો.",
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
} satisfies Record<string, Record<MainLang, string>>;

export type ErrorCode = keyof typeof ERRORS;

export function isErrorCode(code: unknown): code is ErrorCode {
  return typeof code === "string" && Object.hasOwn(ERRORS, code);
}

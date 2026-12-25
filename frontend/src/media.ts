import { AppError } from "./api";

/** The server accepts 29 seconds. */
export const MAX_SECONDS = 28;
const RATE = 16_000;
const MAX_IMAGE_SIDE = 2400;

export interface Recording {
  /** Ends the recording and returns it as WAV. */
  stop(): Promise<Blob>;
  /** Ends the recording and throws it away. */
  cancel(): void;
}

export async function startRecording(): Promise<Recording> {
  // Browsers offer the microphone only on https or localhost.
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new AppError("mic_missing");
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    });
  } catch (error) {
    const refused = error instanceof DOMException && error.name === "NotAllowedError";
    throw new AppError(refused ? "mic_refused" : "mic_missing");
  }
  const release = () => stream.getTracks().forEach((track) => track.stop());
  try {
    const recorder = new MediaRecorder(stream);
    const parts: Blob[] = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const ended = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));
    recorder.start();
    const end = () => {
      if (recorder.state !== "inactive") recorder.stop();
    };
    return {
      async stop() {
        end();
        await ended;
        release();
        return toWav(new Blob(parts, { type: recorder.mimeType }));
      },
      cancel() {
        end();
        release();
      },
    };
  } catch {
    release();
    throw new AppError("mic_missing");
  }
}

/** Phones record in different formats. The server takes one: 16 kHz, one channel, 16-bit WAV. */
async function toWav(recorded: Blob): Promise<Blob> {
  let sound: Float32Array;
  try {
    const decoder = new OfflineAudioContext(1, 1, RATE);
    const decoded = await decoder.decodeAudioData(await recorded.arrayBuffer());
    const length = Math.ceil(Math.min(decoded.duration, MAX_SECONDS) * RATE);
    const mixer = new OfflineAudioContext(1, Math.max(length, 1), RATE);
    const source = mixer.createBufferSource();
    source.buffer = decoded;
    source.connect(mixer.destination);
    source.start();
    sound = (await mixer.startRendering()).getChannelData(0);
  } catch {
    throw new AppError("no_speech");
  }
  return wavFile(sound);
}

function wavFile(sound: Float32Array): Blob {
  const view = new DataView(new ArrayBuffer(44 + sound.length * 2));
  const word = (at: number, text: string) => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  view.setUint32(4, 36 + sound.length * 2, true);
  word(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // plain samples
  view.setUint16(22, 1, true); // one channel
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  word(36, "data");
  view.setUint32(40, sound.length * 2, true);
  sound.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
  return new Blob([view.buffer], { type: "audio/wav" });
}

/** Redraws the photo as a smaller JPEG. This also removes hidden details such as the place it was taken. */
export async function shrinkImage(file: File): Promise<Blob> {
  try {
    const picture = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    const pen = canvas.getContext("2d")!;
    pen.fillStyle = "#fff"; // see-through images would turn black
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    const jpeg = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
    if (jpeg) return jpeg;
  } catch {
    // handled below: the file is not an image this phone can open
  }
  throw new AppError("bad_file");
}

const player = new Audio();
let playing = "";

function load(sound: Blob) {
  if (playing) URL.revokeObjectURL(playing);
  playing = URL.createObjectURL(sound);
  player.src = playing;
}

/** Phones play sound only after a tap. Call this inside a tap, so the answer may speak by itself later. */
export function allowSound() {
  load(wavFile(new Float32Array(RATE / 10)));
  player.play().catch(() => {});
}

/** Returns false if the phone did not allow the sound. The user can then press Listen. */
export async function playSound(sound: Blob): Promise<boolean> {
  load(sound);
  return replay();
}

export async function replay(): Promise<boolean> {
  try {
    player.currentTime = 0;
    await player.play();
    return true;
  } catch {
    return false;
  }
}

export function stopSound() {
  player.pause();
}

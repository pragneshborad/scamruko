// Passes the microphone's sound to the practice call. Our security policy allows scripts only from our own server,
// so this small part of Sarvam's web kit is a file here instead of being made inside the page.
class Capture extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0]?.[0];
    if (channel) this.port.postMessage(channel.slice(0));
    return true;
  }
}
registerProcessor("capture", Capture);

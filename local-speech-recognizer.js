"use strict";

export class LocalSpeechRecognizer {
  constructor({ assetsBase, modelUrl, onPartial = () => {}, onResult = () => {}, onStatus = () => {}, onError = () => {} }) {
    this.assetsBase = new URL(assetsBase, location.href);
    this.modelUrl = new URL(modelUrl, location.href).href;
    this.onPartial = onPartial;
    this.onResult = onResult;
    this.onStatus = onStatus;
    this.onError = onError;
    this.client = null;
    this.recognizer = null;
    this.mediaStream = null;
    this.audioContext = null;
    this.sourceNode = null;
    this.processorNode = null;
    this.silentGain = null;
    this.loadPromise = null;
    this.cancelClientLoad = null;
    this.finalText = "";
    this.isListening = false;
    this.disposed = false;
  }

  static getMicrophoneSupport() {
    if (!window.isSecureContext) return "برای استفاده از میکروفون، کرفسک باید با HTTPS باز شود.";
    if (!navigator.mediaDevices?.getUserMedia) return "این مرورگر دسترسی لازم به میکروفون را فراهم نمی‌کند.";
    if (!(window.AudioContext || window.webkitAudioContext)) return "پردازش صدا در این مرورگر پشتیبانی نمی‌شود.";
    return "";
  }

  async loadModel() {
    if (this.client?.ready) return this.client;
    if (this.loadPromise) return this.loadPromise;
    if (this.disposed) throw new Error("بارگذاری مدل متوقف شد.");

    this.loadPromise = (async () => {
      let candidate = null;
      try {
        this.onStatus("در حال دریافت مدل فارسی و آماده‌سازی کتابخانه…");
        const { VoskClient } = await import(new URL("vosk.wasm.js", this.assetsBase).href);
        if (this.disposed) throw new Error("بارگذاری مدل متوقف شد.");
        candidate = new VoskClient({
          modelUrl: this.modelUrl,
          workerUrl: new URL("vosk.worker.js", this.assetsBase).href,
          wasmUrl: new URL("vosk.wasm", this.assetsBase).href,
          logLevel: -1,
        });
        this.client = candidate;
        await this.waitForClientReady(candidate);
        if (this.disposed) throw new Error("بارگذاری مدل متوقف شد.");
        this.onStatus("مدل فارسی آماده است. برای اجازهٔ میکروفون، شروع ضبط را بزنید.");
        return candidate;
      } catch (error) {
        this.terminateClient(candidate);
        if (this.client === candidate) this.client = null;
        throw error;
      } finally {
        this.loadPromise = null;
      }
    })();
    return this.loadPromise;
  }

  waitForClientReady(candidate) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = error => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        candidate.removeEventListener("load", onLoad);
        candidate.removeEventListener("error", onError);
        if (this.cancelClientLoad === cancel) this.cancelClientLoad = null;
        if (error) reject(error);
        else resolve(candidate);
      };
      const onLoad = event => event.detail?.result ? finish() : finish(new Error("مدل بارگذاری نشد."));
      const onError = event => finish(new Error(event.detail?.error || "بارگذاری مدل با خطا روبه‌رو شد."));
      const cancel = () => finish(new Error("بارگذاری مدل متوقف شد."));
      const timeout = setTimeout(() => finish(new Error("دریافت مدل بیش از حد طول کشید. اتصال اینترنت را بررسی کنید.")), 180000);
      this.cancelClientLoad = cancel;
      candidate.addEventListener("load", onLoad);
      candidate.addEventListener("error", onError);
      if (candidate.ready) finish();
    });
  }

  async start() {
    if (!this.client?.ready) throw new Error("مدل گفتار هنوز آماده نیست.");
    if (this.isListening) return;
    const supportMessage = LocalSpeechRecognizer.getMicrophoneSupport();
    if (supportMessage) throw new Error(supportMessage);

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioContextClass();
      const resumePromise = this.audioContext.resume();
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      });
      await resumePromise;
      if (this.disposed) throw new Error("ضبط صدا متوقف شد.");

      this.recognizer = new this.client.KaldiRecognizer(this.audioContext.sampleRate);
      this.recognizer.on("partialresult", message => this.onPartial(message.result?.partial || ""));
      this.recognizer.on("result", message => {
        const text = message.result?.text?.trim();
        if (text) {
          this.finalText = [this.finalText, text].filter(Boolean).join(" ");
          this.onResult(this.finalText, text);
        }
        this.onPartial("");
      });
      this.recognizer.on("error", message => this.onError(message.error || "در پردازش صدا خطایی رخ داد."));

      this.sourceNode = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.processorNode = this.audioContext.createScriptProcessor(4096, 1, 1);
      this.silentGain = this.audioContext.createGain();
      this.silentGain.gain.value = 0;
      this.processorNode.onaudioprocess = event => {
        if (!this.recognizer) return;
        try {
          this.recognizer.acceptWaveform(event.inputBuffer);
        } catch (error) {
          this.onError(error?.message || "پردازش صدای ورودی ناموفق بود.");
        }
      };
      this.sourceNode.connect(this.processorNode);
      this.processorNode.connect(this.silentGain);
      this.silentGain.connect(this.audioContext.destination);
      this.isListening = true;
      this.onStatus("در حال گوش‌دادن… متن را فارسی و با مکث کوتاه بگویید.");
    } catch (error) {
      this.releaseAudio();
      this.recognizer?.remove();
      this.recognizer = null;
      throw error;
    }
  }

  async stop() {
    if (!this.isListening) return this.finalText;
    this.isListening = false;
    this.releaseAudio();
    try {
      this.recognizer?.retrieveFinalResult();
      await new Promise(resolve => setTimeout(resolve, 750));
    } catch (_) {
      // Keep any text already recognized if the worker has stopped unexpectedly.
    }
    this.recognizer?.remove();
    this.recognizer = null;
    this.onPartial("");
    return this.finalText;
  }

  resetTranscript() {
    this.finalText = "";
    this.onResult("");
    this.onPartial("");
  }

  releaseAudio() {
    if (this.processorNode) {
      this.processorNode.onaudioprocess = null;
      this.processorNode.disconnect();
      this.processorNode = null;
    }
    this.sourceNode?.disconnect();
    this.sourceNode = null;
    this.silentGain?.disconnect();
    this.silentGain = null;
    this.mediaStream?.getTracks().forEach(track => track.stop());
    this.mediaStream = null;
    if (this.audioContext && this.audioContext.state !== "closed") this.audioContext.close().catch(() => {});
    this.audioContext = null;
  }

  terminateClient(target) {
    if (!target) return;
    if (target.ready) target.terminate();
    else target.worker?.terminate?.();
  }

  dispose() {
    this.disposed = true;
    this.isListening = false;
    this.cancelClientLoad?.();
    this.releaseAudio();
    this.recognizer?.remove();
    this.recognizer = null;
    this.terminateClient(this.client);
    this.client = null;
  }
}

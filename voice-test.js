"use strict";

const status = document.getElementById("modelStatus");
const browserNote = document.getElementById("browserNote");
const startButton = document.getElementById("startButton");
const stopButton = document.getElementById("stopButton");
const retryButton = document.getElementById("retryButton");
const finalTranscript = document.getElementById("finalTranscript");
const partialTranscript = document.getElementById("partialTranscript");
const transcriptPlaceholder = document.getElementById("transcriptPlaceholder");
const copyButton = document.getElementById("copyButton");
const clearButton = document.getElementById("clearButton");

const assetsBase = new URL(document.body.dataset.assetsBase, location.href);
const modelUrl = new URL(document.body.dataset.modelUrl, location.href);
let client = null;
let loadPromise = null;
let recognizer = null;
let mediaStream = null;
let audioContext = null;
let sourceNode = null;
let processorNode = null;
let silentGain = null;
let finalText = "";
let isListening = false;
let pageActive = true;
let cancelClientLoad = null;

function setStatus(message, state = "") {
  status.textContent = message;
  status.dataset.state = state;
}

function describeAudioError(error) {
  const message = error?.message || "";
  if (/failed to start (?:the )?audio device/i.test(message)) return "iOS نتوانست دستگاه صدا را راه‌اندازی کند. ضبط‌های دیگر را ببندید و کرفسک را کامل ببندید و دوباره باز کنید.";
  return message || "دسترسی به میکروفون ممکن نشد.";
}

function renderTranscript() {
  finalTranscript.textContent = finalText;
  transcriptPlaceholder.hidden = Boolean(finalText || partialTranscript.textContent);
  const hasText = Boolean(finalText || partialTranscript.textContent);
  copyButton.disabled = !hasText;
  clearButton.disabled = !hasText;
}

function setPartial(text) {
  partialTranscript.textContent = text;
  renderTranscript();
}

function getMicrophoneSupport() {
  if (!window.isSecureContext) return "برای دسترسی به میکروفون، این صفحه باید با HTTPS باز شود.";
  if (!navigator.mediaDevices?.getUserMedia) return "این مرورگر دسترسی لازم به میکروفون را فراهم نمی‌کند.";
  if (!(window.AudioContext || window.webkitAudioContext)) return "پردازش صدا در این مرورگر پشتیبانی نمی‌شود.";
  return "";
}

function terminateClient(target) {
  if (!target) return;
  if (target.ready) target.terminate();
  else target.worker?.terminate?.();
}

function waitForClientReady(candidate) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      candidate.removeEventListener("load", onLoad);
      candidate.removeEventListener("error", onError);
      if (cancelClientLoad === cancel) cancelClientLoad = null;
      if (error) reject(error);
      else resolve(candidate);
    };
    const onLoad = event => {
      if (event.detail?.result) finish();
      else finish(new Error("مدل بارگذاری نشد."));
    };
    const onError = event => finish(new Error(event.detail?.error || "بارگذاری مدل با خطا روبه‌رو شد."));
    const cancel = () => finish(new Error("بارگذاری مدل متوقف شد."));
    const timeout = setTimeout(() => finish(new Error("دریافت مدل بیش از حد طول کشید. اتصال اینترنت را بررسی کنید.")), 180000);
    cancelClientLoad = cancel;
    candidate.addEventListener("load", onLoad);
    candidate.addEventListener("error", onError);
    if (candidate.ready) finish();
  });
}

async function loadModel() {
  if (client?.ready) return client;
  if (loadPromise) return loadPromise;
  retryButton.hidden = true;
  startButton.disabled = true;
  browserNote.hidden = true;
  setStatus("در حال دریافت مدل فارسی (حدود ۵۳ مگابایت) و آماده‌سازی کتابخانه…");

  loadPromise = (async () => {
    let candidate = null;
    try {
      const { VoskClient } = await import(new URL("vosk.wasm.js", assetsBase).href);
      if (!pageActive) throw new Error("بارگذاری مدل متوقف شد.");
      candidate = new VoskClient({
        modelUrl: modelUrl.href,
        workerUrl: new URL("vosk.worker.js", assetsBase).href,
        wasmUrl: new URL("vosk.wasm", assetsBase).href,
        logLevel: -1
      });
      client = candidate;
      await waitForClientReady(candidate);
      setStatus("مدل فارسی آماده است. برای شروع، دسترسی میکروفون را تأیید کنید.");
      const supportMessage = getMicrophoneSupport();
      if (supportMessage) {
        browserNote.textContent = supportMessage;
        browserNote.hidden = false;
      }
      startButton.disabled = Boolean(supportMessage);
      return client;
    } catch (error) {
      terminateClient(candidate);
      if (client === candidate) client = null;
      if (pageActive) {
        setStatus(error?.message || "دریافت مدل ناموفق بود. دوباره تلاش کنید.", "error");
        retryButton.hidden = false;
      }
      throw error;
    } finally {
      loadPromise = null;
    }
  })();

  return loadPromise;
}

function releaseAudio() {
  if (processorNode) {
    processorNode.onaudioprocess = null;
    processorNode.disconnect();
    processorNode = null;
  }
  sourceNode?.disconnect();
  sourceNode = null;
  silentGain?.disconnect();
  silentGain = null;
  mediaStream?.getTracks().forEach(track => track.stop());
  mediaStream = null;
  if (audioContext && audioContext.state !== "closed") audioContext.close().catch(() => {});
  audioContext = null;
}

async function startListening() {
  if (!client?.ready || isListening) return;
  startButton.disabled = true;
  setStatus("در حال آماده‌کردن میکروفون…");
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: false,
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    });
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioContext = new AudioContextClass();
    if (audioContext.state !== "running") await audioContext.resume();
    recognizer = new client.KaldiRecognizer(audioContext.sampleRate);
    recognizer.on("partialresult", message => setPartial(message.result?.partial || ""));
    recognizer.on("result", message => {
      const text = message.result?.text?.trim();
      if (text) finalText = [finalText, text].filter(Boolean).join(" ");
      setPartial("");
    });
    recognizer.on("error", message => setStatus(message.error || "در پردازش صدا خطایی رخ داد.", "error"));

    sourceNode = audioContext.createMediaStreamSource(mediaStream);
    processorNode = audioContext.createScriptProcessor(4096, 1, 1);
    silentGain = audioContext.createGain();
    silentGain.gain.value = 0;
    processorNode.onaudioprocess = event => {
      if (!recognizer) return;
      try {
        recognizer.acceptWaveform(event.inputBuffer);
      } catch (error) {
        setStatus(error?.message || "پردازش صدای ورودی ناموفق بود.", "error");
      }
    };
    sourceNode.connect(processorNode);
    processorNode.connect(silentGain);
    silentGain.connect(audioContext.destination);
    isListening = true;
    stopButton.disabled = false;
    setStatus("در حال گوش‌دادن…");
  } catch (error) {
    releaseAudio();
    recognizer?.remove();
    recognizer = null;
    startButton.disabled = !client?.ready;
    setStatus(describeAudioError(error), "error");
  }
}

async function stopListening() {
  if (!isListening) return;
  isListening = false;
  stopButton.disabled = true;
  setStatus("در حال جمع‌بندی متن…");
  releaseAudio();
  try {
    recognizer?.retrieveFinalResult();
    await new Promise(resolve => setTimeout(resolve, 750));
  } catch (_) {
    // Keep already recognized text if the worker has stopped unexpectedly.
  }
  recognizer?.remove();
  recognizer = null;
  startButton.disabled = !client?.ready || Boolean(getMicrophoneSupport());
  setStatus("ضبط پایان یافت. برای ادامه دوباره شروع کنید.");
}

startButton.addEventListener("click", startListening);
stopButton.addEventListener("click", stopListening);
retryButton.addEventListener("click", () => loadModel().catch(() => {}));
clearButton.addEventListener("click", () => {
  finalText = "";
  setPartial("");
});
copyButton.addEventListener("click", async () => {
  const text = [finalText, partialTranscript.textContent].filter(Boolean).join(" ");
  try {
    await navigator.clipboard.writeText(text);
    setStatus("متن کپی شد.");
  } catch (_) {
    setStatus("کپی خودکار در این مرورگر در دسترس نیست؛ متن را انتخاب کنید.", "error");
  }
});

window.addEventListener("pagehide", () => {
  pageActive = false;
  cancelClientLoad?.();
  isListening = false;
  releaseAudio();
  recognizer?.remove();
  recognizer = null;
  terminateClient(client);
  client = null;
});
window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  pageActive = true;
  if (client) return;
  const pendingLoad = loadPromise;
  if (pendingLoad) {
    pendingLoad.then(
      () => { if (!client) loadModel().catch(() => {}); },
      () => { if (!client) loadModel().catch(() => {}); }
    );
  } else {
    loadModel().catch(() => {});
  }
});

loadModel().catch(() => {});

import { useCallback, useEffect, useRef, useState } from "react";

// TRAINING CLONE ONLY: voice for the AI Trainer.
// Speaking: the browser's own speech synthesis (macOS voices run on this computer).
// Listening: the microphone clip is recorded in the browser and turned into text by the local speech model
// (apps/ai, faster-whisper) through the clone backend. The clip is never stored. Voice needs consent first.

const CONSENT_KEY = "trainer.voiceConsent";

export const voiceConsent = {
  get: () => {
    try {
      return window.localStorage.getItem(CONSENT_KEY) === "yes";
    } catch {
      return false;
    }
  },
  set: (yes) => {
    try {
      window.localStorage.setItem(CONSENT_KEY, yes ? "yes" : "no");
    } catch {
      // storage blocked: consent is asked again next time
    }
  },
};

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window
  && typeof window.SpeechSynthesisUtterance === "function";

export const speak = (text, lang = "en-IN") => {
  if (!canSpeak() || !text) return;
  window.speechSynthesis.cancel();
  const u = new window.SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 1;
  window.speechSynthesis.speak(u);
};

export const stopSpeaking = () => {
  if (canSpeak()) window.speechSynthesis.cancel();
};

export const canRecord = () => typeof window !== "undefined" && typeof window.MediaRecorder === "function"
  && Boolean(window.navigator?.mediaDevices?.getUserMedia);

/** Click to start recording, click again to stop; `onClip(blob)` gets the recording. */
export const useRecorder = (onClip) => {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const rec = useRef(null);
  const chunks = useRef([]);

  const stop = useCallback(() => {
    if (rec.current && rec.current.state !== "inactive") rec.current.stop();
  }, []);

  const start = useCallback(async () => {
    setError("");
    if (!canRecord()) {
      setError("This browser cannot record. Please type instead.");
      return;
    }
    try {
      const stream = await window.navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new window.MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (e) => e.data?.size && chunks.current.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunks.current, { type: mr.mimeType || "audio/webm" });
        if (blob.size) onClip(blob);
      };
      rec.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setError("The microphone is blocked or missing. Allow it in the browser, or type instead.");
    }
  }, [onClip]);

  useEffect(() => () => stop(), [stop]);

  return { recording, error, start, stop, toggle: recording ? stop : start };
};

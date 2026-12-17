"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "@/i18n/I18nProvider";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function useKannadaSpeech(options: {
  canAct: boolean;
  language: "kn-IN" | "en-IN";
  onTranscript: (text: string) => void;
  onNotify: (msg: string) => void;
}) {
  const { t } = useTranslations();
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [speechError, setSpeechError] = useState("");
  const [interimText, setInterimText] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => () => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    recognitionRef.current = null;
    recognition.onresult = recognition.onend = recognition.onerror = null;
    recognition.abort();
  }, []);

  useEffect(() => {
    if (!options.canAct) recognitionRef.current?.abort();
  }, [options.canAct]);

  const toggleVoiceInput = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    if (!options.canAct) return;
    setSpeechError("");
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRecognition = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      const msg = t("step2.speechUnavailable");
      setSpeechError(msg);
      options.onNotify(msg);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = options.language;
      recognition.continuous = true;
      recognition.interimResults = true;
      let committed = 0;
      recognition.onresult = ({ results, resultIndex }) => {
        if (recognitionRef.current !== recognition) return;
        const next = readVoiceResult({ results, resultIndex }, committed);
        committed = next.committed;
        if (next.finalText) options.onTranscript(next.finalText);
        setInterimText(next.interimText);
      };

      const finish = () => {
        if (recognitionRef.current !== recognition) return;
        recognitionRef.current = null;
        setIsListening(false);
        setInterimText("");
      };
      recognition.onerror = (event) => {
        finish();
        const code = event?.error || "unknown";
        if (code === "aborted") return;
        const msg =
          code === "not-allowed" || code === "service-not-allowed"
            ? t("step2.speechDenied")
            : code === "audio-capture"
            ? t("step2.speechNoMic")
            : t("step2.speechStartFailed");
        setSpeechError(msg);
        options.onNotify(msg);
      };

      recognition.onend = finish;

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setSpeechSupported(false);
      const msg = t("step2.speechStartFailed");
      setSpeechError(msg);
      options.onNotify(msg);
    }
  };

  return { isListening, speechSupported, speechError, interimText, toggleVoiceInput };
}


export function readVoiceResult({ results, resultIndex }: SpeechRecognitionEventLike, committed: number) {
  const final: string[] = [];
  const interim: string[] = [];
  for (let i = Math.min(resultIndex, committed); i < results.length; i++) {
    const result = results[i];
    const text = result[0].transcript.trim();
    if (result.isFinal) {
      if (i >= committed && text) final.push(text);
      committed = Math.max(committed, i + 1);
    } else if (text) {
      interim.push(text);
    }
  }
  return { committed, finalText: final.join(" "), interimText: interim.join(" ") };
}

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
}

export function useKannadaSpeech(options: {
  canAct: boolean;
  onTranscript: (text: string) => void;
  onNotify: (msg: string) => void;
}) {
  const { t } = useTranslations();
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [speechError, setSpeechError] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoiceInput = () => {
    if (!options.canAct) return;
    setSpeechError("");
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      const msg = t("step2.speechUnavailable");
      setSpeechError(msg);
      options.onNotify(msg);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = "kn-IN";
      recognition.continuous = true;
      recognition.interimResults = false;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let spoken = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            spoken += event.results[i][0].transcript + " ";
          }
        }
        if (spoken.trim()) {
          options.onTranscript(spoken.trim());
        }
      };

      recognition.onerror = (event?: { error?: string }) => {
        setIsListening(false);
        const code = event?.error || "unknown";
        const msg =
          code === "not-allowed" || code === "service-not-allowed"
            ? t("step2.speechDenied")
            : code === "audio-capture"
            ? t("step2.speechNoMic")
            : t("step2.speechStartFailed");
        setSpeechError(msg);
        options.onNotify(msg);
      };

      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setSpeechSupported(false);
      const msg = t("step2.speechStartFailed");
      setSpeechError(msg);
      options.onNotify(msg);
    }
  };

  return { isListening, speechSupported, speechError, toggleVoiceInput };
}

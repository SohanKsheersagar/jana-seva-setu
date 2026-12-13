"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import { LanguageMode } from "@/types/application";
import { MessageKey, MessageParams, translate } from "./translate";

const STORAGE_KEY = "janaseva_lang";
const listeners = new Set<() => void>();

function readStoredLang(): LanguageMode {
  if (typeof window === "undefined") return "kn";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "en" || saved === "kn" ? saved : "kn";
  } catch {
    return "kn";
  }
}

function writeStoredLang(next: LanguageMode) {
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage errors in restricted browsers
  }
  listeners.forEach((fn) => fn());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

interface I18nContextValue {
  lang: LanguageMode;
  isEn: boolean;
  setLang: (lang: LanguageMode) => void;
  toggleLang: () => void;
  t: (key: MessageKey, params?: MessageParams) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const getServerLang = (): LanguageMode => "kn";

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readStoredLang, getServerLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: LanguageMode) => {
    writeStoredLang(next);
  }, []);

  const toggleLang = useCallback(() => {
    writeStoredLang(readStoredLang() === "kn" ? "en" : "kn");
  }, []);

  const t = useCallback(
    (key: MessageKey, params?: MessageParams) => translate(lang, key, params),
    [lang]
  );

  const value = useMemo<I18nContextValue>(
    () => ({ lang, isEn: lang === "en", setLang, toggleLang, t }),
    [lang, setLang, toggleLang, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslations(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useTranslations must be used within an I18nProvider");
  }
  return ctx;
}

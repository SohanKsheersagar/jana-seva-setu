import kn from "@/messages/kn.json";
import en from "@/messages/en.json";
import { LanguageMode } from "@/types/application";

export type Messages = typeof kn;

// Compile-time check: en.json must match kn.json structure exactly
const _enParity: Messages = en;
void _enParity;

type Join<K extends string | number, P extends string | number> = `${K}.${P}`;

type LeafPaths<T> = T extends string
  ? never
  : {
      [K in keyof T & (string | number)]: T[K] extends string
        ? `${K}`
        : Join<K, LeafPaths<T[K]>>;
    }[keyof T & (string | number)];

export type MessageKey = LeafPaths<Messages>;
export type MessageParams = Record<string, string | number>;

const DICTIONARIES: Record<LanguageMode, Messages> = { kn, en };

function getNestedValue(obj: unknown, path: string): string | undefined {
  let curr: unknown = obj;
  for (const segment of path.split(".")) {
    if (curr && typeof curr === "object" && segment in curr) {
      curr = (curr as Record<string, unknown>)[segment];
    } else {
      return undefined;
    }
  }
  return typeof curr === "string" ? curr : undefined;
}

export function translate(
  lang: LanguageMode,
  key: MessageKey,
  params?: MessageParams
): string {
  const template =
    getNestedValue(DICTIONARIES[lang], key) ??
    getNestedValue(DICTIONARIES.kn, key) ??
    key;

  if (!params) return template;

  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
}

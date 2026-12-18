import type { AbstractIntlMessages } from "next-intl";

export function pickMessages(
  messages: AbstractIntlMessages,
  keys: readonly string[]
): AbstractIntlMessages {
  const result: Record<string, unknown> = {};
  const source = messages as Record<string, unknown>;
  for (const key of keys) {
    if (key in source) {
      result[key] = source[key];
    }
  }
  return result as AbstractIntlMessages;
}

export function omitMessages(
  messages: AbstractIntlMessages,
  keys: readonly string[]
): AbstractIntlMessages {
  const excluded = new Set(keys);
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(messages as Record<string, unknown>)) {
    if (!excluded.has(key)) {
      result[key] = value;
    }
  }
  return result as AbstractIntlMessages;
}


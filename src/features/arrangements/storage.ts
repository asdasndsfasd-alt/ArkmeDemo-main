import type { AISettings, ArrangementItem } from "./types";

export const aiSettingsStorageKey = "jiwo_ai_settings";
export const arrangementsStorageKey = "jiwo_arrangements";
export const arrangementStorageEvent = "jiwo:arrangements-updated";

function readJsonValue(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function writeJsonValue(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function normalizeText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeTimestamp(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function getInitialAISettings(): AISettings {
  const parsed = readJsonValue(aiSettingsStorageKey) as Partial<AISettings> | null;
  return {
    apiKey: normalizeText(parsed?.apiKey),
    baseUrl: normalizeText(parsed?.baseUrl) || "https://api.openai.com/v1",
    model: normalizeText(parsed?.model) || "gpt-4o-mini",
  };
}

export function persistAISettings(settings: AISettings) {
  writeJsonValue(aiSettingsStorageKey, settings);
}

export function hasUsableAISettings(settings: AISettings) {
  return Boolean(settings.apiKey.trim() && settings.baseUrl.trim() && settings.model.trim());
}

export function normalizeArrangement(value: unknown, index: number): ArrangementItem | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<ArrangementItem>;
  const title = normalizeText(raw.title);
  if (!title) return null;

  const status =
    raw.status === "pending" ||
    raw.status === "done" ||
    raw.status === "snoozed" ||
    raw.status === "scheduled"
      ? raw.status
      : "scheduled";
  const fallbackTime = Date.now() + index;
  const sourceRefs = Array.isArray(raw.sourceRefs)
    ? raw.sourceRefs
        .map((source) => {
          if (!source || typeof source !== "object") return null;
          const ref = source as ArrangementItem["sourceRefs"][number];
          const text = normalizeText(ref.text);
          if (!text) return null;
          return {
            type:
              ref.type === "sendToSelf" ||
              ref.type === "privateChat" ||
              ref.type === "groupChat" ||
              ref.type === "manual"
                ? ref.type
                : "quickNote",
            text,
            createdAt: normalizeTimestamp(ref.createdAt, fallbackTime),
            ...(normalizeText(ref.conversationLabel)
              ? { conversationLabel: normalizeText(ref.conversationLabel) }
              : {}),
            ...(normalizeText(ref.messageId) ? { messageId: normalizeText(ref.messageId) } : {}),
            ...(normalizeText(ref.conversationId)
              ? { conversationId: normalizeText(ref.conversationId) }
              : {}),
          };
        })
        .filter((source): source is ArrangementItem["sourceRefs"][number] =>
          Boolean(source)
        )
    : [];

  return {
    id: normalizeText(raw.id) || `arrangement-${index}`,
    title,
    timeText: normalizeText(raw.timeText),
    status,
    sourceRefs,
    createdAt: normalizeTimestamp(raw.createdAt, fallbackTime),
    updatedAt: normalizeTimestamp(raw.updatedAt, fallbackTime),
    ...(normalizeTimestamp(raw.dueAt, 0) > 0 ? { dueAt: normalizeTimestamp(raw.dueAt, fallbackTime) } : {}),
    ...(normalizeText(raw.mergeCandidateId)
      ? { mergeCandidateId: normalizeText(raw.mergeCandidateId) }
      : {}),
  };
}

export function getInitialArrangements() {
  const parsed = readJsonValue(arrangementsStorageKey);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map(normalizeArrangement)
    .filter((arrangement): arrangement is ArrangementItem => Boolean(arrangement));
}

export function persistArrangements(arrangements: ArrangementItem[]) {
  writeJsonValue(arrangementsStorageKey, arrangements);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(arrangementStorageEvent));
  }
}

import type {
  AISettings,
  ArrangementDetectionSource,
  ArrangementItem,
  ArrangementModelResponse,
} from "./types";

export type ArrangementContextMessage = {
  role: "self" | "other";
  name?: string;
  content: string;
};

export type DetectArrangementInput = {
  settings: AISettings;
  userName: string;
  source: ArrangementDetectionSource;
  contextMessages?: ArrangementContextMessage[];
  existingArrangements: ArrangementItem[];
};

export async function testModelConnection(settings: AISettings) {
  const response = await fetch("/api/test-model", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });
  const payload = (await response.json()) as { success: boolean; message: string };
  if (!response.ok || !payload.success) {
    throw new Error(payload.message || "连接失败，请检查 API Key、Base URL 或模型名称。");
  }
  return payload.message;
}

export async function detectArrangement(
  input: DetectArrangementInput
): Promise<ArrangementModelResponse> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apiKey: input.settings.apiKey,
      baseUrl: input.settings.baseUrl,
      model: input.settings.model,
      userName: input.userName,
      sourceType: input.source.type,
      message: input.source.text,
      contextMessages: input.contextMessages ?? [],
      existingArrangements: input.existingArrangements
        .filter((arrangement) => arrangement.status !== "done")
        .map((arrangement) => ({
          id: arrangement.id,
          title: arrangement.title,
          timeText: arrangement.timeText,
          status: arrangement.status,
        })),
    }),
  });

  const payload = (await response.json()) as ArrangementModelResponse & {
    message?: string;
  };
  if (!response.ok) {
    throw new Error(payload.message || "AI 识别失败，请稍后重试。");
  }
  return payload;
}

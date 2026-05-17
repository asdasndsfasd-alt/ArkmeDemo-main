export function normalizeModelJson(content) {
  const trimmed = String(content ?? "").trim();
  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) {
    throw new Error("模型没有返回严格 JSON");
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    throw new Error("模型没有返回可解析 JSON");
  }
}

export function buildArrangementPrompt({
  userName,
  sourceType,
  message,
  contextMessages = [],
  existingArrangements = [],
}) {
  const contextText =
    contextMessages.length > 0
      ? contextMessages
          .map((item, index) => {
            const speaker = item.role === "self" ? userName || "我" : item.name || "对方";
            return `${index + 1}. ${speaker}：${item.content}`;
          })
          .join("\n")
      : "无";
  const existingText =
    existingArrangements.length > 0
      ? existingArrangements
          .map(
            (item) =>
              `- id=${item.id}; title=${item.title}; timeText=${item.timeText || "无"}; status=${item.status}`
          )
          .join("\n")
      : "无";

  return `当前用户：${userName || "我"}
来源类型：${sourceType}
本次输入：${message}

最近上下文：
${contextText}

已有未完成安排：
${existingText}

判断规则：
1. 只识别和当前用户有关、未来需要落地执行的安排。
2. 群聊只识别当前用户需要执行或已经承诺的安排，不记录群内其他人的普通安排。
3. 私聊/群聊中如果对方提出请求，当前用户回复“好的”“可以”“我来”等承诺时，识别为当前用户安排。
4. 如果表达明确，status 返回 scheduled；如果表达不确定，status 返回 pending。
5. 若新安排和已有安排是同一件事，返回 mergeCandidateId 为已有安排 id。
6. title 必须简短生活化，不超过 12 个中文字。
7. timeText 保留原文时间表达，没有则为空字符串。
8. sourceText 保留触发安排的关键原文。
9. 只返回严格 JSON，不要 Markdown，不要解释。`;
}

export const arrangementSystemPrompt = `你是「即我」的安排识别助手。
你的任务是根据用户输入和上下文，判断其中是否包含需要记录的安排。
你必须返回严格 JSON，不要返回 Markdown，不要返回额外解释。

如果有安排，返回：
{
  "reply": "给用户的自然语言回复",
  "arrangement": {
    "hasArrangement": true,
    "title": "安排标题",
    "timeText": "时间文本",
    "status": "pending 或 scheduled",
    "sourceText": "用户原文或关键上下文",
    "mergeCandidateId": "可选，已有相似安排 id"
  }
}

如果没有安排，返回：
{
  "reply": "给用户的自然语言回复",
  "arrangement": {
    "hasArrangement": false
  }
}`;

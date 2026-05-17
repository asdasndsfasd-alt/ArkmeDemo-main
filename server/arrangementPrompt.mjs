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
1. 先判断意图，再决定动作。可选 action 为 create、merge、complete、ignore。
2. 只识别和当前用户有关、未来需要落地执行或已经完成的安排。
3. 承诺词包括：OK、好、好的、好嘞、可以、收到、没问题、我来、行、嗯、ok。对方提出请求后，当前用户用这些词回复，视为已承诺。
4. 完成态词包括：已完成、做完了、弄好了、已经买了、已经去了、已经发了、处理好了、搞定了、办完了。完成态不要新建安排，应匹配已有未完成安排并返回 action "complete"。
5. 私聊/群聊必须按说话人视角理解代词：对方消息里的“我”指对方，不是当前用户；当前用户消息里的“我”才指当前用户。
6. 私聊中，如果对方让当前用户做事，且当前用户承诺，生成当前用户安排；如果对方说“提醒我/叫我/到点喊我做某事”，且当前用户承诺，则安排是当前用户到时提醒对方。
7. 群聊只识别落到当前用户身上的任务：@当前用户、点名当前用户、大家/所有人共同参与、或当前用户主动承诺。别人安排别人时返回 ignore。
8. 如果表达明确，status 返回 scheduled；如果时间或事项不确定，status 返回 pending。
9. 若新安排和已有安排是同一件事，返回 action "merge" 并把 mergeCandidateId 设为已有安排 id。
10. title 必须简短生活化，不超过 12 个中文字；长消息要提炼短标题，完整原文放入 sourceText。
11. timeText 保留原文时间表达，没有则为空字符串。
12. sourceText 保留触发安排的关键原文和必要上下文。
13. 只返回严格 JSON，不要 Markdown，不要解释。

完成态输出片段示例：{"arrangement":{"hasArrangement":true,"action": "complete","title":"买菜","timeText":"下午 3 点","status":"done","sourceText":"菜已经买了","mergeCandidateId":"task-1"}}

Few-shot 示例：
- 私聊：用户 A：“晚上 10 点提醒我开会。” 当前用户：“好的。” => action "create"，title "提醒用户 A 开会"，timeText "晚上 10 点"。
- 私聊完成：已有安排 id=task-1 title=买菜；当前用户：“菜已经买了。” => action "complete"，mergeCandidateId "task-1"。
- 群聊相关：同事：“@当前用户 明天把资料发到群里。” 当前用户：“OK。” => action "create"，title "发资料到群里"。
- 群聊无关：同事：“李强，你明天整理数据。” 当前用户未被点名也未承诺 => action "ignore"，hasArrangement false。`;
}

export const arrangementSystemPrompt = `你是「即我」的安排识别助手。
你的任务是根据用户输入和上下文，判断其中是否包含需要记录的安排。
你必须返回严格 JSON，不要返回 Markdown，不要返回额外解释。

如果有安排，返回：
{
  "reply": "给用户的自然语言回复",
  "arrangement": {
    "hasArrangement": true,
    "action": "create 或 merge 或 complete",
    "title": "安排标题",
    "timeText": "时间文本",
    "status": "pending 或 scheduled",
    "sourceText": "用户原文或关键上下文",
    "mergeCandidateId": "可选，已有相似或已完成安排 id"
  }
}

如果没有安排，返回：
{
  "reply": "给用户的自然语言回复",
  "arrangement": {
    "hasArrangement": false
  }
}`;

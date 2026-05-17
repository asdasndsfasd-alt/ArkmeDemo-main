import { describe, expect, it } from "vitest";
import { buildArrangementPrompt, normalizeModelJson } from "./arrangementPrompt.mjs";

describe("arrangement API prompt helpers", () => {
  it("includes source context and existing arrangements in the prompt", () => {
    const prompt = buildArrangementPrompt({
      userName: "黄俊康",
      sourceType: "groupChat",
      message: "好的，我明天带早餐",
      contextMessages: [
        { role: "other", name: "产品经理", content: "明天来公司帮我带个早餐" },
      ],
      existingArrangements: [
        { id: "a1", title: "去医院", timeText: "后天", status: "scheduled" },
      ],
    });

    expect(prompt).toContain("黄俊康");
    expect(prompt).toContain("groupChat");
    expect(prompt).toContain("明天来公司帮我带个早餐");
    expect(prompt).toContain("去医院");
  });

  it("teaches the model to resolve private chat pronouns from the speaker perspective", () => {
    const prompt = buildArrangementPrompt({
      userName: "黄俊康",
      sourceType: "privateChat",
      message: "好的",
      contextMessages: [
        { role: "other", name: "用户 A", content: "晚上 10 点提醒我开会。" },
        { role: "self", name: "黄俊康", content: "好的" },
      ],
      existingArrangements: [],
    });

    expect(prompt).toContain("对方消息里的“我”指对方");
    expect(prompt).toContain("提醒用户 A 开会");
  });

  it("teaches commitment, completion, private chat, and group chat intent rules", () => {
    const prompt = buildArrangementPrompt({
      userName: "黄俊康",
      sourceType: "groupChat",
      message: "OK",
      contextMessages: [
        { role: "other", name: "同事", content: "@黄俊康 明天把资料发到群里" },
        { role: "self", name: "黄俊康", content: "OK" },
      ],
      existingArrangements: [
        { id: "task-1", title: "发资料", timeText: "明天", status: "scheduled" },
      ],
    });

    expect(prompt).toContain("OK、好、好的、好嘞、可以、收到、没问题、我来");
    expect(prompt).toContain("已完成、做完了、弄好了、已经买了、已经去了");
    expect(prompt).toContain("@当前用户");
    expect(prompt).toContain('"action": "complete"');
  });

  it("normalizes valid JSON and rejects markdown wrapped content", () => {
    expect(normalizeModelJson('{"reply":"好的","arrangement":{"hasArrangement":false}}')).toEqual({
      reply: "好的",
      arrangement: { hasArrangement: false },
    });

    expect(() =>
      normalizeModelJson('```json\n{"reply":"好的","arrangement":{"hasArrangement":false}}\n```')
    ).toThrow("模型没有返回严格 JSON");
  });
});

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

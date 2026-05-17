import express from "express";
import {
  arrangementSystemPrompt,
  buildArrangementPrompt,
  normalizeModelJson,
} from "./arrangementPrompt.mjs";

const app = express();
const port = Number(process.env.ARKME_API_PORT || 4174);

app.use(express.json({ limit: "1mb" }));

function normalizeBaseUrl(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

async function callChatCompletions({ apiKey, baseUrl, model, messages }) {
  const response = await fetch(`${normalizeBaseUrl(baseUrl)}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.2,
      response_format: { type: "json_object" },
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      payload?.error?.message || "连接失败，请检查 API Key、Base URL 或模型名称。";
    throw new Error(message);
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new Error("模型未返回有效内容。");
  }
  return content;
}

function requireSettings(body) {
  const apiKey = String(body?.apiKey || "").trim();
  const baseUrl = normalizeBaseUrl(body?.baseUrl);
  const model = String(body?.model || "").trim();
  if (!apiKey || !baseUrl || !model) {
    throw new Error("请先在「我的 - AI 模型设置」中配置 API Key。");
  }
  return { apiKey, baseUrl, model };
}

app.post("/api/test-model", async (req, res) => {
  try {
    const settings = requireSettings(req.body);
    await callChatCompletions({
      ...settings,
      messages: [
        {
          role: "system",
          content: "你只需要返回严格 JSON。",
        },
        {
          role: "user",
          content: '请返回 {"success": true}',
        },
      ],
    });
    res.json({ success: true, message: "连接成功，可以开始使用。" });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "连接失败，请检查 API Key、Base URL 或模型名称。",
    });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const settings = requireSettings(req.body);
    const userPrompt = buildArrangementPrompt({
      userName: req.body?.userName,
      sourceType: req.body?.sourceType,
      message: req.body?.message,
      contextMessages: Array.isArray(req.body?.contextMessages)
        ? req.body.contextMessages
        : [],
      existingArrangements: Array.isArray(req.body?.existingArrangements)
        ? req.body.existingArrangements
        : [],
    });
    const content = await callChatCompletions({
      ...settings,
      messages: [
        { role: "system", content: arrangementSystemPrompt },
        { role: "user", content: userPrompt },
      ],
    });
    res.json(normalizeModelJson(content));
  } catch (error) {
    res.status(400).json({
      reply: "我暂时没能整理安排。",
      arrangement: { hasArrangement: false },
      message: error instanceof Error ? error.message : "AI 识别失败，请稍后重试。",
    });
  }
});

app.listen(port, "127.0.0.1", () => {
  console.log(`Arkme API server listening on http://127.0.0.1:${port}`);
});

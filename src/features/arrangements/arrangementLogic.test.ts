import { describe, expect, it } from "vitest";
import {
  applyArrangementAction,
  archiveExpiredArrangements,
  computeArrangementBarState,
  formatArrangementTime,
  groupModuleArrangements,
  groupArrangements,
  parseArrangementResponse,
  resolveArrangementDueAt,
  selectDrawerArrangements,
  selectIntakeArrangements,
  updateArrangementDetails,
} from "./logic";
import type { ArrangementItem } from "./types";

const baseTime = new Date("2026-05-16T10:00:00+08:00").getTime();

function item(
  id: string,
  title: string,
  timeText: string,
  status: ArrangementItem["status"] = "scheduled"
): ArrangementItem {
  return {
    id,
    title,
    timeText,
    status,
    sourceRefs: [
      {
        type: "quickNote",
        text: `${timeText}${title}`,
        createdAt: baseTime,
      },
    ],
    createdAt: baseTime,
    updatedAt: baseTime,
  };
}

describe("arrangement domain logic", () => {
  it("groups arrangements into today, upcoming, pending, snoozed, and done", () => {
    const grouped = groupArrangements([
      item("1", "取快递", "今天下午"),
      item("2", "带早餐", "明天上午"),
      item("3", "确认体检", "后天", "pending"),
      item("4", "整理材料", "周末", "snoozed"),
      item("5", "交水电费", "今晚", "done"),
    ]);

    expect(grouped.today.map((entry) => entry.id)).toEqual(["1"]);
    expect(grouped.upcoming.map((entry) => entry.id)).toEqual(["2"]);
    expect(grouped.pending.map((entry) => entry.id)).toEqual(["3"]);
    expect(grouped.snoozed.map((entry) => entry.id)).toEqual(["4"]);
    expect(grouped.done.map((entry) => entry.id)).toEqual(["5"]);
  });

  it("updates arrangement status with card actions", () => {
    const pending = item("1", "取快递", "明天下午", "pending");

    expect(applyArrangementAction(pending, "confirm").status).toBe("scheduled");
    expect(applyArrangementAction(pending, "complete").status).toBe("done");
    expect(applyArrangementAction(pending, "restore").status).toBe("scheduled");
    expect(applyArrangementAction(pending, "snooze").status).toBe("snoozed");
  });

  it("selects recent intake arrangements before older scheduled items", () => {
    const oldScheduled = {
      ...item("old", "old task", "today morning", "scheduled"),
      createdAt: baseTime - 1000,
      updatedAt: baseTime - 1000,
    };
    const newScheduled = {
      ...item("new", "bring breakfast", "tomorrow morning", "scheduled"),
      createdAt: baseTime + 2000,
      updatedAt: baseTime + 2000,
    };
    const pending = {
      ...item("pending", "confirm material", "tonight", "pending"),
      createdAt: baseTime + 1000,
      updatedAt: baseTime + 1000,
    };

    expect(selectIntakeArrangements([oldScheduled, newScheduled, pending]).map((entry) => entry.id)).toEqual([
      "new",
      "pending",
      "old",
    ]);
  });

  it("computes low-pressure top bar text", () => {
    expect(computeArrangementBarState([])).toEqual({
      status: "empty",
      displayText: "有安排时，我会帮你收进这里",
    });

    expect(computeArrangementBarState([item("1", "取快递", "明天下午")], undefined, { now: baseTime })).toEqual({
      status: "active",
      displayText: "5月17日 15:00 · 取快递",
      activeArrangementId: "1",
    });

    expect(
      computeArrangementBarState([
        item("1", "取快递", "今天下午"),
        item("2", "带早餐", "明天上午"),
      ], undefined, { now: baseTime })
    ).toEqual({
      status: "active",
      displayText: "15:00 · 还有 5 小时 · 取快递",
      activeArrangementId: "1",
    });
  });

  it("shows today summary only during the summary window", () => {
    const entries = [
      item("today", "pick up package", "今天下午"),
      item("tomorrow", "bring breakfast", "明天早上"),
    ];

    expect(computeArrangementBarState(entries, undefined, { showTodaySummary: true, now: baseTime })).toEqual({
      status: "multiple",
      displayText: "今天 1 项安排",
    });

    expect(computeArrangementBarState(entries, undefined, { now: baseTime })).toEqual({
      status: "active",
      displayText: "15:00 · 还有 5 小时 · pick up package",
      activeArrangementId: "today",
    });
  });

  it("resolves relative time into a concrete timestamp and live display", () => {
    const now = new Date("2026-05-17T08:00:00+08:00").getTime();
    const dueAt = resolveArrangementDueAt("10 分钟后", now);

    expect(dueAt).toBe(new Date("2026-05-17T08:10:00+08:00").getTime());
    expect(formatArrangementTime({ ...item("1", "eat breakfast", "10 分钟后"), dueAt }, now)).toBe(
      "08:10 · 还有 10 分钟"
    );
    expect(formatArrangementTime({ ...item("1", "eat breakfast", "10 分钟后"), dueAt }, now + 8 * 60 * 1000)).toBe(
      "08:10 · 还有 2 分钟"
    );
  });

  it("resolves Chinese relative hour text into a concrete timestamp", () => {
    const now = new Date("2026-05-17T08:00:00+08:00").getTime();

    expect(resolveArrangementDueAt("一个小时后吃早饭", now)).toBe(
      new Date("2026-05-17T09:00:00+08:00").getTime()
    );
  });

  it("resolves explicit evening clock text as PM time", () => {
    const now = new Date("2026-05-17T08:00:00+08:00").getTime();

    expect(resolveArrangementDueAt("晚上10点提醒我去开周会", now)).toBe(
      new Date("2026-05-17T22:00:00+08:00").getTime()
    );
  });

  it("resolves explicit Chinese 点钟 evening text as PM time", () => {
    const now = new Date("2026-05-17T08:00:00+08:00").getTime();

    expect(resolveArrangementDueAt("今天晚上 10 点钟去洗漱", now)).toBe(
      new Date("2026-05-17T22:00:00+08:00").getTime()
    );
  });

  it("orders drawer arrangements by concrete time and hides expired items", () => {
    const now = new Date("2026-05-17T08:00:00+08:00").getTime();
    const expired = { ...item("old", "expired", "07:50"), dueAt: now - 10 * 60 * 1000 };
    const soon = { ...item("soon", "soon", "08:10"), dueAt: now + 10 * 60 * 1000 };
    const later = { ...item("later", "later", "09:00"), dueAt: now + 60 * 60 * 1000 };

    expect(selectDrawerArrangements([later, expired, soon], now).map((entry) => entry.id)).toEqual([
      "soon",
      "later",
    ]);
  });

  it("groups module arrangements with upcoming tasks first and expired tasks in snoozed", () => {
    const now = new Date("2026-05-17T08:00:00+08:00").getTime();
    const expired = {
      ...item("expired", "expired", "07:50", "scheduled"),
      dueAt: now - 10 * 60 * 1000,
    };
    const soon = {
      ...item("soon", "soon", "08:10", "scheduled"),
      dueAt: now + 10 * 60 * 1000,
    };
    const later = {
      ...item("later", "later", "09:00", "scheduled"),
      dueAt: now + 60 * 60 * 1000,
    };
    const noTime = item("no-time", "no-time", "", "scheduled");
    const pending = {
      ...item("pending", "pending", "08:20", "pending"),
      dueAt: now + 20 * 60 * 1000,
    };
    const done = item("done", "done", "08:30", "done");

    const grouped = groupModuleArrangements([noTime, expired, later, soon, pending, done], now);

    expect(grouped.recent.map((entry) => entry.id)).toEqual(["soon", "later", "no-time"]);
    expect(grouped.pending.map((entry) => entry.id)).toEqual(["pending"]);
    expect(grouped.snoozed.map((entry) => entry.id)).toEqual(["expired"]);
    expect(grouped.done.map((entry) => entry.id)).toEqual(["done"]);
  });

  it("archives expired pending and scheduled arrangements into snoozed", () => {
    const now = new Date("2026-05-17T08:00:00+08:00").getTime();
    const expiredScheduled = {
      ...item("expired-scheduled", "expired scheduled", "07:50", "scheduled"),
      dueAt: now - 10 * 60 * 1000,
    };
    const expiredPending = {
      ...item("expired-pending", "expired pending", "07:55", "pending"),
      dueAt: now - 5 * 60 * 1000,
    };
    const future = {
      ...item("future", "future", "08:10", "scheduled"),
      dueAt: now + 10 * 60 * 1000,
    };

    expect(
      archiveExpiredArrangements([expiredScheduled, expiredPending, future], now).map((entry) => [
        entry.id,
        entry.status,
      ])
    ).toEqual([
      ["expired-scheduled", "snoozed"],
      ["expired-pending", "snoozed"],
      ["future", "scheduled"],
    ]);
  });

  it("updates arrangement title, time, source and restores future snoozed items", () => {
    const now = new Date("2026-05-17T08:00:00+08:00").getTime();
    const future = now + 60 * 60 * 1000;
    const updated = updateArrangementDetails(
      item("1", "old title", "07:00", "snoozed"),
      {
        title: "new title",
        timeText: "09:00",
        dueAt: future,
        sourceLabel: "用户 A · 私聊",
        sourceText: "original message",
      },
      now
    );

    expect(updated.title).toBe("new title");
    expect(updated.timeText).toBe("09:00");
    expect(updated.dueAt).toBe(future);
    expect(updated.status).toBe("scheduled");
    expect(updated.sourceRefs[0]).toMatchObject({
      conversationLabel: "用户 A · 私聊",
      text: "original message",
    });
  });

  it("parses strict model JSON and rejects malformed replies", () => {
    const parsed = parseArrangementResponse(
      JSON.stringify({
        reply: "好的，已帮你记下。",
        arrangement: {
          hasArrangement: true,
          title: "取快递",
          timeText: "明天下午",
          status: "scheduled",
          sourceText: "明天下午提醒我去取快递",
          mergeCandidateId: "old-1",
        },
      })
    );

    expect(parsed.arrangement.hasArrangement).toBe(true);
    if (parsed.arrangement.hasArrangement) {
      expect(parsed.arrangement.title).toBe("取快递");
      expect(parsed.arrangement.mergeCandidateId).toBe("old-1");
    }

    expect(() => parseArrangementResponse("```json\n{}\n```")).toThrow(
      "模型没有返回严格 JSON"
    );
  });

  it("parses model completion actions for existing arrangements", () => {
    const parsed = parseArrangementResponse(
      JSON.stringify({
        reply: "已标记完成",
        arrangement: {
          hasArrangement: true,
          action: "complete",
          title: "提醒开会",
          timeText: "晚上 10 点",
          status: "done",
          sourceText: "用户 A 说会议已经开完了",
          mergeCandidateId: "meeting-1",
        },
      })
    );

    expect(parsed.arrangement.hasArrangement).toBe(true);
    if (parsed.arrangement.hasArrangement) {
      expect(parsed.arrangement.action).toBe("complete");
      expect(parsed.arrangement.status).toBe("done");
      expect(parsed.arrangement.mergeCandidateId).toBe("meeting-1");
    }
  });
});

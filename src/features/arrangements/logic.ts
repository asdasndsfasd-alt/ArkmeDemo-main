import type {
  ArrangementAction,
  ArrangementBarState,
  ArrangementEditInput,
  ArrangementGroups,
  ArrangementItem,
  ArrangementModuleGroups,
  ArrangementModelResponse,
  ArrangementSourceRef,
  ArrangementStatus,
} from "./types";

const emptyBarText = "有安排时，我会帮你收进这里";
const todayTokens = ["今天", "今晚", "上午", "下午", "晚上", "一会儿", "稍后"];
const futureTokens = ["明天", "后天", "周末", "下周", "过几天"];

function isTodayTimeText(timeText: string) {
  if (futureTokens.some((token) => timeText.includes(token))) {
    return false;
  }
  return todayTokens.some((token) => timeText.includes(token));
}

function byUpdatedDesc(a: ArrangementItem, b: ArrangementItem) {
  return b.updatedAt - a.updatedAt;
}

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function formatClock(timestamp: number) {
  const date = new Date(timestamp);
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function isSameLocalDate(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function parseChineseNumber(value: string) {
  const normalized = value.trim();
  const digit = Number(normalized);
  if (Number.isFinite(digit)) return digit;
  const numberByText: Record<string, number> = {
    一: 1,
    一个: 1,
    兩: 2,
    两: 2,
    二: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9,
    十: 10,
  };
  return numberByText[normalized];
}

export function resolveArrangementDueAt(timeText: string, baseTime = Date.now()): number | undefined {
  const text = timeText.trim();
  const minuteMatch = text.match(/(\d+|一个|一|两|二|三|四|五|六|七|八|九|十)\s*分钟后/);
  if (minuteMatch) return baseTime + parseChineseNumber(minuteMatch[1]) * 60 * 1000;

  const hourMatch = text.match(/(\d+|一个|一|两|二|三|四|五|六|七|八|九|十)\s*小时后/);
  if (hourMatch) return baseTime + parseChineseNumber(hourMatch[1]) * 60 * 60 * 1000;

  const base = new Date(baseTime);
  const due = new Date(baseTime);
  if (text.includes("明天")) due.setDate(base.getDate() + 1);
  if (text.includes("后天")) due.setDate(base.getDate() + 2);

  if (text.includes("早上") || text.includes("上午")) {
    due.setHours(8, 0, 0, 0);
  } else if (text.includes("中午")) {
    due.setHours(12, 0, 0, 0);
  } else if (text.includes("下午")) {
    due.setHours(15, 0, 0, 0);
  } else if (text.includes("晚上") || text.includes("今晚")) {
    due.setHours(20, 0, 0, 0);
  } else {
    const clockMatch = text.match(/(\d{1,2})[:：点](\d{1,2})?/);
    if (clockMatch) {
      due.setHours(Number(clockMatch[1]), Number(clockMatch[2] || 0), 0, 0);
    } else if (!text.includes("明天") && !text.includes("后天") && !text.includes("今天")) {
      return undefined;
    }
  }

  return due.getTime();
}

export function formatArrangementTime(item: ArrangementItem, now = Date.now()) {
  const dueAt = item.dueAt ?? resolveArrangementDueAt(item.timeText, item.createdAt);
  if (!dueAt) return item.timeText || "时间待确认";

  const due = new Date(dueAt);
  const current = new Date(now);
  const prefix = isSameLocalDate(due, current)
    ? formatClock(dueAt)
    : `${due.getMonth() + 1}月${due.getDate()}日 ${formatClock(dueAt)}`;
  const deltaMinutes = Math.ceil((dueAt - now) / 60000);
  if (deltaMinutes <= 0) return `${prefix} · 已过`;
  if (deltaMinutes < 60) return `${prefix} · 还有 ${deltaMinutes} 分钟`;
  const deltaHours = Math.ceil(deltaMinutes / 60);
  if (deltaHours < 24) return `${prefix} · 还有 ${deltaHours} 小时`;
  return prefix;
}

function getTimeRank(timeText: string) {
  if (timeText.includes("今天") || timeText.includes("今晚") || timeText.includes("稍后")) {
    return 0;
  }
  if (timeText.includes("明天")) return 1;
  if (timeText.includes("后天")) return 2;
  if (timeText.includes("周末")) return 3;
  if (timeText.includes("下周")) return 4;
  if (isTodayTimeText(timeText)) return 0;
  if (futureTokens.some((token) => timeText.includes(token))) return 5;
  return 6;
}

function byClosestArrangement(a: ArrangementItem, b: ArrangementItem) {
  const now = Date.now();
  const aDueAt = a.dueAt;
  const bDueAt = b.dueAt;
  if (aDueAt && bDueAt && aDueAt > now && bDueAt > now) return aDueAt - bDueAt;
  if (aDueAt && aDueAt > now) return -1;
  if (bDueAt && bDueAt > now) return 1;
  const rankDelta = getTimeRank(a.timeText) - getTimeRank(b.timeText);
  if (rankDelta !== 0) return rankDelta;
  return b.updatedAt - a.updatedAt;
}

function getArrangementDueAt(item: ArrangementItem) {
  return item.dueAt ?? resolveArrangementDueAt(item.timeText, item.createdAt);
}

function isExpiredArrangement(item: ArrangementItem, now: number) {
  const dueAt = getArrangementDueAt(item);
  return Boolean(dueAt && dueAt <= now);
}

function byModuleRecent() {
  return (a: ArrangementItem, b: ArrangementItem) => {
    const aDueAt = getArrangementDueAt(a);
    const bDueAt = getArrangementDueAt(b);
    if (aDueAt && bDueAt) return aDueAt - bDueAt;
    if (aDueAt) return -1;
    if (bDueAt) return 1;
    return b.updatedAt - a.updatedAt;
  };
}

export function groupArrangements(items: ArrangementItem[]): ArrangementGroups {
  const groups: ArrangementGroups = {
    today: [],
    upcoming: [],
    pending: [],
    snoozed: [],
    done: [],
  };

  items.forEach((item) => {
    if (item.status === "done") {
      groups.done.push(item);
      return;
    }

    if (item.status === "pending") {
      groups.pending.push(item);
      return;
    }

    if (item.status === "snoozed") {
      groups.snoozed.push(item);
      return;
    }

    const dueAt = item.dueAt;
    if (dueAt && isSameLocalDate(new Date(dueAt), new Date())) {
      groups.today.push(item);
      return;
    }

    if (isTodayTimeText(item.timeText)) {
      groups.today.push(item);
      return;
    }

    groups.upcoming.push(item);
  });

  return {
    today: groups.today.sort(byClosestArrangement),
    upcoming: groups.upcoming.sort(byClosestArrangement),
    pending: groups.pending.sort(byUpdatedDesc),
    snoozed: groups.snoozed.sort(byUpdatedDesc),
    done: groups.done.sort(byUpdatedDesc),
  };
}

export function groupModuleArrangements(
  items: ArrangementItem[],
  now = Date.now()
): ArrangementModuleGroups {
  const groups: ArrangementModuleGroups = {
    recent: [],
    pending: [],
    snoozed: [],
    done: [],
  };

  items.forEach((item) => {
    if (item.status === "done") {
      groups.done.push(item);
      return;
    }

    if (item.status === "snoozed" || isExpiredArrangement(item, now)) {
      groups.snoozed.push({ ...item, status: "snoozed" });
      return;
    }

    if (item.status === "pending") {
      groups.pending.push(item);
      return;
    }

    groups.recent.push(item);
  });

  return {
    recent: groups.recent.sort(byModuleRecent()),
    pending: groups.pending.sort(byModuleRecent()),
    snoozed: groups.snoozed.sort(byUpdatedDesc),
    done: groups.done.sort(byUpdatedDesc),
  };
}

export function archiveExpiredArrangements(
  items: ArrangementItem[],
  now = Date.now()
): ArrangementItem[] {
  return items.map((item) => {
    if (
      (item.status === "scheduled" || item.status === "pending") &&
      isExpiredArrangement(item, now)
    ) {
      return {
        ...item,
        status: "snoozed",
        updatedAt: now,
      };
    }
    return item;
  });
}

export function updateArrangementDetails(
  item: ArrangementItem,
  input: ArrangementEditInput,
  now = Date.now()
): ArrangementItem {
  const nextSource: ArrangementSourceRef = {
    ...(item.sourceRefs[0] ?? {
      type: "manual",
      text: input.sourceText,
      createdAt: item.createdAt,
    }),
    text: input.sourceText,
    conversationLabel: input.sourceLabel,
  };
  const futureDueAt = input.dueAt > now;
  const nextStatus =
    item.status === "snoozed" && futureDueAt ? "scheduled" : item.status;

  return {
    ...item,
    title: input.title.trim(),
    timeText: input.timeText.trim(),
    dueAt: input.dueAt,
    status: nextStatus,
    sourceRefs: [nextSource, ...item.sourceRefs.slice(1)],
    updatedAt: now,
  };
}

export function applyArrangementAction(
  item: ArrangementItem,
  action: ArrangementAction
): ArrangementItem {
  const nextStatusByAction: Record<ArrangementAction, ArrangementStatus> = {
    confirm: "scheduled",
    complete: "done",
    restore: "scheduled",
    snooze: "snoozed",
  };

  return {
    ...item,
    status: nextStatusByAction[action],
    updatedAt: Date.now(),
  };
}

export function selectIntakeArrangements(
  items: ArrangementItem[],
  limit = 5
): ArrangementItem[] {
  const activeItems = items.filter((item) => item.status !== "done");

  return [...activeItems]
    .sort((a, b) => {
      const freshDelta = b.updatedAt - a.updatedAt;
      if (freshDelta !== 0) return freshDelta;
      return b.createdAt - a.createdAt;
    })
    .slice(0, limit);
}

export function selectDrawerArrangements(
  items: ArrangementItem[],
  now = Date.now(),
  limit = 4
): ArrangementItem[] {
  return [...items]
    .filter((item) => item.status === "pending" || item.status === "scheduled")
    .map((item) => ({
      item,
      dueAt: item.dueAt,
    }))
    .filter(({ dueAt }) => !dueAt || dueAt > now)
    .sort((a, b) => {
      if (a.dueAt && b.dueAt) return a.dueAt - b.dueAt;
      if (a.dueAt) return -1;
      if (b.dueAt) return 1;
      return byClosestArrangement(a.item, b.item);
    })
    .slice(0, limit)
    .map(({ item, dueAt }) => (dueAt && !item.dueAt ? { ...item, dueAt } : item));
}

function _computeArrangementBarStateLegacy(
  items: ArrangementItem[],
  transientStatus?: "detecting" | "absorbing",
  _options: { showTodaySummary?: boolean } = {}
): ArrangementBarState {
  if (transientStatus === "detecting") {
    return { status: "detecting", displayText: "正在整理安排" };
  }

  if (transientStatus === "absorbing") {
    return { status: "absorbing", displayText: "已收进安排" };
  }

  const activeItems = items
    .filter((item) => item.status === "pending" || item.status === "scheduled")
    .sort(byClosestArrangement);

  if (activeItems.length === 0) {
    return { status: "empty", displayText: emptyBarText };
  }

  if (activeItems.length === 1) {
    const [active] = activeItems;
    return {
      status: "active",
      displayText: [active.timeText, active.title].filter(Boolean).join(" · "),
      activeArrangementId: active.id,
    };
  }

  const todayCount = activeItems.filter((item) => isTodayTimeText(item.timeText)).length;
  return {
    status: "multiple",
    displayText: todayCount > 0 ? `今天 ${todayCount} 项安排` : `近期 ${activeItems.length} 项安排`,
  };
}

void _computeArrangementBarStateLegacy;

export function computeArrangementBarState(
  items: ArrangementItem[],
  transientStatus?: "detecting" | "absorbing",
  options: { showTodaySummary?: boolean; now?: number } = {}
): ArrangementBarState {
  if (transientStatus === "detecting") {
    return { status: "detecting", displayText: "正在整理安排" };
  }

  if (transientStatus === "absorbing") {
    return { status: "absorbing", displayText: "已收进安排" };
  }

  const now = options.now ?? Date.now();
  const activeItems = selectDrawerArrangements(items, now, Number.MAX_SAFE_INTEGER);

  if (activeItems.length === 0) {
    return { status: "empty", displayText: emptyBarText };
  }

  const todayCount = activeItems.filter((item) => {
    const dueAt = item.dueAt ?? resolveArrangementDueAt(item.timeText, item.createdAt);
    return dueAt ? isSameLocalDate(new Date(dueAt), new Date(now)) : isTodayTimeText(item.timeText);
  }).length;
  if (options.showTodaySummary) {
    return {
      status: activeItems.length > 1 ? "multiple" : "active",
      displayText: `今天 ${todayCount} 项安排`,
      ...(activeItems.length === 1 ? { activeArrangementId: activeItems[0].id } : {}),
    };
  }

  const [rawActive] = activeItems;
  const active = { ...rawActive, timeText: formatArrangementTime(rawActive, now) };
  return {
    status: "active",
    displayText: [active.timeText, active.title].filter(Boolean).join(" · "),
    activeArrangementId: active.id,
  };
}

export function parseArrangementResponse(raw: string): ArrangementModelResponse {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) {
    throw new Error("模型没有返回严格 JSON");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error("模型没有返回可解析 JSON");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("模型返回结构无效");
  }

  const response = parsed as Partial<ArrangementModelResponse>;
  if (typeof response.reply !== "string") {
    throw new Error("模型返回缺少 reply");
  }

  const arrangement = response.arrangement;
  if (!arrangement || typeof arrangement !== "object") {
    throw new Error("模型返回缺少 arrangement");
  }

  if (arrangement.hasArrangement === false) {
    return {
      reply: response.reply,
      arrangement: { hasArrangement: false },
    };
  }

  if (arrangement.hasArrangement !== true) {
    throw new Error("模型返回缺少 hasArrangement");
  }

  const status = arrangement.status === "pending" ? "pending" : "scheduled";
  if (typeof arrangement.title !== "string" || !arrangement.title.trim()) {
    throw new Error("模型返回缺少 title");
  }

  return {
    reply: response.reply,
    arrangement: {
      hasArrangement: true,
      title: arrangement.title.trim().slice(0, 24),
      timeText: typeof arrangement.timeText === "string" ? arrangement.timeText.trim() : "",
      status,
      sourceText:
        typeof arrangement.sourceText === "string"
          ? arrangement.sourceText.trim()
          : arrangement.title.trim(),
      ...(typeof arrangement.mergeCandidateId === "string" &&
      arrangement.mergeCandidateId.trim()
        ? { mergeCandidateId: arrangement.mergeCandidateId.trim() }
        : {}),
    },
  };
}

export function createArrangementFromModel(
  modelResponse: ArrangementModelResponse,
  sourceRef: ArrangementSourceRef
): ArrangementItem {
  if (!modelResponse.arrangement.hasArrangement) {
    throw new Error("无安排结果不能创建安排");
  }

  const timestamp = Date.now();
  const dueAt = resolveArrangementDueAt(modelResponse.arrangement.timeText, timestamp);
  return {
    id: `arrangement-${timestamp}-${Math.random().toString(36).slice(2, 7)}`,
    title: modelResponse.arrangement.title,
    timeText: modelResponse.arrangement.timeText,
    status: modelResponse.arrangement.status,
    sourceRefs: [{ ...sourceRef, text: modelResponse.arrangement.sourceText }],
    createdAt: timestamp,
    updatedAt: timestamp,
    ...(dueAt ? { dueAt } : {}),
    ...(modelResponse.arrangement.mergeCandidateId
      ? { mergeCandidateId: modelResponse.arrangement.mergeCandidateId }
      : {}),
  };
}

export function mergeArrangementSource(
  target: ArrangementItem,
  incoming: ArrangementItem
): ArrangementItem {
  return {
    ...target,
    sourceRefs: [...target.sourceRefs, ...incoming.sourceRefs],
    updatedAt: Date.now(),
  };
}

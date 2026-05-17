import React from "react";
import {
  formatArrangementTime,
  groupModuleArrangements,
  resolveArrangementDueAt,
  selectDrawerArrangements,
} from "./logic";
import type { ArrangementBarState, ArrangementEditInput, ArrangementItem } from "./types";
import { cn } from "@/lib/utils";

export type ArrangementViewAction =
  | "confirm"
  | "complete"
  | "restore"
  | "snooze"
  | "delete";

export type ArrangementManualInput = {
  title: string;
  timeText: string;
  dueAt: number;
  sourceLabel: string;
  sourceText: string;
};

export function ArrangementTopBar({
  state,
  onClick,
}: {
  state: ArrangementBarState;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "arrangement-liquid-bar relative flex h-12 w-full items-center justify-center overflow-hidden rounded-[22px] border px-4 text-[14px] leading-5 transition active:scale-[0.99]",
        "border-white/75 bg-white/55 text-text shadow-[0_14px_42px_rgba(9,92,56,0.14),inset_0_1px_0_rgba(255,255,255,0.86)] backdrop-blur-2xl",
        state.status === "detecting" || state.status === "absorbing"
          ? "arrangement-liquid-bar-active"
          : ""
      )}
    >
      <span className="arrangement-liquid-orb" />
      <span className="arrangement-liquid-sheen" />
      <span className="relative z-10 truncate font-medium">{state.displayText}</span>
    </button>
  );
}

export function ArrangementIntakeFlow() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[92px] z-30 h-[420px] overflow-hidden">
      <svg
        className="absolute left-0 top-0 h-full w-full"
        viewBox="0 0 360 420"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 94 392 C 132 310, 166 250, 194 178 C 214 124, 204 62, 238 12"
          className="arrangement-intake-thread-glow"
        />
        <path
          d="M 94 392 C 132 310, 166 250, 194 178 C 214 124, 204 62, 238 12"
          className="arrangement-intake-thread"
        />
      </svg>
      <span className="arrangement-intake-particle arrangement-intake-particle-a" />
      <span className="arrangement-intake-particle arrangement-intake-particle-b" />
    </div>
  );
}

export function TopArrangementDrawer({
  open,
  arrangements,
  now,
  onClose,
  onAction,
  onCreateManual,
}: {
  open: boolean;
  arrangements: ArrangementItem[];
  now: number;
  onClose: () => void;
  onAction: (item: ArrangementItem, action: ArrangementViewAction) => void;
  onCreateManual: (input: ArrangementManualInput) => void;
}) {
  if (!open) return null;
  const drawerItems = selectDrawerArrangements(arrangements, now, 4);

  return (
    <div className="absolute inset-0 z-20">
      <button
        type="button"
        className="absolute inset-0 bg-white/35 backdrop-blur-[1px]"
        aria-label="收起安排抽屉"
        onClick={onClose}
      />
      <section className="absolute inset-x-0 top-[68px] max-h-[34vh] overflow-hidden rounded-b-[26px] border-b border-white/70 bg-white/70 px-3 pb-3 pt-2 shadow-[0_22px_42px_rgba(15,66,44,0.16)] backdrop-blur-2xl">
        <div className="mb-2 flex items-center justify-end px-1">
          <button
            type="button"
            className="rounded-full px-2 py-1 text-[12px] text-text-tertiary active:scale-[0.96]"
            onClick={onClose}
          >
            收起
          </button>
        </div>
        <div className="max-h-[calc(34vh-50px)] space-y-2 overflow-y-auto pr-1">
          {drawerItems.length > 0 ? (
            drawerItems.map((item) => (
              <ArrangementIntakeCard
                key={item.id}
                arrangement={item}
                now={now}
                onAction={onAction}
              />
            ))
          ) : (
            <p className="rounded-[22px] border border-white/70 bg-white/55 px-4 py-3 text-[13px] text-text-tertiary">
              近期没有待处理安排
            </p>
          )}
          <ManualArrangementForm compact onCreate={onCreateManual} />
        </div>
      </section>
    </div>
  );
}

function ArrangementIntakeCard({
  arrangement,
  now,
  onAction,
}: {
  arrangement: ArrangementItem;
  now: number;
  onAction: (item: ArrangementItem, action: ArrangementViewAction) => void;
}) {
  const [dragX, setDragX] = React.useState(0);
  const startXRef = React.useRef<number | null>(null);
  const source = arrangement.sourceRefs[0];

  const finishDrag = () => {
    if (dragX < -76) onAction(arrangement, "delete");
    setDragX(0);
    startXRef.current = null;
  };

  return (
    <article
      className="relative overflow-hidden rounded-[22px] border border-white/80 bg-white/62 shadow-[0_10px_26px_rgba(15,66,44,0.08)]"
      onPointerDown={(event) => {
        startXRef.current = event.clientX;
      }}
      onPointerMove={(event) => {
        if (startXRef.current === null) return;
        setDragX(Math.max(-112, Math.min(0, event.clientX - startXRef.current)));
      }}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
    >
      <div className="absolute inset-y-0 right-0 w-24 bg-[linear-gradient(90deg,rgba(255,255,255,0),rgba(255,112,112,0.2))]" />
      <div
        className="relative z-10 flex min-h-12 items-center gap-2 rounded-[22px] bg-white/72 px-3 py-2 transition-transform"
        style={{ transform: `translateX(${dragX}px)` }}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold leading-5 text-text">
            {arrangement.title}
          </p>
          <p className="mt-0.5 truncate text-[12px] leading-4 text-text-tertiary">
            {formatArrangementTime(arrangement, now)}
            {source?.conversationLabel ? ` · ${source.conversationLabel}` : ""}
          </p>
        </div>
        <div className="ml-1 flex shrink-0 items-center gap-1">
          <button
            type="button"
            className="rounded-full border border-primary/35 px-2.5 py-1 text-[12px] font-medium text-primary active:scale-[0.96]"
            onClick={() => onAction(arrangement, "snooze")}
          >
            以后再说
          </button>
          <button
            type="button"
            className="rounded-full bg-primary px-2.5 py-1 text-[12px] font-medium text-white active:scale-[0.96]"
            onClick={() => onAction(arrangement, "complete")}
          >
            已完成
          </button>
        </div>
      </div>
    </article>
  );
}

export function ArrangementsPage({
  arrangements,
  now,
  onBack,
  onAction,
  onCreateManual,
  onUpdate,
}: {
  arrangements: ArrangementItem[];
  now: number;
  onBack: () => void;
  onAction: (item: ArrangementItem, action: ArrangementViewAction) => void;
  onCreateManual: (input: ArrangementManualInput) => void;
  onUpdate: (item: ArrangementItem, input: ArrangementEditInput) => void;
}) {
  const groups = groupModuleArrangements(arrangements, now);
  const [editingArrangement, setEditingArrangement] =
    React.useState<ArrangementItem | null>(null);

  if (editingArrangement) {
    return (
      <ArrangementEditScreen
        arrangement={editingArrangement}
        onBack={() => setEditingArrangement(null)}
        onSave={(input) => {
          onUpdate(editingArrangement, input);
          setEditingArrangement(null);
        }}
      />
    );
  }

  return (
    <div className="flex h-full flex-col bg-bg">
      <header className="flex h-14 shrink-0 items-center justify-between bg-bg px-4">
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full text-text active:scale-[0.96]"
          onClick={onBack}
          aria-label="返回"
        >
          <ChevronLeftIcon />
        </button>
        <h1 className="text-[18px] font-semibold text-text">安排</h1>
        <span className="h-10 w-10" />
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto px-3 pb-5">
        <section className="pb-3 pt-1">
          <h2 className="text-[22px] font-semibold leading-8 text-text">安排</h2>
          <p className="mt-1 text-[13px] leading-5 text-text-tertiary">
            诸事有序，日常从容。
          </p>
        </section>
        <ManualArrangementForm onCreate={onCreateManual} />
        <ArrangementSection title="最近待完成" items={groups.recent} now={now} onAction={onAction} onEdit={setEditingArrangement} />
        <ArrangementSection title="待确认" items={groups.pending} now={now} onAction={onAction} onEdit={setEditingArrangement} />
        <ArrangementSection title="以后再说" items={groups.snoozed} now={now} onAction={onAction} onEdit={setEditingArrangement} />
        <ArrangementSection title="已完成" items={groups.done} now={now} onAction={onAction} onEdit={setEditingArrangement} />
      </main>
    </div>
  );
}

function ArrangementSection({
  title,
  items,
  now,
  onAction,
  onEdit,
}: {
  title: string;
  items: ArrangementItem[];
  now: number;
  onAction: (item: ArrangementItem, action: ArrangementViewAction) => void;
  onEdit: (item: ArrangementItem) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section className="mt-4">
      <h3 className="px-1 text-[13px] font-semibold leading-5 text-text-tertiary">
        {title}
      </h3>
      <div className="mt-2 space-y-2">
        {items.map((item) => (
          <ArrangementCard key={item.id} arrangement={item} now={now} onAction={onAction} onEdit={onEdit} />
        ))}
      </div>
    </section>
  );
}

function ArrangementCard({
  arrangement,
  now,
  onAction,
  onEdit,
}: {
  arrangement: ArrangementItem;
  now: number;
  onAction: (item: ArrangementItem, action: ArrangementViewAction) => void;
  onEdit: (item: ArrangementItem) => void;
}) {
  const sourceSummary = getArrangementSourceSummary(arrangement);

  return (
    <article
      className="rounded-[18px] border border-border-light bg-surface px-3 py-3 text-left shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
      role="button"
      tabIndex={0}
      onClick={() => onEdit(arrangement)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onEdit(arrangement);
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[16px] font-semibold leading-6 text-text">
            {arrangement.title}
          </p>
          <p className="mt-1 text-[13px] leading-5 text-text-tertiary">
            {formatArrangementTime(arrangement, now)}
          </p>
          <p className="mt-0.5 line-clamp-1 text-[12px] leading-4 text-text-tertiary">
            {sourceSummary}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-[12px] font-medium text-primary">
          {getStatusLabel(arrangement.status)}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {arrangement.status === "pending" && (
          <SmallActionButton onClick={(event) => {
            event.stopPropagation();
            onAction(arrangement, "confirm");
          }}>
            确认
          </SmallActionButton>
        )}
        {arrangement.status !== "done" && (
          <SmallActionButton onClick={(event) => {
            event.stopPropagation();
            onAction(arrangement, "complete");
          }}>
            已完成
          </SmallActionButton>
        )}
        {arrangement.status !== "snoozed" && arrangement.status !== "done" && (
          <SmallActionButton onClick={(event) => {
            event.stopPropagation();
            onAction(arrangement, "snooze");
          }}>
            以后再说
          </SmallActionButton>
        )}
        {arrangement.status === "done" || arrangement.status === "snoozed" ? (
          <SmallActionButton onClick={(event) => {
            event.stopPropagation();
            onAction(arrangement, "restore");
          }}>
            恢复
          </SmallActionButton>
        ) : null}
        <SmallActionButton muted onClick={(event) => {
          event.stopPropagation();
          onAction(arrangement, "delete");
        }}>
          删除
        </SmallActionButton>
      </div>
    </article>
  );
}

function SmallActionButton({
  children,
  muted,
  onClick,
}: {
  children: React.ReactNode;
  muted?: boolean;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        "rounded-full border px-3 py-1.5 text-[12px] font-medium active:scale-[0.96]",
        muted
          ? "border-border-light text-text-tertiary"
          : "border-primary/35 text-primary"
      )}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function ManualArrangementForm({
  compact,
  onCreate,
}: {
  compact?: boolean;
  onCreate: (input: ArrangementManualInput) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [sourceText, setSourceText] = React.useState("");
  const [dateValue, setDateValue] = React.useState(() => toLocalInputValue(Date.now() + 3600000));

  if (!open) {
    return (
      <button
        type="button"
        className={cn(
          "flex w-full items-center rounded-[22px] border border-white/70 bg-white/50 px-4 text-left text-text-tertiary active:scale-[0.99]",
          compact ? "h-11 text-[14px]" : "mt-3 h-12 text-[15px]"
        )}
        onClick={() => setOpen(true)}
      >
        ▸ 手动补一条
      </button>
    );
  }

  const submit = () => {
    const normalizedTitle = title.trim();
    const dueAt = parseLocalInputValue(dateValue);
    if (!normalizedTitle || !dueAt) return;
    onCreate({
      title: normalizedTitle,
      timeText: formatManualTime(dueAt),
      dueAt,
      sourceLabel: "手动创建",
      sourceText: sourceText.trim() || normalizedTitle,
    });
    setTitle("");
    setSourceText("");
    setDateValue(toLocalInputValue(Date.now() + 3600000));
    setOpen(false);
  };

  return (
    <section className={cn("rounded-[22px] bg-white/62 p-3", compact ? "" : "mt-3")}>
      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="安排标题"
        className="h-11 w-full rounded-[16px] border border-transparent bg-white/76 px-3 text-[15px] outline-none focus:border-primary/40"
      />
      <DateTimeNumberPicker value={dateValue} onChange={setDateValue} />
      <input
        value={sourceText}
        onChange={(event) => setSourceText(event.target.value)}
        placeholder="来源原文，可留空"
        className="mt-2 h-10 w-full rounded-[14px] border border-transparent bg-white/70 px-3 text-[13px] outline-none focus:border-primary/40"
      />
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          className="rounded-full px-3 py-1.5 text-[13px] text-text-tertiary"
          onClick={() => setOpen(false)}
        >
          取消
        </button>
        <button
          type="button"
          className="rounded-full bg-primary px-4 py-1.5 text-[13px] font-medium text-white disabled:opacity-40"
          disabled={!title.trim()}
          onClick={submit}
        >
          保存
        </button>
      </div>
    </section>
  );
}

function DateTimeNumberPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const parts = parseLocalInputParts(value);
  const setPart = (key: keyof typeof parts, nextValue: number) => {
    const next = { ...parts, [key]: nextValue };
    const daysInMonth = new Date(next.year, next.month, 0).getDate();
    next.day = Math.min(next.day, daysInMonth);
    onChange(composeLocalInputValue(next));
  };

  return (
    <div className="mt-2">
      <button
        type="button"
        className="flex h-10 w-full items-center justify-between rounded-[14px] border border-transparent bg-white/70 px-3 text-left text-[13px] text-text transition focus:border-primary/40 active:scale-[0.99]"
        onClick={() => setExpanded((current) => !current)}
      >
        <span className="text-text-tertiary">选择日期和时间</span>
        <span className="font-medium text-text">{formatPickerPreview(parts)}</span>
      </button>
      {expanded && (
        <div className="mt-2 rounded-[18px] border border-primary/18 bg-[rgba(236,255,245,0.62)] p-2">
          <div className="grid min-w-0 grid-cols-3 gap-2">
            <NumberField label="年" min={2020} max={2035} value={parts.year} onChange={(next) => setPart("year", next)} />
            <NumberField label="月" min={1} max={12} value={parts.month} onChange={(next) => setPart("month", next)} />
            <NumberField label="日" min={1} max={31} value={parts.day} onChange={(next) => setPart("day", next)} />
          </div>
          <div className="mt-2 grid min-w-0 grid-cols-2 gap-2">
            <NumberField label="时" min={0} max={23} value={parts.hour} onChange={(next) => setPart("hour", next)} />
            <NumberField label="分" min={0} max={59} value={parts.minute} onChange={(next) => setPart("minute", next)} />
          </div>
        </div>
      )}
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block min-w-0 rounded-[14px] border border-primary/20 bg-white/82 px-2 py-1.5 focus-within:border-primary">
      <span className="block text-[12px] leading-4 text-primary">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (!Number.isFinite(next)) return;
          onChange(Math.min(max, Math.max(min, next)));
        }}
        className="mt-0.5 w-full min-w-0 bg-transparent text-center text-[16px] font-semibold text-text outline-none"
      />
    </label>
  );
}

function ArrangementEditScreen({
  arrangement,
  onBack,
  onSave,
}: {
  arrangement: ArrangementItem;
  onBack: () => void;
  onSave: (input: ArrangementEditInput) => void;
}) {
  const source = arrangement.sourceRefs[0];
  const initialDueAt =
    arrangement.dueAt ?? resolveArrangementDueAt(arrangement.timeText, arrangement.createdAt) ?? Date.now() + 3600000;
  const [title, setTitle] = React.useState(arrangement.title);
  const [dateValue, setDateValue] = React.useState(() => toLocalInputValue(initialDueAt));
  const [sourceLabel, setSourceLabel] = React.useState(source?.conversationLabel || "手动创建");
  const [sourceText, setSourceText] = React.useState(source?.text || arrangement.title);

  const save = () => {
    const normalizedTitle = title.trim();
    const dueAt = parseLocalInputValue(dateValue);
    if (!normalizedTitle || !dueAt) return;
    onSave({
      title: normalizedTitle,
      timeText: formatManualTime(dueAt),
      dueAt,
      sourceLabel: sourceLabel.trim() || "手动创建",
      sourceText: sourceText.trim() || normalizedTitle,
    });
  };

  return (
    <div className="flex h-full flex-col bg-bg">
      <header className="flex h-14 shrink-0 items-center justify-between bg-bg px-4">
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full text-text active:scale-[0.96]"
          onClick={onBack}
          aria-label="返回"
        >
          <ChevronLeftIcon />
        </button>
        <h1 className="text-[18px] font-semibold text-text">编辑安排</h1>
        <button
          type="button"
          className="rounded-full bg-primary px-3 py-1.5 text-[13px] font-medium text-white disabled:opacity-40"
          disabled={!title.trim()}
          onClick={save}
        >
          保存
        </button>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-3">
        <section className="rounded-[22px] bg-surface p-4 shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
          <label className="block">
            <span className="text-[13px] font-medium leading-5 text-text-tertiary">主题</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-1 h-12 w-full rounded-[16px] border border-border-light bg-bg px-3 text-[16px] font-medium text-text outline-none focus:border-primary/50"
            />
          </label>
          <DateTimeNumberPicker value={dateValue} onChange={setDateValue} />
          <label className="mt-3 block">
            <span className="text-[13px] font-medium leading-5 text-text-tertiary">来源</span>
            <input
              value={sourceLabel}
              onChange={(event) => setSourceLabel(event.target.value)}
              placeholder="用户 A · 私聊"
              className="mt-1 h-11 w-full rounded-[16px] border border-border-light bg-bg px-3 text-[14px] text-text outline-none focus:border-primary/50"
            />
          </label>
          <label className="mt-3 block">
            <span className="text-[13px] font-medium leading-5 text-text-tertiary">来源原文</span>
            <textarea
              value={sourceText}
              onChange={(event) => setSourceText(event.target.value)}
              rows={4}
              className="mt-1 w-full resize-none rounded-[16px] border border-border-light bg-bg px-3 py-2 text-[14px] leading-5 text-text outline-none focus:border-primary/50"
            />
          </label>
        </section>
      </main>
    </div>
  );
}

export function ArrangementCalendarScreen({
  arrangements,
  now,
  onBack,
}: {
  arrangements: ArrangementItem[];
  now: number;
  onBack: () => void;
}) {
  const [cursor, setCursor] = React.useState(() => new Date(now));
  const [selectedDay, setSelectedDay] = React.useState(() => startOfDay(new Date(now)).getTime());
  const monthDays = buildMonthDays(cursor);
  const selectedItems = arrangements
    .filter((item) => {
      const dueAt = item.dueAt ?? resolveArrangementDueAt(item.timeText, item.createdAt);
      return dueAt && startOfDay(new Date(dueAt)).getTime() === selectedDay;
    })
    .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));

  return (
    <div className="flex h-full flex-col bg-bg">
      <header className="flex h-14 shrink-0 items-center justify-between bg-bg px-4">
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full text-text active:scale-[0.96]"
          onClick={onBack}
          aria-label="返回"
        >
          <ChevronLeftIcon />
        </button>
        <h1 className="text-[18px] font-semibold text-text">日历</h1>
        <span className="h-10 w-10" />
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-5">
        <section className="rounded-[24px] bg-surface p-3 shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
          <div className="flex items-center justify-between">
            <button
              type="button"
              className="rounded-full px-3 py-1.5 text-[14px] font-semibold text-text"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            >
              上月
            </button>
            <p className="text-[16px] font-semibold text-text">
              {cursor.getFullYear()}年{cursor.getMonth() + 1}月
            </p>
            <button
              type="button"
              className="rounded-full px-3 py-1.5 text-[14px] font-semibold text-text"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            >
              下月
            </button>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[12px] text-text-tertiary">
            {["一", "二", "三", "四", "五", "六", "日"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1">
            {monthDays.map((day) => {
              const key = startOfDay(day.date).getTime();
              const count = arrangements.filter((item) => {
                const dueAt = item.dueAt ?? resolveArrangementDueAt(item.timeText, item.createdAt);
                return dueAt && startOfDay(new Date(dueAt)).getTime() === key;
              }).length;
              const selected = key === selectedDay;
              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => setSelectedDay(key)}
                  className={cn(
                    "relative flex aspect-square items-center justify-center rounded-[14px] text-[14px] transition active:scale-[0.96]",
                    day.inMonth ? "text-text" : "text-text-disabled",
                    selected ? "bg-primary text-white shadow-[0_8px_20px_rgba(0,196,96,0.24)]" : "bg-transparent"
                  )}
                >
                  {day.date.getDate()}
                  {count > 0 && (
                    <span className={cn("absolute bottom-1 h-1 w-1 rounded-full", selected ? "bg-white" : "bg-primary")} />
                  )}
                </button>
              );
            })}
          </div>
        </section>
        <section className="mt-4">
          <h2 className="px-1 text-[15px] font-semibold leading-6 text-text">
            {formatCalendarDate(selectedDay)}
          </h2>
          <div className="mt-2 space-y-2">
            {selectedItems.length > 0 ? (
              selectedItems.map((item) => (
                <div key={item.id} className="flex min-h-12 items-center rounded-[18px] bg-surface px-3">
                  <p className="min-w-0 flex-1 truncate text-[15px] font-medium text-text">
                    {item.title}
                  </p>
                  <span className="ml-3 shrink-0 text-[13px] text-primary">
                    {formatArrangementTime(item, now).split(" · ")[0]}
                  </span>
                </div>
              ))
            ) : (
              <p className="rounded-[18px] bg-surface px-3 py-4 text-[13px] text-text-tertiary">
                这一天没有安排
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function getStatusLabel(status: ArrangementItem["status"]) {
  if (status === "pending") return "待确认";
  if (status === "done") return "已完成";
  if (status === "snoozed") return "以后再说";
  return "已安排";
}

function getArrangementSourceSummary(arrangement: ArrangementItem) {
  const source = arrangement.sourceRefs[0];
  if (!source) return "来自：未知来源";
  const typeLabelBySource = {
    quickNote: "快记",
    sendToSelf: "发给自己",
    privateChat: "私聊",
    groupChat: "群聊",
    manual: "手动创建",
  } satisfies Record<ArrangementItem["sourceRefs"][number]["type"], string>;
  const label = source.conversationLabel || typeLabelBySource[source.type];
  return `来自：${label} · ${typeLabelBySource[source.type]}`;
}

function toLocalInputValue(timestamp: number) {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function parseLocalInputParts(value: string) {
  const fallback = new Date(Date.now() + 3600000);
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!match) {
    return {
      year: fallback.getFullYear(),
      month: fallback.getMonth() + 1,
      day: fallback.getDate(),
      hour: fallback.getHours(),
      minute: fallback.getMinutes(),
    };
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
  };
}

function composeLocalInputValue(parts: ReturnType<typeof parseLocalInputParts>) {
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}T${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

function formatPickerPreview(parts: ReturnType<typeof parseLocalInputParts>) {
  return `${parts.year}/${pad2(parts.month)}/${pad2(parts.day)} ${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

function parseLocalInputValue(value: string) {
  const parts = parseLocalInputParts(value);
  const timestamp = new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute).getTime();
  return Number.isFinite(timestamp) ? timestamp : undefined;
}

function formatManualTime(timestamp: number) {
  const date = new Date(timestamp);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function buildMonthDays(cursor: Date) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - mondayOffset);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return { date, inMonth: date.getMonth() === cursor.getMonth() };
  });
}

function formatCalendarDate(timestamp: number) {
  const date = new Date(timestamp);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

function ChevronLeftIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

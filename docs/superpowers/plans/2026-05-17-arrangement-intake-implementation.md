# Arrangement Intake Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the approved AI arrangement intake design: liquid glass top bar, subtle message-to-bar intake animation, and an upper drawer that behaves like an intake inbox rather than a duplicate of the full arrangement page.

**Architecture:** Keep the current React/Vite single-page structure and local arrangement data contract. Add focused arrangement UI helpers under `src/features/arrangements/`, then update `src/pages/Home.tsx` to use a dedicated intake drawer and a lightweight extraction animation layer.

**Tech Stack:** React, TypeScript, Vite, Tailwind CSS utility classes, Vitest.

---

## File Structure

- Modify: `src/features/arrangements/logic.ts`
  - Add small pure helpers for intake drawer selection and source labels.
- Modify: `src/features/arrangements/arrangementLogic.test.ts`
  - Add coverage for intake item ordering and top bar transient wording.
- Modify: `src/pages/Home.tsx`
  - Add intake animation trigger state.
  - Restyle `ArrangementTopBar`.
  - Replace `TopArrangementDrawer` internals with dedicated intake inbox content.
  - Keep full `ArrangementsPage` using `ArrangementPanelContent`.
- No data model changes.

Because this workspace currently has no `HEAD` commit and most files are untracked, do not create commits during execution unless the repository baseline is initialized first. Use verification checkpoints instead.

---

### Task 1: Add Intake Selection Logic

**Files:**
- Modify: `src/features/arrangements/logic.ts`
- Test: `src/features/arrangements/arrangementLogic.test.ts`

- [ ] **Step 1: Add failing tests for intake ordering**

Append this test inside `describe("arrangement domain logic", () => { ... })` in `src/features/arrangements/arrangementLogic.test.ts`:

```ts
it("selects recent intake arrangements before older scheduled items", () => {
  const oldScheduled = {
    ...item("old", "旧安排", "今天上午", "scheduled"),
    createdAt: baseTime - 1000,
    updatedAt: baseTime - 1000,
  };
  const newScheduled = {
    ...item("new", "带早餐", "明天上午", "scheduled"),
    createdAt: baseTime + 2000,
    updatedAt: baseTime + 2000,
  };
  const pending = {
    ...item("pending", "确认材料", "今晚", "pending"),
    createdAt: baseTime + 1000,
    updatedAt: baseTime + 1000,
  };

  expect(selectIntakeArrangements([oldScheduled, newScheduled, pending]).map((entry) => entry.id)).toEqual([
    "new",
    "pending",
    "old",
  ]);
});
```

Update the import at the top:

```ts
import {
  applyArrangementAction,
  computeArrangementBarState,
  groupArrangements,
  parseArrangementResponse,
  selectIntakeArrangements,
} from "./logic";
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run:

```bash
pnpm test src/features/arrangements/arrangementLogic.test.ts
```

Expected: FAIL because `selectIntakeArrangements` is not exported.

- [ ] **Step 3: Implement `selectIntakeArrangements`**

Add this helper to `src/features/arrangements/logic.ts`:

```ts
export function selectIntakeArrangements(items: ArrangementItem[], limit = 5): ArrangementItem[] {
  const statusRank: Record<ArrangementItem["status"], number> = {
    scheduled: 1,
    pending: 0,
    snoozed: 2,
    done: 3,
  };

  return [...items]
    .sort((a, b) => {
      const statusDelta = statusRank[a.status] - statusRank[b.status];
      if (statusDelta !== 0) return statusDelta;
      return b.updatedAt - a.updatedAt;
    })
    .slice(0, limit);
}
```

- [ ] **Step 4: Run the focused test and verify it passes**

Run:

```bash
pnpm test src/features/arrangements/arrangementLogic.test.ts
```

Expected: PASS for all arrangement logic tests.

---

### Task 2: Add a Subtle Intake Animation State

**Files:**
- Modify: `src/pages/Home.tsx`

- [ ] **Step 1: Add local animation state**

Near the existing arrangement state declarations in `Home.tsx`, add:

```ts
const [showArrangementIntakeFlow, setShowArrangementIntakeFlow] = React.useState(false);
```

- [ ] **Step 2: Trigger the state on successful detection**

In `runArrangementDetection`, after:

```ts
setArrangementTransientStatus("absorbing");
```

add:

```ts
setShowArrangementIntakeFlow(true);
window.setTimeout(() => setShowArrangementIntakeFlow(false), 1500);
```

- [ ] **Step 3: Render the animation layer near the home top area**

Find the home layout area where `ArrangementTopBar` is rendered. Immediately after it, render:

```tsx
{showArrangementIntakeFlow && <ArrangementIntakeFlow />}
```

- [ ] **Step 4: Add `ArrangementIntakeFlow` component**

Add this component near `ArrangementTopBar` in `Home.tsx`:

```tsx
function ArrangementIntakeFlow() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[92px] z-30 h-[420px] overflow-hidden">
      <svg
        className="absolute left-0 top-0 h-full w-full"
        viewBox="0 0 360 420"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 92 390 C 128 310, 168 248, 196 176 C 218 118, 204 64, 238 12"
          className="arrangement-intake-thread-glow"
        />
        <path
          d="M 92 390 C 128 310, 168 248, 196 176 C 218 118, 204 64, 238 12"
          className="arrangement-intake-thread"
        />
      </svg>
      <span className="arrangement-intake-particle arrangement-intake-particle-a" />
      <span className="arrangement-intake-particle arrangement-intake-particle-b" />
    </div>
  );
}
```

- [ ] **Step 5: Add CSS classes**

Add these styles to the existing global CSS file used by the project, `src/index.css`:

```css
.arrangement-intake-thread,
.arrangement-intake-thread-glow {
  fill: none;
  stroke-linecap: round;
  stroke-dasharray: 24 560;
  stroke-dashoffset: 420;
  animation: arrangement-intake-thread 1.45s ease-out forwards;
}

.arrangement-intake-thread {
  stroke: rgba(31, 224, 131, 0.72);
  stroke-width: 2.2;
}

.arrangement-intake-thread-glow {
  stroke: rgba(31, 224, 131, 0.16);
  stroke-width: 5;
  filter: blur(4px);
}

.arrangement-intake-particle {
  position: absolute;
  left: 92px;
  top: 390px;
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: rgba(180, 255, 214, 0.95);
  box-shadow: 0 0 10px rgba(31, 224, 131, 0.55);
  offset-path: path("M 92 390 C 128 310, 168 248, 196 176 C 218 118, 204 64, 238 12");
  animation: arrangement-intake-particle 1.45s ease-out forwards;
}

.arrangement-intake-particle-b {
  animation-delay: 120ms;
  opacity: 0.7;
}

@keyframes arrangement-intake-thread {
  0% {
    opacity: 0;
    stroke-dashoffset: 420;
  }
  22% {
    opacity: 1;
  }
  72% {
    opacity: 1;
    stroke-dashoffset: 20;
  }
  100% {
    opacity: 0;
    stroke-dashoffset: -120;
  }
}

@keyframes arrangement-intake-particle {
  0% {
    offset-distance: 0%;
    opacity: 0;
    transform: scale(0.7);
  }
  18% {
    opacity: 1;
  }
  72% {
    offset-distance: 100%;
    opacity: 1;
  }
  100% {
    offset-distance: 100%;
    opacity: 0;
    transform: scale(0.45);
  }
}
```

- [ ] **Step 6: Run lint**

Run:

```bash
pnpm lint
```

Expected: PASS.

---

### Task 3: Restyle the Top Bar as Liquid Glass

**Files:**
- Modify: `src/pages/Home.tsx`
- Modify: `src/index.css`

- [ ] **Step 1: Update `ArrangementTopBar` class names**

Replace the current button body in `ArrangementTopBar` with:

```tsx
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
```

- [ ] **Step 2: Add top bar CSS**

Add to `src/index.css`:

```css
.arrangement-liquid-bar::before {
  content: "";
  position: absolute;
  inset: -70% -20%;
  background: conic-gradient(
    from 30deg,
    transparent 0 18%,
    rgba(31, 224, 131, 0.42),
    rgba(170, 255, 211, 0.24),
    transparent 58% 100%
  );
  filter: blur(8px);
  animation: arrangement-liquid-flow 5.2s linear infinite;
}

.arrangement-liquid-bar-active {
  box-shadow:
    0 16px 46px rgba(9, 122, 70, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.arrangement-liquid-orb {
  position: absolute;
  left: 14px;
  width: 26px;
  height: 26px;
  border-radius: 999px;
  background: radial-gradient(circle at 34% 26%, #fff 0 18%, #a7ffd1 35%, #1fe083 62%, #079657 100%);
  box-shadow: 0 0 18px rgba(31, 224, 131, 0.54);
  opacity: 0.8;
}

.arrangement-liquid-sheen {
  position: absolute;
  inset: 5px 12px;
  border-radius: 999px;
  background: linear-gradient(100deg, transparent, rgba(255, 255, 255, 0.36), transparent);
  transform: translateX(-72%);
  animation: arrangement-liquid-sheen 3.8s ease-in-out infinite;
}

@keyframes arrangement-liquid-flow {
  to {
    transform: rotate(360deg);
  }
}

@keyframes arrangement-liquid-sheen {
  0%,
  44% {
    transform: translateX(-72%);
    opacity: 0;
  }
  62% {
    opacity: 0.75;
  }
  100% {
    transform: translateX(72%);
    opacity: 0;
  }
}
```

- [ ] **Step 3: Run build**

Run:

```bash
pnpm build
```

Expected: PASS.

---

### Task 4: Replace the Upper Drawer with an Intake Inbox

**Files:**
- Modify: `src/pages/Home.tsx`
- Modify: `src/features/arrangements/logic.ts`

- [ ] **Step 1: Import `selectIntakeArrangements`**

Update the arrangement logic import in `Home.tsx`:

```ts
import {
  applyArrangementAction,
  computeArrangementBarState,
  createArrangementFromModel,
  groupArrangements,
  selectIntakeArrangements,
} from "../features/arrangements/logic";
```

- [ ] **Step 2: Replace drawer content**

Replace `TopArrangementDrawer` so it no longer renders `ArrangementPanelContent`:

```tsx
function TopArrangementDrawer({
  arrangements,
  onClose,
  onAction,
  onCreateManual,
}: {
  arrangements: ArrangementItem[];
  onClose: () => void;
  onAction: (arrangement: ArrangementItem, action: "confirm" | "complete" | "restore" | "snooze" | "ignore") => void;
  onCreateManual: (title: string, timeText: string, sourceText: string) => void;
}) {
  const intakeItems = React.useMemo(() => selectIntakeArrangements(arrangements, 4), [arrangements]);

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-30 bg-black/5"
        onClick={onClose}
        aria-label="关闭安排抽屉"
      />
      <div className="absolute left-0 right-0 top-[58px] z-40 max-h-[52vh] overflow-hidden rounded-b-[28px] border border-white/70 bg-white/75 text-text shadow-[0_18px_54px_rgba(8,80,50,0.16)] backdrop-blur-3xl">
        <div className="max-h-[52vh] overflow-y-auto px-3 pb-4 pt-3">
          <div className="flex items-start justify-between gap-3 px-1">
            <div>
              <p className="text-[11px] font-medium leading-4 text-primary">AI 安排收件箱</p>
              <h2 className="text-[18px] font-semibold leading-7 text-text">新收进 · 等你轻确认</h2>
              <p className="text-[12px] leading-5 text-text-tertiary">
                只放最近抽取和待确认的安排，完整管理去「安排」页。
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="h-8 shrink-0 rounded-full px-3 text-[13px] text-text-tertiary transition hover:bg-black/5"
            >
              收起
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {intakeItems.length === 0 ? (
              <div className="rounded-[18px] border border-white/70 bg-white/55 px-4 py-5 text-center shadow-soft">
                <p className="text-[15px] font-medium text-text">还没有新收进的安排</p>
                <p className="mt-1 text-[13px] leading-5 text-text-tertiary">
                  你回复后，AI 会把和你相关的事项轻轻收进这里。
                </p>
              </div>
            ) : (
              intakeItems.map((item) => (
                <ArrangementIntakeCard key={item.id} arrangement={item} onAction={onAction} />
              ))
            )}
          </div>

          <details className="mt-3 rounded-[18px] border border-white/70 bg-white/45 px-3 py-2">
            <summary className="cursor-pointer text-[13px] font-medium text-text-tertiary">手动补一条</summary>
            <div className="pt-2">
              <ManualArrangementForm onCreate={onCreateManual} />
            </div>
          </details>
        </div>
      </div>
    </>
  );
}
```

- [ ] **Step 3: Add `ArrangementIntakeCard`**

Add this component near `ArrangementCard`:

```tsx
function ArrangementIntakeCard({
  arrangement,
  onAction,
}: {
  arrangement: ArrangementItem;
  onAction: (arrangement: ArrangementItem, action: "confirm" | "complete" | "restore" | "snooze" | "ignore") => void;
}) {
  const source = arrangement.sourceRefs[0];
  const sourceLabel = source?.conversationLabel || arrangementSourceTypeLabel(source?.type);

  return (
    <article className="rounded-[18px] border border-white/70 bg-white/70 px-3 py-3 shadow-[0_10px_28px_rgba(20,28,35,0.07)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-6 text-text">{arrangement.title}</p>
          <p className="mt-0.5 text-[12px] leading-5 text-text-tertiary">{arrangement.timeText || "时间待确认"}</p>
        </div>
        <span className="shrink-0 rounded-full bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary">
          {arrangement.status === "pending" ? "待确认" : "已收进"}
        </span>
      </div>
      <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-text-tertiary">
        来源：{sourceLabel}
        {source?.text ? ` · ${source.text}` : ""}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {arrangement.status !== "scheduled" && (
          <button type="button" className="rounded-full border border-primary/30 px-3 py-1.5 text-[12px] text-primary" onClick={() => onAction(arrangement, "confirm")}>
            确认
          </button>
        )}
        <button type="button" className="rounded-full border border-black/10 px-3 py-1.5 text-[12px] text-text-tertiary" onClick={() => onAction(arrangement, "snooze")}>
          以后再说
        </button>
        <button type="button" className="rounded-full border border-black/10 px-3 py-1.5 text-[12px] text-text-tertiary" onClick={() => onAction(arrangement, "ignore")}>
          不是安排
        </button>
      </div>
    </article>
  );
}
```

- [ ] **Step 4: Add source type label helper**

Add near the arrangement components:

```tsx
function arrangementSourceTypeLabel(type?: ArrangementSourceRef["type"]) {
  if (type === "quickNote") return "快记";
  if (type === "sendToSelf") return "发给自己";
  if (type === "privateChat") return "私聊";
  if (type === "groupChat") return "群聊";
  if (type === "manual") return "手动创建";
  return "未知来源";
}
```

- [ ] **Step 5: Run tests and lint**

Run:

```bash
pnpm test
pnpm lint
```

Expected: both PASS.

---

### Task 5: Preserve the Full Arrangement Page as Management View

**Files:**
- Modify: `src/pages/Home.tsx`

- [ ] **Step 1: Keep `ArrangementsPage` using `ArrangementPanelContent`**

Verify `ArrangementsPage` still renders:

```tsx
<ArrangementPanelContent
  arrangements={arrangements}
  onAction={onAction}
  onCreateManual={onCreateManual}
/>
```

- [ ] **Step 2: Update full page header copy**

In `ArrangementsPage`, use copy that separates it from the intake drawer:

```tsx
<h1 className="text-[22px] font-semibold leading-8 text-text">安排</h1>
<p className="mt-1 text-[13px] leading-5 text-text-tertiary">
  集中管理全部安排，确认、推迟和完成都在这里沉淀。
</p>
```

- [ ] **Step 3: Run build**

Run:

```bash
pnpm build
```

Expected: PASS.

---

### Task 6: Manual Browser Verification

**Files:**
- No source changes expected.

- [ ] **Step 1: Start or reuse the dev server**

Run:

```bash
pnpm dev
```

Expected:

```text
Local: http://127.0.0.1:5173/
```

- [ ] **Step 2: Verify the mobile demo**

Open:

```text
http://127.0.0.1:5173/
```

Check:

- The top bar looks like liquid glass with subtle green movement.
- The drawer opens from the upper area.
- The drawer reads like an AI intake inbox and does not duplicate the full arrangement page.
- The full arrangement page remains the complete management view.

- [ ] **Step 3: Verify chat-triggered intake path**

Open:

```text
http://127.0.0.1:5173/sendtest
```

Manual flow:

1. Send a private message from User A: `明天给我带早餐`.
2. In the mobile demo, open that conversation.
3. Reply: `好`.
4. If AI settings are not configured, verify the app shows the setup prompt and creates no fake arrangement.
5. If AI settings are configured, verify the subtle green thread appears and the new intake card shows in the upper drawer.

- [ ] **Step 4: Final verification**

Run:

```bash
pnpm test
pnpm lint
pnpm build
pnpm verify:answer
```

Expected: all PASS.

---

## Self-Review

- Spec coverage:
  - Liquid glass top bar: Task 3.
  - Thin temporary green intake line with no fixed S-shaped path: Task 2.
  - Drawer as AI intake inbox: Task 4.
  - Full arrangement page as durable library: Task 5.
  - Missing AI settings still do not create fake arrangements: Task 6 manual verification.
- Placeholder scan: no red-flag placeholder instructions.
- Type consistency:
  - `ArrangementItem`, `ArrangementSourceRef`, and action union match existing project types.
  - `selectIntakeArrangements` is defined before `Home.tsx` imports it.

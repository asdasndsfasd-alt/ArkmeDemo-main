# Arrangement Intake Design

## Goal

Refine the arrangement module so the top arrangement bar, upper drawer, and full arrangement page have distinct roles and a clearer visual identity.

The approved direction is A: the upper drawer is an AI intake inbox for newly detected arrangements, while the full arrangement page remains the stable arrangement library.

## Product Roles

### Top Liquid Glass Bar

The bar sits below the home logo and acts as the AI sensing surface. It should feel like liquid glass with subtle green movement inside the material.

The bar is not a full management surface. Its job is to show lightweight states:

- Empty: no active arrangement signal.
- Detecting: AI is reading recent input or reply context.
- Intake success: a new arrangement has been pulled in.
- Single item: one recent arrangement needs attention.
- Multiple items: more than one recent arrangement needs attention.

### Upper Arrangement Drawer

The upper drawer opens from below the top bar and covers the upper half of the home content. It is the "AI arrangement inbox", not a smaller copy of the full arrangement page.

It focuses on newly detected or still-unconfirmed arrangements:

- Recently pulled arrangements.
- Pending confirmation.
- Source context and AI reasoning hint.
- Quick actions: confirm, not an arrangement, later, complete.
- Lightweight manual add entry only when needed.

It should avoid showing the same full grouping as the main page. It should feel temporary, contextual, and close to the moment of extraction.

### Full Arrangement Page

The full arrangement page is the durable management space. It keeps the existing management scope:

- Today.
- Upcoming.
- Pending.
- Later.
- Done.
- Manual creation.
- Recovery and status management.
- Source detail when the user wants to inspect history.

This page can be denser and more stable than the upper drawer.

## Approved Intake Animation

The extraction animation should represent a schedule being pulled from a message into the top liquid glass bar.

Sequence:

1. The relevant message bubble receives a brief green scan or edge highlight.
2. A thin green light thread appears from the message bubble.
3. The thread travels upward along a soft curve toward the top arrangement bar.
4. The thread is temporary and should not leave a fixed visible path.
5. The top bar gently pulses when the thread arrives.
6. The upper drawer receives or reveals the new intake card.

Visual constraints:

- The green line must be thin and low-presence.
- Do not render a permanent translucent S-shaped path.
- The glow should be soft and restrained.
- Small particles may appear, but they should be subtle.
- The top glass can keep internal green movement, but it should not compete with the intake line.

## Detection Behavior

Arrangement detection remains triggered after the current user replies in private or group chats. The message test console sending a message does not itself create arrangements.

When AI settings are missing or the model call fails, the system should not create fake arrangements. It should guide the user to configure or retry the AI model settings.

## Implementation Notes

The visual refinement should be implemented in the existing React/Vite app without changing the arrangement data contract.

Expected implementation areas:

- Top bar CSS and transient states in `src/pages/Home.tsx`.
- A lightweight intake animation layer near the home/chat content area.
- A differentiated drawer body for intake workflow instead of reusing the full arrangement page layout.
- Tests for top bar state wording and arrangement grouping/status logic should remain in place.

## Acceptance Criteria

- The top bar has a clear liquid glass feel with subtle green internal movement.
- During arrangement extraction, a thin green thread is visibly pulled from the source message toward the top bar.
- No fixed translucent S-shaped route remains visible.
- The upper drawer feels like an intake inbox, not a duplicate of the full arrangement page.
- The full arrangement page remains the complete management view.
- Missing AI settings still prevent fake arrangement creation and show a setup/retry path.

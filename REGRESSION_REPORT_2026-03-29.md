# Regression Report - 2026-03-29

## Iteration Goal

Stability first, Dify outsourcing second, UX enhancement last.

## Scope

Based on `REGRESSION_CHECKLIST.md`.

## Automated Gate Results

1. Backend API regression:
- Command: `pytest backend/tests/test_api.py -q`
- Result: PASS
- Evidence: `16 passed, 1 warning`

2. Frontend build gate:
- Command: `npm run build` (in `frontend/`)
- Result: PASS

## Manual Regression Status

### A. Success Path

1. Send short message
- Status: PENDING
- Notes:

2. Wait full response and suggested questions
- Status: PENDING
- Notes:

3. Click suggested question
- Status: PENDING
- Notes:

### B. Failure / Degradation Path

1. Suggested questions unavailable
- Status: PENDING
- Notes:

2. Stop API transient failure while canceling
- Status: PENDING
- Notes:

### C. Interrupt Path

1. Stop once during long response
- Status: PENDING
- Notes:

2. Double-click stop
- Status: PENDING
- Notes:

3. Stop before first token
- Status: PENDING
- Notes:

## This Iteration Delta

1. Added backend regression tests for:
- Authenticated stop success.
- Authenticated suggested success.
- Suggested empty fallback.
- External service failure mapping to 502.
- Stop idempotency on repeated same task.

2. Improved frontend interrupt consistency:
- Ignore late message tokens after user cancel.
- Show clear assistant stop feedback when canceled before first token.

## Risks / Follow-up

1. SQLAlchemy deprecation warning still exists (`declarative_base` moved in 2.0).
2. Manual path validation is still pending and should be completed before release.

## Batch 9 Delta (Runtime Config Unification)

1. Refactor scope:
- Centralized runtime interaction constants in `CHAT_UX.runtime`:
	- stop hint text
	- stop message id offset
	- suggested-disabled keyword
	- suggested question display cap
	- debug log switch
- Reused the same constants in chat runtime and chat thread rendering without changing API contract.

2. Verification:
- Frontend: `npm run build` => PASS
- Backend: `pytest tests/test_api.py -q` => PASS (`16 passed, 1 warning`)

3. Rollback point:
- File-level rollback:
	- `frontend/src/lib/chat-ux-config.ts`
	- `frontend/src/components/chat/ChatRuntimeProvider.tsx`
	- `frontend/src/components/chat/ChatThread.tsx`

## Batch 10 Delta (Runtime Policy Extraction)

1. Refactor scope:
- Further extracted remaining runtime policies into `CHAT_UX.runtime`:
	- stop hint separator
	- assistant temporary message id offset
	- suggested fetch on completion switch
	- clear suggestions on conversation switch switch
	- warning switches for stop/suggested fallback logs
- `ChatRuntimeProvider` now reads these policies from shared config while preserving current behavior.

2. Verification:
- Frontend: `npm run build` => PASS
- Backend: `pytest tests/test_api.py -q` => PASS (`16 passed, 1 warning`)

3. Rollback point:
- File-level rollback:
	- `frontend/src/lib/chat-ux-config.ts`
	- `frontend/src/components/chat/ChatRuntimeProvider.tsx`

## Decision

Current automated gates are green. Manual chat interaction checks are required for final sign-off.

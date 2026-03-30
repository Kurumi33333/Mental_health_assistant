# Chat Regression Checklist

## Scope

This checklist validates chat core stability after each small iteration.

## Preconditions

1. Backend server is running.
2. Frontend dev server is running.
3. Test account can log in successfully.
4. Dify configuration is available in the target environment.

## A. Success Path

1. Open chat page and send a short message.
- Expected:
  - User message appears immediately.
  - Assistant bubble is shown only after first token arrives.
  - If response is slow, delayed thinking placeholder appears.

2. Wait for response to finish.
- Expected:
  - Stream ends cleanly without blank bubbles.
  - Suggested questions appear below latest assistant message.
  - Suggested items are clickable and send correctly.

3. Click one suggested question.
- Expected:
  - New user message is sent.
  - New assistant response starts normally.

## B. Failure / Degradation Path

1. Simulate suggested questions disabled/unavailable in provider.
- Expected:
  - No hard crash.
  - No blocking UI error.
  - Suggested area degrades to empty state.

2. Simulate stop API transient failure while canceling.
- Expected:
  - Local cancel still works.
  - UI shows stopped feedback.
  - No stuck running state.

## C. Interrupt Path

1. Send a long message and click stop once.
- Expected:
  - Generation stops quickly.
  - Assistant content keeps partial text plus stop hint.
  - No extra late tokens overwrite stopped state.

2. Double-click stop quickly.
- Expected:
  - Behavior remains idempotent.
  - No duplicate stop hints.
  - No console errors related to repeated cancel.

3. Stop before first token arrives.
- Expected:
  - A clear assistant stop feedback appears.
  - No empty assistant bubble remains.

## D. Build / Test Gate

1. Backend:
- Run: `pytest backend/tests/test_api.py -q`
- Expected: all pass.

2. Frontend:
- Run: `npm run build` in `frontend/`
- Expected: build passes.

## E. Assessment Expansion Smoke Check

1. Open assessment list page and verify categories.
- Expected:
  - Category tabs include depression, anxiety, stress, sleep, wellbeing.
  - Switching each category can load list without crash.

2. Validate new template visibility.
- Expected:
  - PHQ-2 and GAD-2 are visible in corresponding categories.
  - PSS-10 appears in stress category.
  - ISI appears in sleep category.
  - WHO-5 appears in wellbeing category.

3. Submit one new template end-to-end.
- Expected:
  - Assessment can be completed and submitted successfully.
  - Result page renders score, level, interpretation, recommendations.
  - History and analytics endpoints still return data successfully.

## Pass Criteria

1. A/B/C sections pass without blocker.
2. Build/Test gate passes.
3. Any non-blocking deviations are recorded before merge.

## Rollback Guidance

1. If regression is in API behavior, rollback latest changes touching `backend/tests/test_api.py` and related service changes from the same batch.
2. If regression is in UI interaction, rollback latest changes touching `frontend/src/components/chat/ChatRuntimeProvider.tsx` or `frontend/src/components/chat/ChatThread.tsx`.
3. Re-run section D after rollback to verify baseline restoration.

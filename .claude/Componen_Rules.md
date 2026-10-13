# Component Rules

## Scope
Applies: Aceternity UI / shadcn registry import, project adaptation, old component refactor.
Skip: temp demos, copy-only changes.

## Core
Third-party component = implementation source, not design system. Must adapt to project tokens, glass UI, motion strategy, a11y, scroll layout.

## Forbidden
- Copy registry component as-is for multi-page reuse
- Third-party colors/radius/shadow/spacing as project standard
- Touch unrelated components during migration
- Batch install without pilot
- Add second global design language

## Required
- One component/category per PR
- Land in `src/components`, maintain locally
- Complete style/animation/a11y/layout review before reuse

## Dependencies
Add only if: direct runtime need + no equivalent in project + no forced mass migration + scope declared (temp/long-term).

## Motion
- Existing components: keep `framer-motion`
- New registry components: `motion` allowed, compatibility only, no repo-wide migration
- Forbid: new component + full animation migration in same PR
- When both coexist: explicit entry points, no mixing in same component type

## Directory
| Type | Path |
|------|------|
| Generic base | `src/components/ui/` |
| Business composite | `src/components/common/` or domain dir |
| Page-specific | near pages feature dir |

## API
- Keep only props project actually uses
- Fix defaults locally
- Match project naming conventions
- No full className slots, experimental props, useless aliases

## Style Adaptation
- Colors → project tokens / CSS vars
- Radius → `--radius-*`
- Spacing → `--space-*`
- Shadow → shadow token
- Font → typography token
- Input/card/button → reuse `Input`/`Button`/`GlassCard`/`glass-*`
- Forbid: hardcoded hex/rgb, values conflicting with tokens, copy-paste third-party class blocks

## Animation Adaptation
- Respect reduced motion
- Page transitions → `PageTransition`
- List/loading/error/empty → reuse `AnimatePresence`/`FRAMER_MOTION` conventions
- Forbid: scattered duplicate duration/easing constants, uncontrolled infinite loops, second motion semantic system
- SVG filter/layout animation/hover transform: verify reduced motion fallback

## Accessibility
- Clickable items: semantic elements or full ARIA
- Selection state perceivable (`aria-pressed`/`aria-selected`)
- Inputs: preserve focus state and keyboard usability
- Icon buttons: accessible name required

## Refactor Strategy
Goal: consolidate duplicates, align token+glass, converge animation/interaction, simplify API.
Forbid: rewrite unrelated pages, use refactor as redesign.
Order: coexist → pilot → verify → rollout → delete old.

## Checklist
- Code: correct dir, reuse tokens, no duplicate impl, third-party style not leaked
- Visual: glass UI consistent, no jarring values, hover/focus/active/selected feedback clear
- Animation: reduced motion respected, no global fork, no flicker/overflow/shift
- Interaction: keyboard accessible, focus visible, key paths predictable
- Layout: no shadow clipping, no horizontal overflow, no mobile squeeze
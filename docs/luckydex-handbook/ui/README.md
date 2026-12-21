# LuckyDex — visual identity and UI reconstruction

Status: proposed design direction, not an implemented redesign. Baseline: supplied v0.69.1214lk archive. Latest lm not inspected.

## Current implementation
The Android asset entry point is `source/app/src/main/assets/index.html`. It loads 59 stylesheets in a defined cascade; the archive contains 60 CSS files. Six top-level page identifiers are adventure, arcade, packs, trade, collection and profile. The title and starter screens are separate from the app shell. The shell has rank, coin, ticket and settings controls. Battle is a nested experience, not a seventh top-level page in this snapshot. Preserve existing IDs, event contracts and load order until each replacement is verified. The accompanying inventory records exact paths and stylesheet order; it is not a runtime dependency graph.

## Design direction (proposal)
Build a tactile handheld collector's game: a distinctive LuckyDex wordmark, illustrated location/venue entrances, a restrained warm paper and deep ink palette with type-specific accents, readable humanist typography and a consistent icon family. Use real card art and existing sprites where appropriate; no generic AI illustration as a substitute for card identity. Avoid ubiquitous glass panels, gradients, uppercase micro-labels, dashboard cards, redundant descriptions and decorative badges. Reserve strong colour for meaningful state. Keep each activity visually distinct while sharing navigation, focus, feedback and typography. Do not copy another game's interface wholesale. Verify asset provenance and font licensing before shipping. Palette and type choices require approval through a prototype.

## Screen contracts and reconstruction order
| Screen | Proposed experience | Preserve / acceptance |
|---|---|---|
| Title / starter | Illustrated title and professor scene; clear start action | Existing saves bypass starter; no accidental reset |
| Global shell | Compact navigation and contextual resources; full-screen play modes | Back stack, settings, safe areas, resume, currency updates |
| Packs | Shelf of era/product art, clear price and owned sealed count; dedicated opening stage | Exact product, ticket eligibility, collation, atomic reward settlement, skip/reveal |
| Collection | Binder with actual card images, set tabs, missing slots and filters | Exact print IDs, ownership, wishlist, mastery, image fallback |
| Card detail / trade | Large readable card, acquisition and contextual actions | Reserved copies, trade confirmation, no accidental loss |
| Battle hub / cups | Format selection, trophy cabinet, separate era completion and compatible deck entry | Restrictions, optional challenges, locked decks, resume and rewards |
| Deck builder | Card-first workspace, sticky count, type/era filters, clear evolution lines and Energy demand | Manual edits, ownership, anchor, undo, validation, save and auto-build |
| Classic / Pocket battle | Dedicated board, active/bench/hand zones, visible Energy and prizes/points; action tray | All legal targets, tap/drag parity, optional choices, turn state, hidden info, CPU waits |
| Battle results | Outcome and rewards first, optional expandable diagnostics | Accurate prize counts, settlement, rematch and return |
| Arcade hub / games | Venue entrances, individual machine identities and full-screen controls | Rules, pause, score, records, rewards, touch input |
| Adventure | Regional map and location scenes, party and journal | Progress, encounters, inventory, save migration; coordinate with Adventure handbook |
| Profile / settings | Trainer passport, trophies, preferences and backup tools | Existing save/export/import and accessibility settings |

## Interaction and accessibility
Use minimum 48 CSS-pixel primary touch targets where feasible, visible focus, meaningful accessible names, non-colour state indicators, reduced motion, scalable text, and readable contrast (target WCAG AA). Respect viewport safe areas; test portrait and landscape, narrow screens, keyboard and Android back. Card artwork keeps intrinsic aspect ratio. Never require drag as the only route to a legal action. Modal focus and dismissal must not silently cancel mandatory battle choices. Show loading and recoverable errors, prevent duplicate submissions, preserve scroll/filter state on return. No forced orientation unless approved for a specific activity.

## Implementation sequence and gates
1. Capture baseline screenshots, navigation flows, timings and existing test results. Establish reusable tokens and a small component vocabulary in isolation, no global override sweep.
2. Prototype one battle hub and deck review with real data and obtain user approval before spreading the style. Keep old routes available during development.
3. Migrate shell, title and navigation; then packs/collection, deck builder/cups, battle, arcade, Adventure, profile/settings. Ship small independently reversible patches. Coordinate Adventure changes with its own reconstruction plan.
4. For each screen: inventory IDs and handlers, preserve model contracts, replace presentation, test normal/empty/loading/error states, compare screenshots and performance, run relevant existing tests and full suite before release. Do not change rewards, card legality or AI as a side effect.
5. Remove obsolete CSS only after checking references, computed styles and visual regression. Record remaining exceptions and update this handbook.

## Performance and QA
Use the existing performance diagnostics and visual QA scripts listed in the inventory. Measure cold/warm navigation, image decode, long lists, input latency and battle worker waits separately on the S25 Ultra and a lower-end device. Proposed targets: immediate visible input feedback, no multi-second blank navigation, no regression versus measured baseline; establish numerical budgets after measurement. Virtualize long lists only with focus/scroll preservation. Lazy-load art with stable dimensions. Verify no console errors, no clipped controls, no duplicate rewards, no lost saves, no hidden-information exposure. Test both TCG formats and representative arcade games. Browser screenshots alone do not certify Android WebView behaviour.

## Open decisions
Approve visual prototype, palette, typography, navigation hierarchy and portrait/landscape policies before implementation. No visual assets or runtime changes are included in this patch. Source inventory is a navigation aid, not an exhaustive UI audit. Existing reports are historical, not proof of current behaviour.

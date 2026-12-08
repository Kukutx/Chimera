# NEXORA

Frontend prototype for a social prediction market built around virtual points, verifiable markets, predictor reputation, and AI-assisted market creation.

## Product direction

NEXORA is intentionally frontend-first in this repository. The prototype uses a stateful fixture adapter so the complete experience can be tested before connecting a real backend.

Core loop:

1. Discover a market
2. Predict YES / NO with virtual points
3. Watch the market probability move
4. Discuss with position-aware identity
5. Follow resolution states and notifications
6. Build a public prediction record and specialty profile

Virtual points are not withdrawable.

## Stack

- `apps/mobile`: Expo 58 + React Native + Expo Router — primary product experience
- `apps/web`: Next.js 16 + React App Router — desktop/public surface
- `packages/contracts`: shared frontend/backend contracts
- `packages/domain`: shared labels, formatting and prediction helpers
- `packages/api-client`: backend-agnostic API interface + HTTP adapter
- `packages/fixtures`: stateful prototype data adapter
- `packages/design-tokens`: shared semantic visual tokens
- TanStack Query for server-state semantics
- pnpm workspaces + Turborepo

## Design system

Mobile is the visual source of truth. Both platforms follow the same NEXORA principles:

- quiet, precise and information-first
- typography + spacing + dividers before decorative cards
- neutral brand surface
- blue is reserved primarily for YES / directional meaning
- rose is NO, green is positive outcome, amber is resolving/warning
- 4pt spacing scale and constrained radius scale
- shared motion cadence (120 / 180 / 260 ms) with reduced-motion support
- haptic feedback only for meaningful native actions: choosing a side, prediction success, and market publish success

Platform UI implementations stay independent while sharing semantic tokens and product behavior.

## Prototype capabilities

- Market feed with curated/hot/latest/closing filters
- OPEN / RESOLVING / RESOLVED / CANCELLED states
- Stateful virtual-point prediction flow with success receipt
- Simulated probability movement and price history
- Market watchlist
- Market-specific discussions, replies, likes, holders and activity
- Public predictor profiles and specialty scores
- Search across markets, users and categories
- Notifications
- AI Market Builder with validation checks and publish preview
- First-run mobile onboarding
- Mobile and Web system/light/dark theme support

## Backend connection

Both apps currently export the stateful fixture adapter from:

- `apps/mobile/lib/api.ts`
- `apps/web/src/lib/api.ts`

Screens depend on the `PredictionApi` contract. To connect a backend, replace the fixture export with `createHttpPredictionApi(...)` from `@prediction/api-client` and provide the base URL/auth token adapter.

Suggested public environment names:

- Web: `NEXT_PUBLIC_API_URL`
- Mobile: `EXPO_PUBLIC_API_URL`

## Run

```bash
pnpm install
pnpm dev:web
pnpm dev:mobile
```

## Validation

```bash
pnpm check
pnpm build
pnpm --filter mobile exec expo export --platform android --output-dir dist
```

## Product acceptance QA

The repository includes browser-driven acceptance checks for both the Next.js product and the Expo/React Native web runtime. The combined command starts missing local preview servers automatically, runs the core user journeys, records screenshots/reports, and shuts down only the servers it started.

```bash
pnpm qa:acceptance
```

Individual suites:

```bash
pnpm qa:web
pnpm qa:mobile-web
pnpm qa:parity
```

`qa:parity` compares the responsive Next.js surface against the Expo/React Native reference at 440×956 and 390×844. It checks key geometry, light/dark semantic colors, page/surface hierarchy, Market Detail vertical rhythm, Trade Sheet dimensions, and all three AI Market Builder stages (Idea / Draft / Preview). `qa:web` also verifies reduced-motion behavior. These suites are included in `qa:acceptance`.

Evidence is written under:

- `artifacts/qa-web/`
- `artifacts/qa-mobile-web/`

The suites cover feed rendering, responsive overflow, prediction success, market detail, watchlist state, search/public profiles, follow state, notifications, onboarding, and AI market creation preview/publish.

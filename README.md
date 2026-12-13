# rateit-signal

RateIt Signal MVP — a human-reviewed trust signal delivered through a browser extension.

## Monorepo Structure

```
rateit-signal/
├── apps/
│   ├── api/          — REST API serving merchant verdicts and accepting user reports
│   ├── admin-web/    — Admin dashboard for merchant assessments and report moderation
│   └── extension/    — Chrome extension popup displaying trust verdicts to shoppers
└── packages/
    ├── shared-types/ — Shared TypeScript types (Verdict, PillarRating, Merchant, …)
    └── verdict-engine/ — Deterministic rules engine converting pillar ratings to verdicts
```

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [pnpm](https://pnpm.io/) v9 or higher — this is a pnpm workspace (`workspace:*` dependencies), so **npm install will not work**. Enable it with `corepack enable`, or `npm install -g pnpm`.

## Install

From the repository root:

```bash
pnpm install
```

## Build

Generates the Prisma client, then compiles all packages in dependency order (this also type-checks everything):

```bash
pnpm build
```

TypeScript is pinned in the root `devDependencies`, so the build uses the repo's version, not whatever is installed globally.

To remove all compiled output:

```bash
pnpm clean
```

## Test

```bash
pnpm test
```

## Run the API locally

```bash
cd apps/api
cp .env.example .env
pnpm exec prisma migrate deploy
pnpm db:seed
pnpm dev
```

See [HOSTING.md](HOSTING.md) for production configuration.

## Packages

### `@rateit/shared-types`

Core TypeScript types shared across every app and package:

| Export | Description |
|---|---|
| `Verdict` | `'Trusted' \| 'Caution' \| 'High Risk' \| 'Insufficient Data'` |
| `PillarRating` | `'Strong' \| 'Mixed' \| 'Weak' \| 'Unknown'` |
| `MerchantStatus` | `'active' \| 'under_review' \| 'suspended'` |
| `ReportStatus` | `'new' \| 'under_review' \| 'resolved'` |
| `Merchant` | Reviewed merchant record |
| `Assessment` | Trust assessment completed by an internal reviewer |
| `UserReport` | Report submitted by a shopper |
| `PillarSnapshot` | Four-pillar rating snapshot for API responses |
| `MerchantLookupResponse` | Response shape for the `/merchant-by-domain` endpoint |

### `@rateit/verdict-engine`

Deterministic rules engine that converts pillar ratings and red flags into a final verdict. Implementation is delivered in Issue #3.


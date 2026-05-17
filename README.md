# agentmeta

> Structured, machine-readable, code-resident metadata for agent-legible codebases.

## What this is

`agentmeta` is a TypeScript-first specification and toolkit for attaching structured intent to functions, methods, and modules so that AI coding agents — and the humans reviewing their work — can query meaning, not infer it.

Where docblocks describe *what* a function takes and returns (information a type system already carries), agentmeta describes *why it exists, what it must preserve, who owns it, and what it depends on*. The kind of context that lives in tribal knowledge, scattered prose, or nowhere at all.

## The premise

A modern codebase carries two kinds of documentation needs:

1. **Structural** — what calls what, what types flow where, what files exist. Tools like CodeGraphContext already extract this from the AST. Writing it as prose is waste.
2. **Intentional** — why this function exists, what invariants it maintains, what decisions led to its shape, who decides when it changes. None of this is recoverable from code alone.

agentmeta exists to make the intentional layer **structured, type-checked, lintable, and queryable** — using each language's native syntax, not a new comment dialect.

## The shape

A function carries its meta as either a paired const (for module-level functions) or a decorator (for class methods):

```ts
export const refundOrderMeta = {
  intent: {
    purpose: 'Operator-facing path for resolving payment disputes',
    behaviour: 'Reverses Stripe payment, marks order refunded, writes audit row',
  },
  invariants: ['order.status === "paid" at entry'],
  decisions: ['adr-042'],
  trustBoundary: 'admin-auth-required',
  idempotency: { key: 'orderId' },
  owner: '@jason',
  stability: 'stable',
} as const satisfies AgentMeta;

export async function refundOrder(orderId: number): Promise<Refund> {
  // ...
}
```

The metadata is type-checked at compile time, refactor-safe, co-located with the code, and parseable by any AST-aware tool.

## Installation

```bash
npm install agentmeta
```

Requires TypeScript ≥ 5.2. Pure ESM, zero runtime dependencies, side-effect free.

## Attaching meta

### Module-level functions — sidecar const

By convention the const is named `<functionName>Meta` and sits immediately above the function it describes.

```ts
import type { AgentMeta } from 'agentmeta';

export const refundOrderMeta = {
  intent: {
    purpose: 'Operator-facing path for resolving payment disputes',
    behaviour: 'Reverses Stripe payment, marks order refunded, writes audit row',
  },
  invariants: ['order.status === "paid" at entry'],
  owner: '@jason',
} as const satisfies AgentMeta;

export async function refundOrder(orderId: number): Promise<Refund> {
  // ...
}
```

The `as const satisfies AgentMeta` pattern preserves literal types (so static tooling sees the exact strings) while still validating the shape against `AgentMeta`.

### Class methods — `@agentMeta` decorator

Stage 3 (TC39) decorator. No `experimentalDecorators` needed.

```ts
import { agentMeta } from 'agentmeta';

class OrdersService {
  @agentMeta({
    intent: { purpose: 'Issue a refund through the operator console' },
    invariants: ['order.status === "paid" at entry'],
    owner: '@jason',
  })
  async refund(orderId: number): Promise<Refund> {
    // ...
  }
}
```

At runtime, the meta is reachable via `OrdersService[Symbol.metadata]?.agentMeta` in any runtime that supports `Symbol.metadata` (Node ≥ 25, modern browsers, polyfilled environments). The decorator no-ops gracefully where the runtime doesn't expose it — static AST tooling still sees the source.

## Constraining IDs to your project

Every ID type in `AgentMeta` (`DecisionId`, `TrustBoundaryId`, `PolicyId`, etc.) is augmentable. Declare your project's valid values in one place and references become typed:

```ts
// types/agentmeta-ids.d.ts

// REQUIRED: this import makes the file a module so the block below is
// treated as module *augmentation*. Without it (a plain script .d.ts),
// `declare module 'agentmeta'` silently declares a new ambient module,
// narrows nothing, and produces NO error. Any `import`/`export` works;
// this is the minimal one.
import type {} from 'agentmeta';

declare module 'agentmeta' {
  interface AgentMetaIdRegistry {
    DecisionId: 'adr-001' | 'adr-002' | 'adr-042';
    PolicyId: 'refunds-over-500-need-approval' | 'gdpr-deletion-30d';
    DataClassificationId:
      | 'public'
      | 'pii-direct'
      | 'pii-pseudonymous'
      | 'payment-pan'
      | 'payment-token';
    FeatureFlagId: 'ORDERS_FAST_REFUND' | 'AUTH_V2';
    ExternalContractId: 'stripe-refund-api-v2' | 'aroflo-jobs-api-v3';
  }
}
```

Any key you don't redeclare keeps the package default. Set a key to `never` to assert your project has none of that category — any reference then fails to compile. Now `decisions: ['adr-999']` fails at compile time; `decisions: ['adr-042']` autocompletes.

> **Gotcha:** the `import type {} from 'agentmeta';` line is not optional. A `.d.ts` containing only `declare module 'agentmeta' { ... }` is a *script*, and TypeScript treats the block as a brand-new ambient module that shadows nothing — your narrowing has no effect and no error is reported. Keep the file a module.

## Field reference

All fields are optional. Use only what isn't already in the code.

### `intent.purpose`

Why this function exists in the system. The *role*, not the mechanics. If a senior developer reading the code would learn something new from this line, it's earning its place.

> Good: "Operator-facing path for resolving payment disputes without manual ledger edits"
> Bad: "Refunds an order"

### `intent.behaviour`

What the function does mechanically. Distinct from purpose. Useful for understanding without reading the body.

> Good: "Reverses Stripe payment, marks order refunded, writes audit row; idempotent on retry"
> Bad: "Calls some functions and returns"

Either can stand alone. A trivial utility may have only behaviour; an architectural pattern function may have only purpose.

### `invariants`

Statements the code maintains at entry, during execution, and on return. Plain language, one per array entry. Include the phase in the wording when ambiguous.

> "order.status === 'paid' at entry"
> "result.amount <= order.total"
> "idempotent: same orderId returns same refund"

### `assumedUpstream`

Caller responsibilities. Conditions that must hold before invocation but are *not* this function's job to check. Critical for security review and for understanding where validation lives.

> "caller authenticated"
> "input passed through sanitize() at API boundary"
> "rate limit checked at edge"

### `decisions`

`DecisionId[]` referencing architecture decision records. Use when the function's shape is driven by a recorded decision. References must resolve to real ADR files; cross-file checking lands in v0.3.

### `trustBoundary`

A single `TrustBoundaryId`. Captures *who can reach this code*, not *what it does*.

### `policies`

`PolicyId[]` references to business rule, compliance rule, contract term, or regulatory requirement records. Plural because functions often live under several.

### `constraints`

Structured non-functional requirements. Each entry has `type`, `value`, and optional `reason`. The `type` is registry-typed and extensible per project.

```ts
constraints: [
  { type: 'performance', value: 'p99<200ms', reason: 'checkout critical path' },
  { type: 'compliance', value: 'PCI-DSS-3.2.1' },
]
```

### `sideEffects`

What the function touches beyond returning a value. Each entry has a `kind` (registry-typed) and optional `target`. Makes pure vs impure functions explicit and queryable.

```ts
sideEffects: [
  { kind: 'db-write', target: 'orders' },
  { kind: 'http', target: 'stripe.refunds' },
  { kind: 'audit-log' },
]
```

Omitting the field means "unspecified". An explicit empty array (`sideEffects: []`) means "declared pure" — distinct from "unannotated".

### `idempotency`

Either `{ key: string }` to declare the function idempotent on a given key, or literal `false` to declare it explicitly non-idempotent. Omitting the field means "unspecified" — distinct from `false`.

```ts
idempotency: { key: 'orderId' }
// or
idempotency: false
```

### `dataClassifications`

Categories of sensitive data this function handles. Registry-typed. Drives compliance review and helps trace PII/payment data flow.

### `featureFlags`

Feature flag IDs that gate this function or change its behaviour. Registry-typed. Helps reviewers understand code-state combinations.

### `externalContracts`

Identifiers for external API contracts this function depends on. Registry-typed. Each ID is intended to point at a contract record (shape, version, last-verified date) maintained outside the spec.

### `owner`

A single `OwnerHandle` (`@name`) indicating who decides on changes. Can be an individual or a team handle.

### `stability`

One of `'experimental' | 'stable' | 'internal' | 'deprecated'`. `'internal'` distinguishes stable-but-not-public-API from public stable. `'deprecated'` pairs with the `deprecation` field.

### `deprecation`

Optional sub-object used when `stability === 'deprecated'`. Carries `replacedBy` (pointer to the replacement, any format) and `sunsetDate` (ISO date).

```ts
stability: 'deprecated',
deprecation: { replacedBy: 'refundOrderV2', sunsetDate: '2026-12-31' },
```

## Fully-loaded example

For reference — most functions sit far below this complexity.

```ts
export const refundOrderMeta = {
  intent: {
    purpose: 'Operator-facing path for resolving payment disputes without manual ledger edits',
    behaviour: 'Reverses the original Stripe payment, marks order refunded, writes an audit row',
  },
  invariants: [
    'order.status === "paid" at entry',
    'refund.amount <= order.total',
    'returns the same Refund for repeated calls with the same orderId',
  ],
  assumedUpstream: [
    'caller authenticated as admin',
    'orderId validated as numeric at API boundary',
  ],
  decisions: ['adr-042'],
  trustBoundary: 'admin-auth-required',
  policies: ['refunds-over-500-need-approval'],
  constraints: [
    { type: 'performance', value: 'p99<500ms', reason: 'admin UI responsiveness' },
    { type: 'compliance', value: 'PCI-DSS-3.2.1', reason: 'payment data handling' },
  ],
  sideEffects: [
    { kind: 'http', target: 'stripe.refunds' },
    { kind: 'db-write', target: 'orders' },
    { kind: 'db-write', target: 'refunds' },
    { kind: 'audit-log' },
  ],
  idempotency: { key: 'orderId' },
  dataClassifications: ['payment'],
  externalContracts: ['stripe-refund-api-v2'],
  owner: '@jason',
  stability: 'stable',
} as const satisfies AgentMeta;
```

## Where markdown still lives

agentmeta replaces the *fact-carrying* role of markdown documentation. It does not replace markdown entirely. The remaining markdown surface is intentionally narrow:

- **This README** — what the project is, why it exists
- **Decision records** (`/decisions/adr-*.md`) — referenced by ID from agentmeta
- **Runbooks** — procedural, human-read, sequential
- **Architecture overview** — the one diagram and elevator pitch
- **CONTRIBUTING** — process docs for collaborators

Everything else — invariants, business rules, ownership, intent — moves into structured form attached to the code it describes.

## Release stages

agentmeta ships in five stages, each independently usable. The full project is the sum, but the value compounds at each step.

| Stage | Deliverable | Headline value |
|-------|-------------|----------------|
| [v0.1](./scope_docs/v0.1-types.md) | npm package: types and decorator | TypeScript checks structural shape and ID references at compile time |
| [v0.2](./scope_docs/v0.2-eslint.md) | ESLint plugin | Editor-time enforcement of co-location, naming, coverage |
| [v0.3](./scope_docs/v0.3-cli.md) | CLI: extract, audit, validate | Cross-file checks: broken references, ownership, stale stability |
| [v0.4](./scope_docs/v0.4-drift.md) | LLM-based drift detection | Nightly CI catches intent-code mismatches |
| [v1.0](./scope_docs/v1.0-intent-validation.md) | Pre-merge intent validation | PRs blocked when changes violate declared invariants |

Each stage adds capability without breaking the previous. A team can adopt v0.1 alone and get real value; v1.0 is the destination, not the prerequisite.

## Companion: skills for agent-assisted adoption

Because annotating a real codebase by hand is impractical — and because metadata only delivers value if it stays true — agentmeta ships agent skills in [`skills/`](./skills) alongside the npm package.

Available now:

- **[`agentmeta-annotate`](./skills/agentmeta-annotate/SKILL.md)** — one-time adoption: sets up the ID registry and adds meta to the functions that warrant it, with built-in guardrails against generating noise
- **[`agentmeta-aware`](./skills/agentmeta-aware/SKILL.md)** — ongoing development: read a function's declared intent before changing it, keep meta in sync with code in the same change, and refuse to silently break declared invariants or trust boundaries

Planned:

- **`agentmeta-extract`** — reads existing markdown docs, READMEs, ADRs, and migrates structured facts into agentmeta, leaving pointers in the source markdown
- **`agentmeta-audit`** — runs the audit checks and proposes fixes for drift, broken references, and coverage gaps

The skills are model-agnostic markdown (`SKILL.md` with minimal frontmatter). They work with Claude, Cursor, Cline, or any agent that reads SKILL.md files. They ship in the repo, not the npm tarball — adoption tooling is deliberately separate from the spec package.

## A note on the docs themselves

The files in `stages/` are agent-maintained. They will drift as the project evolves, and each one carries its own agentmeta-style header declaring its purpose, stability, and the agent skill responsible for keeping it current. See any stage file for the convention.

## Status

Pre-release. The spec is stabilising; v0.1 is the first publishable artefact.

## License

MIT

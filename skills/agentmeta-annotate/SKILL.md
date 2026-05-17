---
name: agentmeta-annotate
description: >-
  Adopt agentmeta in a TypeScript project: set up the augmentable ID registry
  and attach structured intent metadata to the functions that actually warrant
  it. Use when asked to "add agentmeta", "annotate this codebase with
  agentmeta", "adopt agentmeta", or set up function-intent metadata. Model-
  agnostic; works with any agent that reads SKILL.md.
---

# agentmeta-annotate

Bring a codebase onto the agentmeta spec. The output is correct, compiling
metadata on the **minority of functions that earn it** — never blanket
coverage.

## The one rule that governs everything

> If a senior developer reading the code would learn something new from this
> line, it earns its place. Otherwise delete it.

Noise is the failure mode, not under-coverage. A repo with 20 sharp annotations
beats one with 500 that restate types and obvious behaviour.

## Procedure

### 1. Install and set the TypeScript floor

```bash
npm install agentmeta
```

Requires TypeScript ≥ 5.2 (the decorator path uses `Symbol.metadata`). Confirm
`strict` is on in tsconfig — agentmeta's value is compile-time checking.

### 2. Set up the ID registry — get the module gotcha right

Create `types/agentmeta-ids.d.ts` (or anywhere typechecked but **outside**
published `src/` if this project is itself a library):

```ts
// types/agentmeta-ids.d.ts

// LOAD-BEARING. This import makes the file a *module* so the block below is
// module *augmentation*. Without it, a script-only .d.ts silently declares a
// brand-new ambient module: your narrowing has NO effect and TypeScript
// reports NO error. This failure is invisible — never omit this line.
import type {} from 'agentmeta';

declare module 'agentmeta' {
  interface AgentMetaIdRegistry {
    // Narrow only what this project uses. Omitted keys keep package defaults.
    OwnerHandle: '@team-payments' | '@jason';
    DecisionId: 'adr-001' | 'adr-002';
    // Set a key to `never` to assert "this project has none of this category"
    // — any reference then fails to compile. Honest and enforced.
    ExternalContractId: never;
  }
}
```

Verify the augmentation is live before trusting it: temporarily set an
annotation's `owner` to a value outside the union and confirm `tsc --noEmit`
errors. If it passes, the file is not a module — fix the import.

### 3. Select what to annotate

Annotate a function when **at least one** is true:

- Its purpose is not obvious from its name and signature.
- It maintains an invariant a caller could unknowingly break.
- It relies on a caller responsibility it does **not** itself check
  (`assumedUpstream`).
- It crosses a trust boundary (auth, admin, public ingress).
- It has side effects that matter (writes, external calls, money, audit).
- Its shape is dictated by a recorded decision, policy, or contract.
- It is deprecated or its ownership is non-obvious.

Skip: thin wrappers, pure one-liners, getters/setters, anything whose
signature already tells the whole story.

### 4. Choose the attachment pattern

- **Module-level function** → sidecar const named `<functionName>Meta`,
  `export const`, placed **immediately above** the function, ending with
  `as const satisfies AgentMeta`.
- **Class method** → `@agentMeta({ ... })` decorator on the method.

```ts
import type { AgentMeta } from 'agentmeta';

export const refundOrderMeta = {
  intent: {
    purpose: 'Operator path for resolving payment disputes without ledger edits',
    behaviour: 'Reverses the Stripe charge, marks order refunded, writes audit row',
  },
  invariants: ['order.status === "paid" at entry'],
  owner: '@team-payments',
} as const satisfies AgentMeta;

export async function refundOrder(orderId: number): Promise<Refund> { /* ... */ }
```

```ts
import { agentMeta } from 'agentmeta';

class OrdersService {
  @agentMeta({ intent: { purpose: 'Issue a refund from the operator console' } })
  async refund(orderId: number): Promise<Refund> { /* ... */ }
}
```

### 5. Write the meta — start at minimum-viable

Default to **four fields**: `intent.purpose`, `intent.behaviour`,
`invariants`, `owner`. Add more only when a real compliance, security, or
audit need justifies the detail.

Field discipline:
- `purpose` = *why it exists* (the role). `behaviour` = *what it does*
  (the mechanics). Never the same sentence. Either may stand alone.
- `invariants` / `assumedUpstream`: one plain-language condition per entry;
  name the phase ("at entry", "on return") when ambiguous.
- `sideEffects: []` means **declared pure** — distinct from omitting the
  field (unspecified). Same for `idempotency: false` vs omitted.
- Registry-typed fields (`decisions`, `policies`, `owner`, `trustBoundary`,
  …) must use values in the augmented registry, or `tsc` will reject them.
  That rejection is the feature.

### 6. Verify

Run `tsc --noEmit`. It must pass. Fix every registry/shape error — catching
these is the entire point of v0.1. Do not suppress with `any` or `@ts-ignore`.

## Anti-patterns — never produce these

- `behaviour: 'Refunds an order'` on `refundOrder()` — restates the name.
- Restating parameter/return types in prose — the type system has them.
- Annotating every function in a file to look thorough.
- Inventing ADR/policy IDs that don't exist — reference only real records.
- Putting the registry augmentation in a script `.d.ts` (no import) — silent
  no-op.
- Vague filler: "handles the logic", "does the thing", "various operations".

## Report back

State: which functions were annotated and the one-line reason each earned it;
which notable functions were deliberately **skipped** and why; the registry
keys you declared; and the `tsc --noEmit` result. Skipped-and-why matters as
much as annotated.

---
name: agentmeta-aware
description: >-
  Respect and maintain agentmeta while doing normal development in a project
  that already uses it. Use on ANY code-editing task in a repo containing
  agentmeta annotations: read a function's declared intent and invariants
  before changing it, keep the meta in sync with the code in the same change,
  and refuse to silently break declared invariants or trust boundaries.
  Model-agnostic; works with any agent that reads SKILL.md.
---

# agentmeta-aware

agentmeta only delivers value if the metadata stays true. This skill governs
how you behave when editing a project that has adopted it. The governing
principle:

> **Meta and code change together, in the same commit. Stale meta is worse
> than no meta** — it actively misleads the next reader and every downstream
> tool.

## Detect that this skill applies

Activate when any of these are present: `agentmeta` in `package.json`
dependencies; sidecar consts named `<fn>Meta` ending in
`as const satisfies AgentMeta`; `@agentMeta(...)` decorators; a
`declare module 'agentmeta'` registry augmentation.

## Before you change a function

Read its meta first and treat it as a contract, not commentary:

- `intent.purpose` / `behaviour` — what this is *for*. Your change must keep
  it true or update it.
- `invariants` — conditions the code guarantees. Preserve every one, or the
  change is wrong until the invariant is consciously revised.
- `assumedUpstream` — caller responsibilities this function does **not**
  check. Do not "helpfully" add validation the contract says lives upstream;
  do not assume something is checked here that this list says isn't.
- `trustBoundary` — who can reach this. Treat it as a hard constraint when
  changing auth, exposure, or call sites.
- `owner` — who decides. Surface owner-affecting changes for them rather than
  deciding unilaterally.
- `decisions` / `policies` — background that constrains the shape. Read the
  referenced records before reshaping the function.

Use the meta to navigate and reason — don't re-derive intent from the body
when it's already declared.

## While changing it

If your change would violate a declared `invariant`, `assumedUpstream`
clause, or `trustBoundary` — **stop and flag it to the user**. State which
clause, why the change conflicts, and the options (revise the contract vs.
change the approach). Never silently break a declared contract; never quietly
edit an invariant just to make a diff pass.

## After you change it — update the meta in the same change

Map the change to the field it touches:

| Change you made | Update |
|---|---|
| Different/added/removed steps or outcome | `intent.behaviour` |
| The function's role in the system shifted | `intent.purpose` |
| A guaranteed condition changed/added/dropped | `invariants` |
| You moved a check to/from the caller | `assumedUpstream` |
| Added/removed a write, external call, queue, log | `sideEffects` |
| Idempotency gained/lost, or its key changed | `idempotency` |
| Now gated by / freed from a flag | `featureFlags` |
| Reachability/auth context changed | `trustBoundary` |
| Behaviour now driven by a new decision/policy | `decisions` / `policies` |
| Function deprecated or replaced | `stability` + `deprecation` |

Adding a new function that meets the bar (see the annotate philosophy below)?
Add meta for it, following the same conventions.

## Keep references and the registry valid

Referencing a new `DecisionId`/`PolicyId`/`OwnerHandle`/etc. that isn't in
the project's `AgentMetaIdRegistry` will fail `tsc` — that's intended. Add the
value to the registry augmentation, and ensure that file is still a **module**
(`import type {} from 'agentmeta';` present). A script-only `.d.ts` silently
narrows nothing with no error — if registry edits seem to have no effect,
suspect a missing import there first.

## Don't add noise

The same bar applies as when adopting: a line earns its place only if a
senior developer would learn something new from it. Don't pad meta to look
thorough; don't restate types or obvious behaviour. When in doubt about
whether a new function warrants meta at all, prefer none over filler.

## Always verify

After any meta change run `tsc --noEmit`. It must pass. Fix shape and registry
errors directly — never `any`, never `@ts-ignore`. If the project has an
agentmeta audit step, run it too.

## Report back

When you touch annotated code, state plainly: which meta you updated and why,
any invariant/trust-boundary conflict you flagged, and the `tsc --noEmit`
result. If you changed code under a declared contract without updating meta,
that is a bug in your change — call it out.

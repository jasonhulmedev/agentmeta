/**
 * agentmeta's own AgentMetaIdRegistry — the project dogfooding the
 * module-augmentation path on itself.
 *
 * A machine-checked statement about THIS package:
 *   - the sole owner is @jason
 *   - there are no ADRs, trust boundaries, policies, data classifications,
 *     feature flags, or external contracts (it is a zero-runtime spec package)
 *
 * Any annotation that references one of the `never` categories becomes a
 * compile error until this registry is updated — which is the point.
 *
 * NOT shipped: this file lives outside src/ and is absent from
 * package.json "files", so consumers never receive this narrowing. It is
 * enforced only by this project's own `npm run typecheck` (tsconfig.json
 * includes meta/**), with `declare module 'agentmeta'` resolved to source
 * via the tsconfig "paths" mapping.
 *
 * Deliberately left at package defaults: ConstraintType, SideEffectKind —
 * not in use yet; narrowing them to `never` would block future constraint
 * / sideEffect annotations without a registry edit.
 */
// This import is load-bearing, not decoration. It makes this file a *module*
// (not a global script) and resolves 'agentmeta', so the block below is
// treated as module *augmentation* rather than a new ambient module
// declaration that silently shadows and narrows nothing. Drop it and the
// registry override has zero effect with no error — verified by probe.
import type {} from 'agentmeta';

declare module 'agentmeta' {
  interface AgentMetaIdRegistry {
    OwnerHandle: '@jason';
    DecisionId: never;
    TrustBoundaryId: never;
    PolicyId: never;
    DataClassificationId: never;
    FeatureFlagId: never;
    ExternalContractId: never;
  }
}

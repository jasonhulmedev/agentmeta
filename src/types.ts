import type {
  ConstraintType,
  DataClassificationId,
  DecisionId,
  ExternalContractId,
  FeatureFlagId,
  OwnerHandle,
  PolicyId,
  SideEffectKind,
  TrustBoundaryId,
} from './ids.js';

export type Stability = 'experimental' | 'stable' | 'internal' | 'deprecated';

export interface Deprecation {
  readonly replacedBy?: string;
  readonly sunsetDate?: string;
}

export interface Constraint {
  readonly type: ConstraintType;
  readonly value: string;
  readonly reason?: string;
}

export interface SideEffect {
  readonly kind: SideEffectKind;
  readonly target?: string;
}

/**
 * The canonical metadata shape. Every field is optional — agentmeta carries
 * what isn't already in code, and most functions need only a few fields.
 *
 * Attach via:
 *   - `as const satisfies AgentMeta` sidecar const (module-level functions)
 *   - `@agentMeta({...})` decorator (class methods)
 *
 * Field reference: see the package README / scope_docs/v0.1-types.md.
 */
export interface AgentMeta {
  readonly intent?: {
    readonly purpose?: string;
    readonly behaviour?: string;
  };
  readonly invariants?: readonly string[];
  readonly assumedUpstream?: readonly string[];
  readonly decisions?: readonly DecisionId[];
  readonly trustBoundary?: TrustBoundaryId;
  readonly policies?: readonly PolicyId[];
  readonly constraints?: readonly Constraint[];
  readonly sideEffects?: readonly SideEffect[];
  readonly idempotency?: { readonly key: string } | false;
  readonly dataClassifications?: readonly DataClassificationId[];
  readonly featureFlags?: readonly FeatureFlagId[];
  readonly externalContracts?: readonly ExternalContractId[];
  readonly owner?: OwnerHandle;
  readonly stability?: Stability;
  readonly deprecation?: Deprecation;
}

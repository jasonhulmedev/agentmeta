/**
 * Module-augmentable registry of ID types.
 *
 * Consuming projects narrow IDs to the values they actually use:
 *
 *   declare module 'agentmeta' {
 *     interface AgentMetaIdRegistry {
 *       DecisionId: 'adr-001' | 'adr-002' | 'adr-042';
 *       PolicyId: 'refunds-over-500' | 'gdpr-deletion-30d';
 *     }
 *   }
 *
 * Any key not augmented falls back to the package default below. Augmentation
 * is per-key — projects override only the IDs they care about.
 */
export interface AgentMetaIdRegistry {}

/**
 * Starter values for projects that have not yet declared their own IDs.
 * Not part of the public API surface — kept here so the resolved ID type
 * is meaningful out of the box. Once a project augments a key in
 * `AgentMetaIdRegistry`, the augmentation wins for that key.
 */
interface AgentMetaIdDefaults {
  DecisionId: `adr-${number}`;
  TrustBoundaryId:
    | 'public-unauth'
    | 'authenticated-user'
    | 'admin-auth-required'
    | 'internal-service';
  PolicyId: string;
  OwnerHandle: `@${string}`;
  ConstraintType:
    | 'performance'
    | 'compliance'
    | 'cost'
    | 'security'
    | 'availability'
    | 'latency-budget'
    | 'audit';
  SideEffectKind:
    | 'db-read'
    | 'db-write'
    | 'http'
    | 'email'
    | 'queue'
    | 'fs'
    | 'log'
    | 'audit-log';
  DataClassificationId:
    | 'public'
    | 'internal'
    | 'pii'
    | 'payment'
    | 'health'
    | 'secret';
  FeatureFlagId: string;
  ExternalContractId: string;
}

type ResolveId<K extends keyof AgentMetaIdDefaults> =
  K extends keyof AgentMetaIdRegistry
    ? AgentMetaIdRegistry[K]
    : AgentMetaIdDefaults[K];

export type DecisionId = ResolveId<'DecisionId'>;
export type TrustBoundaryId = ResolveId<'TrustBoundaryId'>;
export type PolicyId = ResolveId<'PolicyId'>;
export type OwnerHandle = ResolveId<'OwnerHandle'>;
export type ConstraintType = ResolveId<'ConstraintType'>;
export type SideEffectKind = ResolveId<'SideEffectKind'>;
export type DataClassificationId = ResolveId<'DataClassificationId'>;
export type FeatureFlagId = ResolveId<'FeatureFlagId'>;
export type ExternalContractId = ResolveId<'ExternalContractId'>;

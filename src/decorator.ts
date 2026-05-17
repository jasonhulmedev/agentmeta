import type { AgentMeta } from './types.js';

/**
 * Stage 3 (TC39) class-method decorator that attaches `AgentMeta` to the
 * class's decorator-metadata object. Retrievable at runtime via
 * `SomeClass[Symbol.metadata]?.agentMeta` in runtimes that support
 * `Symbol.metadata` natively (or where it has been polyfilled).
 *
 * Runtimes without `Symbol.metadata` make `context.metadata` undefined; in
 * that case the decorator is a safe no-op and metadata remains available
 * via static AST inspection of the source (the primary consumption path).
 *
 * For module-level functions, prefer the sidecar const pattern instead:
 *
 *   export const refundOrderMeta = { ... } as const satisfies AgentMeta;
 */
export const agentMetaMeta = {
  intent: {
    purpose:
      'The package dogfooding itself: the one function agentmeta v0.1 ships, carrying its own declared intent',
    behaviour:
      'Stage 3 method decorator. Writes the given AgentMeta onto the class decorator-metadata object when the runtime exposes Symbol.metadata; no-ops otherwise. Returns the original method untouched.',
  },
  invariants: [
    'returns the original method reference unchanged (never wraps or replaces it)',
    'never throws when context.metadata is undefined (graceful no-op)',
  ],
  assumedUpstream: [
    'applied only as a class-method decorator (kind === "method"); field/class/accessor placement is unsupported in v0.1',
  ],
  owner: '@jason',
  stability: 'experimental',
} as const satisfies AgentMeta;

export function agentMeta(meta: AgentMeta) {
  return function <T extends Function>(
    value: T,
    context: ClassMethodDecoratorContext,
  ): T {
    if (context.metadata) {
      context.metadata.agentMeta = meta;
    }
    return value;
  };
}

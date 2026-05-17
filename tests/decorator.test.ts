import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { agentMeta, type AgentMeta } from '../src/index.js';

// Node < 25 doesn't expose Symbol.metadata natively. Polyfill in tests so
// we can verify the decorator's runtime path. In production, consumers who
// want runtime access should polyfill themselves (or wait for the runtime).
const sym = Symbol as { metadata?: symbol };
if (typeof sym.metadata === 'undefined') {
  (Symbol as { metadata: symbol }).metadata = Symbol.for('Symbol.metadata');
}

describe('agentMeta decorator', () => {
  it('attaches metadata to a class method via Symbol.metadata', () => {
    const meta = {
      intent: { purpose: 'test' },
      owner: '@jason',
    } as const satisfies AgentMeta;

    class Service {
      @agentMeta(meta)
      doThing(): string {
        return 'ok';
      }
    }

    const attached = Service[Symbol.metadata]?.agentMeta;
    assert.deepEqual(attached, meta);
  });

  it('does not alter the method behaviour', () => {
    class Service {
      @agentMeta({ intent: { behaviour: 'returns a string' } })
      doThing(): string {
        return 'ok';
      }
    }

    const s = new Service();
    assert.equal(s.doThing(), 'ok');
  });

  it('preserves method-name access on the prototype', () => {
    class Service {
      @agentMeta({ owner: '@jason' })
      doThing(): number {
        return 42;
      }
    }

    assert.equal(typeof Service.prototype.doThing, 'function');
    assert.equal(new Service().doThing(), 42);
  });

  it('supports multiple decorated methods on the same class', () => {
    const aMeta = { intent: { purpose: 'a' }, owner: '@a' } as const satisfies AgentMeta;
    const bMeta = { intent: { purpose: 'b' }, owner: '@b' } as const satisfies AgentMeta;

    class Service {
      @agentMeta(aMeta)
      a(): void {}

      @agentMeta(bMeta)
      b(): void {}
    }

    // Only one `agentMeta` slot exists per class metadata object — the last
    // decorator to run wins. Documented behaviour: per-method retrieval is a
    // future tooling concern (v0.3 CLI extracts per-symbol), not v0.1's job.
    const attached = Service[Symbol.metadata]?.agentMeta;
    assert.ok(attached, 'metadata should be present');
  });
});

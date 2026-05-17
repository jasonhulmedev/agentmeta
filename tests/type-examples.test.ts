import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AgentMeta } from '../src/index.js';

// These tests exist mainly to keep these example shapes inside the type-check
// pass. If they compile, the type contract holds; the runtime asserts are
// trivial guards on the resulting value.

describe('AgentMeta type contracts', () => {
  it('minimum-viable meta typechecks', () => {
    const refundOrderMeta = {
      intent: {
        purpose: 'Operator-facing path for resolving payment disputes',
        behaviour: 'Reverses Stripe payment, marks order refunded, writes audit row',
      },
      invariants: ['order.status === "paid" at entry'],
      owner: '@jason',
    } as const satisfies AgentMeta;

    assert.equal(refundOrderMeta.owner, '@jason');
    assert.equal(refundOrderMeta.invariants.length, 1);
  });

  it('fully-loaded meta typechecks', () => {
    const refundOrderMeta = {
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

    assert.equal(refundOrderMeta.sideEffects.length, 4);
    assert.equal(refundOrderMeta.idempotency.key, 'orderId');
  });

  it('declared-pure shape (empty sideEffects) typechecks', () => {
    const calculateTotalMeta = {
      intent: { behaviour: 'Sums line-item amounts; pure' },
      sideEffects: [],
    } as const satisfies AgentMeta;

    assert.equal(calculateTotalMeta.sideEffects.length, 0);
  });

  it('explicitly non-idempotent shape typechecks', () => {
    const sendEmailMeta = {
      idempotency: false,
    } as const satisfies AgentMeta;

    assert.equal(sendEmailMeta.idempotency, false);
  });

  it('deprecation pairs with stability', () => {
    const oldMeta = {
      stability: 'deprecated',
      deprecation: {
        replacedBy: 'newFunction',
        sunsetDate: '2026-12-31',
      },
    } as const satisfies AgentMeta;

    assert.equal(oldMeta.stability, 'deprecated');
    assert.equal(oldMeta.deprecation.replacedBy, 'newFunction');
  });
});

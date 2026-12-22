import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createOpenTelemetrySqsWorkerMetricsAdapter,
  injectTraceContextIntoSqsMessageAttributes,
} from '@idenstra/messaging-runtime/observability';
import { type Context, metrics, ROOT_CONTEXT, type TextMapPropagator, TraceFlags, trace } from '@opentelemetry/api';

test('packed observability helpers accept consumer-owned API types and context', () => {
  const spanContext = { traceId: '11'.repeat(16), spanId: '22'.repeat(8), traceFlags: TraceFlags.SAMPLED };
  const parent = trace.setSpanContext(ROOT_CONTEXT, spanContext);
  const traceparent = `00-${spanContext.traceId}-${spanContext.spanId}-01`;
  const propagator: TextMapPropagator = {
    inject(ctx, carrier, setter) {
      assert.deepEqual(trace.getSpanContext(ctx), spanContext);
      setter.set(carrier, 'traceparent', traceparent);
    },
    extract(ctx) {
      return ctx;
    },
    fields() {
      return ['traceparent'];
    },
  };
  const carrierContext: Context = parent;
  const attributes = injectTraceContextIntoSqsMessageAttributes({ propagator, carrierContext });
  assert.equal(attributes.traceparent?.StringValue, traceparent);
  const adapter = createOpenTelemetrySqsWorkerMetricsAdapter({ meter: metrics.getMeter('packed-consumer') });
  assert.equal(typeof adapter.onEvent, 'function');
});

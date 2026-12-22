# #96 — OpenTelemetry SDK 3 development and proof stack

## Context and desired state

[Issue #96](https://github.com/idenstra/messaging-runtime/issues/96) covers the OpenTelemetry part of Dependabot #92.
Align the API, SDK, and exporters; update the examples and proofs. Preserve the library's optional API peer,
runtime dependencies, public entrypoints and types, telemetry contract, and message behavior. Keep the unpublished
1.1.0 release target.

## Plan and acceptance

1. Align API 1.10, stable SDK 3.2, and HTTP exporters 0.303. Port the tracing fixture and example using the SDK 3 provider and processors, following the [upstream migration guide](https://github.com/open-telemetry/opentelemetry-js/blob/main/doc/3.x/migration-guide.md).
2. Prove packed consumers against API 1.9 and 1.10 and without optional peers. Keep Nest 11/12 and Node 24/26 coverage.
3. Run strict package verification, full and production npm audits, LocalStack and SigNoz E2E. Verify shutdown-only export and existing metrics, traces, propagation, and failure coverage.
4. Open one draft PR. Do not request reviews, merge, tag, publish, or close Dependabot PRs. No live AWS proof in this draft; the existing release workflow owns it.

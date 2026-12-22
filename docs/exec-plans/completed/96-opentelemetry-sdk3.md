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

## Proof and handoff

- Strict installs on Node 24.18.0 and 26.15.1; full and production npm audits report zero findings. The lockfile comparison shows no changes outside the OpenTelemetry development dependency graph.
- Strict harness: 70 validator tests, 135 package tests, four API reports, export snapshot, benchmark smoke, and package dry run.
- Packed fixture matrix on both Node versions: no optional peers, API 1.9.1 and 1.10.0 declarations and propagation, and Nest 11/12 application-context lifecycle.
- LocalStack: 22 passed. Native redrive passed; the emulator could not assert the optional post-cancel status. SigNoz: six passed, including export of buffered metrics and traces on provider shutdown without an explicit flush. The runner now probes OTLP/HTTP readiness before warmup rather than treating an open TCP port as ready.
- No runtime SDK dependency, peer range, schema, or supported entrypoint changed. The draft leaves the unpublished 1.1.0 release and live release proof to the maintainer.

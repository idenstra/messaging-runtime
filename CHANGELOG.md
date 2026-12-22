# Changelog

All notable changes to `@idenstra/messaging-runtime` are tracked here.

Format rules:

- release sections use `## [x.y.z] - YYYY-MM-DD`
- the `package.json` version must have a matching changelog section before release
- breaking changes must be called out explicitly in the matching release notes

## [Unreleased]

## [1.1.0] - 2026-12-21

- Add NestJS 12.0.1+ compatibility within major 12 while preserving NestJS 11 and Node.js 24+.
- Refresh the SNS/SQS SDK and remediate development dependency advisories without changing the package exports or queue semantics.
- Update observability examples and verification to OpenTelemetry SDK 3. The library still accepts OpenTelemetry API 1.9 and 1.10.

## [1.0.0] - 2026-08-06

Initial public release.

### Included

- AWS SQS worker runtime with bounded concurrency, buffering, heartbeats, handler timeouts, controlled shutdown, and explicit keep/delete behavior
- SQS JSON, string, and SNS-over-SQS route factories plus lifecycle-aware worker hosts for plain Node.js and NestJS services
- SQS and SNS publishers, resolver and discovery helpers, message-attribute builders, batch operations, queue inspection, and native DLQ redrive
- OpenTelemetry metrics and tracing helpers with W3C trace propagation
- deterministic tests, benchmark tooling, LocalStack proof, observability proof, and live AWS smoke validation
- four supported import surfaces: package root, `core`, `nest`, and `observability`

### Compatibility

- Node.js `>=24`
- conservative Semantic Versioning for the complete documented `1.x` contract
- deprecation before removal, with removals limited to a later major release

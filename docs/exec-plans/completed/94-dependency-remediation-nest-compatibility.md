# #94 — Dependency remediation and Nest compatibility

## Context and scope

[Issue #94](https://github.com/idenstra/messaging-runtime/issues/94) consolidates Dependabot #92 and #93 from main at `98a46da`. Keep the existing public import surface, Node baseline, optional peers, and queue semantics. Coordinate with #69 and [CDP #328](https://github.com/idenstra/CDP/issues/328) without closing either.

## Decisions and acceptance

- Resolve GitHub advisory ranges across every lockfile copy and clear full and production npm audits. Update compatible dependencies without forced installs or a mixed OpenTelemetry upgrade.
- Publish no artifact in this change. Prepare 1.1.0 with official Nest 11 and 12 support; Nest 9 and 10 are exploratory only.
- Prove the installed tarball and declarations in isolated consumers, including real Nest lifecycle and settlement, failure propagation, and root/core without optional peers. Keep hosted checks independent of AWS credentials.

## Steps and proof

Refresh and audit the lockfile, then add the compatibility matrix and release metadata separately.

### Dependency findings

| Package | GitHub alert IDs | Base → candidate |
| --- | --- | --- |
| `fast-uri` | 5–8, 10–13 | 3.1.5 → 3.1.9 |
| `minimatch` | 14 | 10.2.3 → 11.0.21 |
| `brace-expansion` | npm audit | 5.0.9 → 5.1.6 |
| `semver` | npm audit | 7.7.4 → 7.8.6 |

All nine GitHub advisory ranges were matched against every copy in both locks: all matched the base and none match the candidate. Full npm audit: 9 → 0; production only: 0 → 0. The two development-only `semver` overrides can be removed once API Extractor and Rush Stack's Node Core Library resolve a patched version without them; rerun clean install, audits and API reports.

### Compatibility and local proof

- Node 24.18.0 and 26.15.1: strict installs, declarations and three lifecycle/logger cases per Nest version passed for 11.0.0, 11.2.14, 12.0.1 and 12.7.4. The consumer projects used TypeScript 5.9 on Nest 11 and TypeScript 6 on Nest 12, with full declaration checks.
- Nest 9.4.3 and 10.4.22: exploratory boot, work and shutdown passed on both Node versions. A clean strict install rejected each as an unsupported peer, as intended. No builds or checks force a peer resolution.
- The peer-free tarball fixture loads root, core and the Nest adapter without optional peers, and verifies that observability needs its consumer-owned dependency. The supported fixtures load observability with that peer present.
- LocalStack E2E: 22 tests passed; the existing conditional post-cancel state assertion was not available in the emulator. Local SigNoz/OTLP: all six observability flows passed. Each lane used its own disposable services. No live AWS smoke or publication.

The compatible changes from #92 and the security update from #93 are in the candidate graph. Do not close #92 as fully superseded unless the intentionally deferred OpenTelemetry family update has separate ownership; the candidate keeps the existing compatible family rather than importing the bot's mixed versions.

## Handoff

Leave review and merge to the maintainer. Recheck GitHub alerts after merge before closing superseded bots. Tagging and publishing require the documented manual release workflow and its existing live AWS proof.

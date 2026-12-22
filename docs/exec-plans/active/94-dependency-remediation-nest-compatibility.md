# #94 — Dependency remediation and Nest compatibility

## Context and scope

[Issue #94](https://github.com/idenstra/messaging-runtime/issues/94) consolidates Dependabot #92 and #93 from main at `98a46da`. Keep the existing public import surface, Node baseline, optional peers, and queue semantics. Coordinate with #69 and [CDP #328](https://github.com/idenstra/CDP/issues/328) without closing either.

## Decisions and acceptance

- Resolve GitHub advisory ranges across every lockfile copy and clear full and production npm audits. Update compatible dependencies without forced installs or a mixed OpenTelemetry upgrade.
- Publish no artifact in this change. Prepare 1.1.0 with official Nest 11 and 12 support; Nest 9 and 10 are exploratory only.
- Prove the installed tarball and declarations in isolated consumers, including real Nest lifecycle and settlement, failure propagation, and root/core without optional peers. Keep hosted checks independent of AWS credentials.

## Steps and proof

Refresh and audit the lockfile, then add the compatibility matrix and release metadata separately. Run the strict deterministic harness, Node 24/26 compatibility matrix, and independent LocalStack and observability gates. Record precise results and outstanding limitations here before closeout.

## Handoff

Leave review and merge to the maintainer. Recheck GitHub alerts after merge before closing superseded bots. Tagging and publishing require the documented manual release workflow and its existing live AWS proof.

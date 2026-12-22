# #98 — Isolate release registry preflight

## Scope

[Issue #98](https://github.com/idenstra/messaging-runtime/issues/98) fixes a false duplicate-version result when
the GitHub Packages scope mapping redirects the public npm lookup. The staged artifact and tag stay immutable.

## Implementation and proof

- Keep GitHub Packages host authentication in preflight without setting a scope-wide registry. This repairs
  promotion of existing tags whose validator uses only the default registry option.
- In new validators, explicitly route both the scope and default registry for each version query. Verify with
  a real npm client and a local registry fixture that one version can exist in staging and be absent from public.
- Run the release validator tests and strict harness. Leave the release workflow undispatched. Once the fix is
  on `main`, start a fresh npm promotion for the existing tag, not a GitHub Packages republish or a retry of the
  old workflow run.

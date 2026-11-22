# 2026-11-22 — Retire REQ-033 parameter-layout policy

- Type: Policy maintenance
- Scope: Tightscript syntax-style policy
- Context and evidence: GitHub issue #4 reports that Prettier-formatted short parameter lists pass Prettier but fail REQ-033. Before this change, the syntax-style validator reported REQ-033 for multi-parameter function-like constructs, with dedicated CLI and diagnostic-property coverage.
- Decision or change: Retired Tightscript REQ-033. Removed its validator logic, current requirement and author-guide text, and REQ-033-specific tests and diagnostic fixture. Kept REQ-031 and REQ-032 unchanged; added no replacement tests or Prettier integration. Preserved historical Development Log entries. Posted the agreed scope update as a comment on issue #4 and left the issue open for review.
- Observed result: `npm test` passed all 286 tests with zero failures. `node --check` passed for the changed validator and test files. `git diff --check` passed. The issue comment is https://github.com/BobBurton9000/tightscript/issues/4#issuecomment-7083313677.

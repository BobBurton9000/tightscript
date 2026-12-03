# 2026-12-03 — Align Tightscript DTO State Rules with the Constitution

- Type: Policy maintenance
- Scope: Class-state validation, REQ-022 and constructor parameter-property validation
- Context and evidence: Tightscript's DTO exception accepted public constructor parameter properties and treated methods as disqualifying the exception. The TypeScript Constitution requires DTOs to use private instance fields and public query methods, and prohibits constructor parameter properties. The user approved changing only the DTO-related Tightscript policy while leaving all other Tightscript rules unchanged.
- Decision or change: Removed the DTO privacy exception so REQ-022 applies to every class. Retired REQ-023 and introduced REQ-040 to prohibit constructor parameter properties with any visibility modifier. Updated the validator, class-state requirements, author guide, CLI tests, and diagnostic-property fixture. Added passing coverage for a DTO with private fields and public query methods.
- Observed result: `npm test` passed all 285 tests. `node --check` passed for `bin/private-state-validator.js`, `test/cli-private-state.test.js`, and `test/cli-diagnostics-property.test.js`. `git diff --check` passed. `npx tightscript` was not run because this repository has no `tightscript.config.json`; the CLI behaviour was exercised through the full test suite.

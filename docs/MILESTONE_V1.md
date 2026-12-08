# AccessRoute v1: portable itineraries and verified report exports

## Review boundary

Implementation baseline: [2665297b48e6c0e9698e78f6e8410ab2ea80441c](https://github.com/amzar1st/AccessRoute-/commit/2665297b48e6c0e9698e78f6e8410ab2ea80441c), the repository head inspected on 8 December 2026. That commit contains the original Project app and StudioNet deployment.

The owner confirmed that the Project is accepted. The exact source snapshot used by the rewarded review has not been independently established. This implementation baseline must not be represented as a verified rewarded boundary. If stewards reviewed a different snapshot, attach that immutable source and compare it with this milestone before claiming novelty relative to the reward.

## New workflow

- Download and re-import versioned itinerary JSON, preserving evidence mode, UTC departure seconds, route topology, minute offsets and equipment IDs.
- Reject oversized files, unknown formats or versions, unsupported modes, disconnected or overlapping legs, invalid equipment and route/leg limits before changing the planner. Imported files cannot override deployment configuration or supply a request ID.
- Compute the report SHA-256 using the deployed contract's canonical JSON rules after reading latest finalized state. A mismatch blocks display and download; obsolete asynchronous reads cannot enable export for another record.
- Download a report bundle containing the verified report, commitment, chain ID, configured contract address, sender-scoped record key and export time. The bundle explicitly states that a matching digest alone is not independent proof of finality.
- Invalidate prepared Studio arguments when the itinerary changes so the user prepares a fresh transaction.

## Deployment continuity

Contract address: `0x2CF552BC6611Bb8B9f17C70832f3Ab1530026742` (StudioNet, chain 61999).

`contracts/access_route.py`, `web/config.json`, existing sample transactions and evidence fixtures are unchanged. No redeployment or on-chain write was performed for this update. Existing finalized records remain readable through `get_verdict`.

## Verification

- `npm test`: 14 Python tests and 7 JavaScript tests pass, including malformed imports, round trips preserving seconds, canonical ASCII serialization, altered report rejection and export provenance.
- `node --check web/app.mjs`: passes.
- `npm run build`: passes locally using available esbuild 0.28.2 and the project's genlayer-js 1.1.8. The lockfile remains unchanged at esbuild 0.27.2; the exact locked installation was unavailable in the local offline cache. GitHub CI runs `npm ci`, tests and the build using the lockfile.

The public hosted frontend and current on-chain receipts were not reverified or republished during this update. Review the code through the milestone pull request; do not cite the existing hosted app as evidence that these new controls have been deployed.

## Manual review

1. Build and serve `dist/` over localhost. Download the sample itinerary, change the planner, then import it and confirm the original two routes return.
2. Import a malformed or oversized file and confirm the current planner remains intact.
3. Read a finalized sample; check the commitment verification message and download the report. Compare its contract and record key with the lookup.
4. Edit a prepared itinerary and confirm the Studio handoff is hidden until preparation runs again.

## Submission text (under 1,000 characters)

Added a portable itinerary workflow: download and import versioned JSON with evidence mode, exact UTC departure, connected legs and elevator IDs. Imports validate file size, schema, route limits, timing and equipment before replacing the planner. Added client-side SHA-256 verification of reports read from finalized GenLayer state; mismatches block display and export. Verified report downloads include the decision commitment, contract address, chain ID, record key and export time, with clear limits on offline proof. Editing a plan invalidates prepared Studio arguments. Added regression tests for import validation, round trips, canonical serialization, tampering and export provenance. All 21 tests pass. The existing contract address and contract source remain unchanged; no redeployment was required. The linked comparison documents changes from implementation baseline 2665297; the rewarded review snapshot still needs confirmation.

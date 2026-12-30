# CNS Lifecycle Assurance — Verification & Test Scenarios

This document defines end-to-end functional, governance, and boundary test scenarios to verify that **CNS Lifecycle Assurance** operates as intended across its React/TypeScript frontend, Rust/Tauri commands, and SQLite persistence layer.

---

## Automated Baseline Checks

Before running manual UI/workflow scenarios, verify the build, TypeScript types, Rust compilation, and unit tests:

```powershell
# Frontend typecheck, build, and Vitest unit tests
cd CNSLifecycleAssurance
npm run build
npm test

# Backend Rust check & test compilation
$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"
cd CNSLifecycleAssurance\src-tauri
cargo test
```

**Expected:**
- `tsc && vite build` exits with code `0`.
- `vitest run` passes all 3 tests in `src/data/frameworksAndRegs.test.ts` (deterministic `R = C × E × T × M`, 9-category lifecycle cost summation, assessment completeness & 4 meeting minute templates).
- `cargo test` compiles cleanly with exit code `0`.

---

## Scenario 1: Sample Portfolio, Dataset Portability & Blank Reset

**Objective:** Verify sample loading, JSON export/import round-trip, and clean workspace reset.

1. Click **Load Syldavia Sample** (`load_sample_cns_data`) in the top bar.
2. **Verify:**
   - Portfolio loads **3 Control Centres**, **3 Adjacent FIRs**, **6 Airports**, **9 Radars**, **6 Main + 3 Fallback A/G Sites**, **18 Airband Frequencies**, grouped **Equipment Types**, and an initial `Pending` Triggered Review in the persistent footer banner.
3. In **Administration & Audit**, click **Export Dataset (.json)** (`export_dataset_json`), then click **New Blank Dataset** (`clear_workspace_dataset`), then **Import Dataset (.json)** (`import_dataset_json`).
4. **Verify:**
   - Blank dataset clears all portfolio tables (`assets`, `equipment_types`, `assessments_v2`, `considerations`, `triggered_reviews`, etc.).
   - Re-importing the exported JSON restores all records, Equipment Types, and deployment verification rows identically.

---

## Scenario 2: Domains, Locations, Equipment Types & Orphan Review Queue

**Objective:** Verify configurable domains/locations, Equipment Type linkage, and safe orphaning when a domain or location is deleted.

1. Navigate to **CNS Portfolio → Domains & Locations**.
2. Create a new CNS Domain (e.g., `Datalink Test`) and a new Location with optional **Latitude**, **Longitude**, and **Altitude (m)** (`upsert_cns_location`).
3. Navigate to **CNS Portfolio → Equipment Types** and create a new Equipment Type (e.g., `EQ-TEST — Test VHF Transceiver`, `upsert_equipment_type`).
4. Navigate to **CNS Portfolio → Assets & Dependencies**, register a new deployed asset linked to that Equipment Type, Domain, and Location (`upsert_asset`), and verify it appears in the table.
5. Open the **Edit Asset** modal on an existing asset and verify you can update `equipmentTypeId`, `hardwareRev`, `softwareVersion`, `designAuthority`, `conformityRoute`, `certificateRef`, `sparesStatus`, and `endOfSupportDate`.
6. Delete the newly created Location (`delete_cns_location`) or Domain (`delete_cns_domain`).
7. **Verify:**
   - The linked asset is **not** silently deleted; an item appears in the **Orphaned Equipment Review Queue** (`Pending Review`).
   - Reassign the asset's Domain/Location via Edit Asset and mark the orphan queue item **Resolved** (`resolve_orphan_review`).

---

## Scenario 3: Equipment-Type Assessments, Immutable Versioning & Shared Risks

**Objective:** Verify that risks, assessments, and reviews are attached to **Equipment Types** (shared across deployed instances) and that approved assessments are immutable.

1. Navigate to **Assessments** (`AssessmentsView`).
2. Select an **Equipment Type** (e.g., `Thales STAR 2000 / RSM 970S`) and confirm the header displays the count and codes of all deployed asset instances using that type.
3. Save a `Draft` assessment (`upsert_assessment`), verify `R = C × E × T × M` and deterministic completeness percentage update.
4. Change `approvalState` to `Approved` and save.
5. Attempt to modify a field on the `Approved` assessment and save.
   - **Expected:** Rust `upsert_assessment` rejects modification (`Approved assessments are immutable. Create a new version (v+1) to amend.`).
6. Click **Create New Version (v+1)** (`create_new_assessment_version`).
   - **Expected:** Previous version becomes `Superseded` and a new `Draft` `v+1` is created.
7. Navigate to **Considerations & Risks** (`ConsiderationsView`), create a new Consideration selecting **multiple Equipment Types** (`equipmentTypeIds`).
   - **Expected:** The Consideration card displays badges for every linked Equipment Type and the total count of deployed asset instances covered.

---

## Scenario 4: Triggered Reviews, Persistent Footer Banner & Sign-Off Modal

**Objective:** Verify automatic review triggers, non-dismissible footer banner, and SQLite record verification upon sign-off.

1. With `Pending` reviews present, navigate across multiple tabs (Dashboard, Portfolio, Evidence, Reports).
   - **Expected:** The amber footer banner remains visible at the bottom of the window and cannot be dismissed without completing the reviews.
2. In **CNS Portfolio → Equipment Types**, create or update an Equipment Type with lifecycle status `End of support announced` (or save a `High`/`Critical` assessment in **Assessments**).
   - **Expected:** A `Pending` review is automatically queued on that `equipment_type` (never duplicated per individual deployed asset instance).
3. Click **Review & Sign Off** on the footer banner to open `ReviewSignOffModal`.
4. Click **Trigger Manual Periodic OMP Review** (`trigger_manual_review`).
   - **Expected:** A `Periodic OMP Review` entry appears in the Pending list.
5. Enter reviewer identity and review notes, then click **Complete & Verify Record** (`complete_triggered_review`) for each pending review.
   - **Expected:** Backend verifies the target record exists in SQLite (`verified_record_present = 1`), marks the review `Completed`, logs an audit event, and once all `Pending` reviews are completed, the footer banner clears.

---

## Scenario 5: Evidence Library & Original File Attachments

**Objective:** Verify evidence quality separation, unchanged file attachment hashing, and claim traceability.

1. Navigate to **Evidence Library** (`EvidenceView`).
2. Create an Evidence record with distinct **Source Authority**, **Verification Status**, and **Temporal Validity** values.
3. Attach an original `.txt`, `.md`, `.csv`, or `.pdf` file (`attach_original_file`).
   - **Expected:** File is copied unchanged to `<appDataDir>/evidence_files/`, a SHA-256 hash is computed and displayed, and text files show an extracted preview.
4. Add two separate **Evidence Claims** (`upsert_claim`) linked to the evidence record and toggle verification on only one claim.
   - **Expected:** Verified vs. unverified claims remain independently tracked.

---

## Scenario 6: Resolution Planning, RBAC, Segregation of Duties & SHA-256 Seal

**Objective:** Verify 9-category lifecycle cost, role restrictions, Finance funding approval, and decision sealing.

1. Navigate to **Resolution & Decisions** (`ResolutionDecisionsView`).
2. Select one or more **Equipment Types** in the Resolution Option form and confirm the impacted deployed asset instances auto-populate.
3. Enter values across all 9 cost categories and add the option (`upsert_resolution_option`).
   - **Expected:** Total lifecycle cost equals the exact deterministic sum of all 9 categories (`€k`).
4. **RBAC Negative Test:** In **Administration & Audit** (or Settings), switch active role to `Finance` or `Procurement`, then attempt to save an Assessment in **Assessments**.
   - **Expected:** Rust `upsert_assessment` denies the write (`RBAC Denied`).
5. **Segregation of Duties Negative Test:** Create a Decision owned by `Obsolescence Manager`, switch active role to `Obsolescence Manager`, and attempt to click **Approve & Seal SHA-256** (`sign_decision`).
   - **Expected:** Rust `sign_decision` blocks self-approval (`owner == signed_by` / active role).
6. Click **Approve Funding (Finance)** (`approve_decision_funding`) and record the Finance authority.
7. Switch active role to `Decision authority` and click **Approve & Seal SHA-256**.
   - **Expected:** Decision transitions to `Approved`, `pinnedRefsJson` captures assessment/regulatory versions, and a non-empty `sealHash` is displayed.

---

## Scenario 7: Remedial Actions & Per-Instance Deployment Verification Gate

**Objective:** Verify that remedial actions target Equipment Type(s) and their deployed instances, and cannot be completed until every impacted deployed asset is verified.

1. Navigate to **Actions & Monitoring** (`ActionsView`).
2. Create a remedial action selecting an **Equipment Type** that has multiple deployed asset instances (e.g., `RAD-01`, `RAD-02`, `RAD-03`).
   - **Expected:** The created action card lists a **Per-Instance Deployment Verification** row for each impacted deployed asset.
3. Enter overall verification evidence, leave at least one impacted asset instance as `Pending` or `In Progress`, and change the action status dropdown to `Completed`.
   - **Expected:** Rust `upsert_action` rejects the transition (`Per-Asset Deployment Verification Required: N impacted deployed asset(s) are not yet marked 'Deployed & Verified' with evidence and verifier.`).
4. For each impacted deployed asset row (or mark non-impacted ones `Not Applicable`), set status to `Deployed & Verified`, enter `Verified by` and site acceptance evidence, and click **Save**.
5. Change the action status to `Completed`.
   - **Expected:** Action saves as `Completed` and automatically triggers a `Post-Intervention` review in the footer banner.

---

## Scenario 8: EU 2017/373 Safety Case Boundary & Regulatory Update Queue

**Objective:** Verify that Regulation (EU) 2017/373 cannot be recorded as compliance evidence and regulatory updates do not silently alter assessments.

1. Navigate to **Frameworks & Regulatory Library** (`LibraryView`).
2. Inspect the **Regulatory Applicability Matrix** source dropdown.
   - **Expected:** `Regulation (EU) 2017/373` is excluded (`nonSafetyCaseRegs`) and the boundary notice directs 2017/373 items to **Considerations** for the ANSP Safety Case.
3. *(Backend guard check)*: Any call to `upsert_reg_applicability` with `regSourceId = "EU-2017-373"` is rejected by Rust.
4. Queue a regulatory update (`queue_reg_update`) and click **Accept** (`resolve_reg_update`).
   - **Expected:** Existing approved assessments remain untouched, and a `Regulatory Update` review is queued in the persistent footer banner.
5. Update and save the **Obsolescence Management Plan (OMP) Policy** (`save_omp_policy`).

---

## Scenario 9: Meeting Minutes (BM25 Search), Reports, Audit Log & AI Assistant

**Objective:** Verify BM25 search, report generation, tamper-evident audit logging, and non-editorial AI controls.

1. Navigate to **Meeting Minutes** (`MeetingMinutesView`), create a minute using one of the 4 templates, and search for a keyword in the BM25 search bar (`search_meeting_minutes_bm25`).
   - **Expected:** Matching minutes are returned ranked by BM25 relevance score.
2. Navigate to **Reports & Assurance** (`ReportsView`) and switch across all 5 report types.
   - **Expected:** Equipment Type names, shared Considerations, and per-instance `Deployed & Verified` counts render cleanly without raw UUID fallbacks.
3. Navigate to **Administration & Audit** (`AdminAuditView`) and inspect the audit trail.
   - **Expected:** Every mutation (`ASSET_UPSERTED`, `EQUIPMENT_TYPE_UPSERTED`, `TRIGGERED_REVIEW_COMPLETED`, `DECISION_SIGNED_AND_SEALED`, etc.) is logged with actor, timestamp, and hash chain.
4. Open **Settings**, enable **Strict Offline Mode**, and attempt to run an AI challenge with provider set to `gemini`.
   - **Expected:** Blocked by Rust before any network call. When run against a local endpoint (e.g., LM Studio), AI observations appear in the drawer and require explicit human disposition (`Addressed`, `Dismissed`, `Deferred`, `Requires further evidence`, `Not applicable`) with a recorded rationale.

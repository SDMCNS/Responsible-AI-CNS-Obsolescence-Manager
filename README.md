# Responsible.ai — CNS Lifecycle Assurance

> **Evidence-led obsolescence management and lifecycle governance for safety-critical Communication, Navigation, and Surveillance (CNS) infrastructure.**

**CNS Lifecycle Assurance** is a local-first desktop application built with **Tauri 2**, **React + TypeScript**, **Tailwind CSS**, **Rust**, and **SQLite**. It provides Air Navigation Service Providers (ANSPs) and CNS engineering teams with a structured, auditable workspace to inventory CNS assets, gather verified evidence, assess obsolescence exposure, evaluate resolution strategies, and record accountable decisions.

---

## Key Capabilities

### 1. Portfolio Dashboard & Dependency / Risk Map
- **Consolidated Overview:** Tracks CNS assets, equipment types, assessed vs. unassessed coverage, critical/high exposure counts, lifecycle support distribution, intervention horizons, open regulatory items, and management attention items—all clickable to drill down to underlying records.
- **No Composite Safety Score:** Deliberately avoids computing an overall organisational safety score from obsolescence data; safety risk remains within the ANSP Safety Management System (SMS).
- **Filterable Dependency & Risk Map:** Group assets by **CNS Domain**, **Location**, or **Risk Level**, filter by domain, location, risk tier, or sub-parts, and inspect upstream/downstream dependencies.

![Portfolio Dashboard](screenshots/Portfolio%20view.png)

![Dependency and Risk Mapping](screenshots/Dependency%20and%20risk%20mapping.png)

### 2. Configurable CNS Domains, Locations, Equipment Types & Asset Hierarchy
- **Equipment Types & Deployed Instances:** Separate **Equipment Types** (shared risk, assessment, and review baselines) from **Deployed Asset Instances** across sites.
- **User-Definable Domains:** Pre-seeded with *Ground-Ground Comms*, *Air-Ground Comms*, *Data Comms*, *Networks*, *Navigation*, *Surveillance*, and *Supporting Infrastructure*, with full create/edit/delete support.
- **User-Definable Locations:** Supports *Control Centres*, *Airports*, *Radar Sites*, *Main/Fallback A/G Sites*, *Adjacent FIRs*, and *Network Nodes* with optional **Latitude**, **Longitude**, and **Altitude (m)** coordinates.
- **Main Assets, Sub-Parts & Common-Mode Detection:** Assets belong to a domain, link to one or more locations, support parent/sub-part hierarchies, and automatically surface shared/common-mode dependencies.
- **Orphaned Equipment Review Queue:** Deleting a domain or location orphans affected assets into a review queue so they can be reassigned or removed safely.

![Domains and Locations View](screenshots/Domains%20and%20locations%20view.png)

### 3. Evidence Library & Original File Attachments
- **Separated Evidence Dimensions:** Tracks *Source Authority*, *Verification Status*, and *Temporal Validity* independently.
- **Original File Attachments:** Attach original files unchanged into `<appDataDir>/evidence_files/` with SHA-256 verification and text previews for `.txt`, `.md`, `.csv`, `.json`, and `.log` files.
- **Claim Traceability:** Link atomic claims to evidence records and toggle individual claim verification.

![Evidence Library](screenshots/Evidence%20Library.png)

### 4. Dual-Dimension Obsolescence Assessments, Considerations & Triggered Reviews
- **Independent Dimensions:** *Lifecycle Status* and *Obsolescence Exposure* are assessed independently per Equipment Type—obsolete equipment is never automatically assumed unsafe or in need of replacement.
- **Shared Considerations & Uncertainties:** Track established issues, potential issues, assumptions, dependencies, and regulatory questions shared across one or more Equipment Types.
- **Deterministic Prioritisation & Immutable Versioning:** Computes `R = C × E × T × M` (or configurable weighted sum) and deterministic readiness completeness in Rust; `Approved` assessments are locked and amendments create `v+1` while marking prior versions `Superseded`.
- **Triggered Reviews & Persistent Footer Banner:** Automatically flags required reviews (Lifecycle Exposure, Periodic Assessment, Regulatory Update, Post-Intervention, or manual Periodic OMP) in a persistent footer banner until signed off with SQLite record verification.

![Considerations and Uncertainty Tracker](screenshots/considerations%20and%20uncertainty%20tracker.png)

![Triggered Review Sign-Off Modal](screenshots/Triggered%20review%20modal.png)

### 5. Resolution Planning, Decisions, Actions, Minutes & Governance
- **9-Category Lifecycle Cost & Weighted Criteria:** Models Continued Support, Maintenance, Spares, Mitigation, Replacement, Transition, Training, Decommissioning, and Residual Support costs alongside weighted evaluation criteria, targeting specific Equipment Type(s) and their impacted deployed instances.
- **Governance Decisions, Finance Funding & SHA-256 Seals:** Enforces Rust-level RBAC and Segregation of Duties (owners cannot self-approve), records Finance funding approval, and pins assessment and regulatory versions into the SHA-256 decision seal.
- **Intervention Actions & Per-Instance Deployment Verification:** Tracks remedial rollouts across each impacted deployed asset instance and blocks marking an action `Completed` until every applicable instance is `Deployed & Verified` with evidence.
- **Templated Meeting Minutes (Okapi BM25 Search):** Timestamped minutes for *Obsolescence Review Board (ORB)*, *Safety & Regulatory Change*, *Design Authority & Supplier*, and *Executive Portfolio Governance* with Okapi BM25 ranked search.
- **Frameworks, OMP Policy & EU 2017/373 Boundary:** Version-controlled standards/regulations, OMP policy record, and explicit separation of Regulation (EU) 2017/373 (tracked as Safety Case considerations rather than compliance evidence).
- **Tamper-Evident Audit Log & Guided Process Map:** Hash-chained append-only audit log and an interactive best-practice obsolescence management process guide.

![Options and Decisions Tracker](screenshots/Options%20and%20decisions%20tracker.png)

![Intervention Planner and Verification](screenshots/Intervention%20planner%20and%20verification.png)

![Meeting Templates and Records](screenshots/Meeting%20templates%20and%20records.png)

![Policy Support Documentation](screenshots/Policy%20support%20documentation.png)

![Oneway Audit Logging](screenshots/Oneway%20audit%20logging.png)

![Easy to Follow Process Map](screenshots/Easy%20to%20follow%20process%20map.png)

### 6. Syldavia (SANS) Coastal ANSP Sample Portfolio
Click **Load Syldavia Sample** in the header to load a complete coastal European sample dataset featuring **3 Control Centres**, **3 Adjacent FIRs**, **6 Airports (VOR/DME + ILS)**, **9 Radars**, **6 Main + 3 Fallback A/G Sites**, **18 Airband Frequencies**, shared **VxWorks 5.5 / BC635PCI** common-mode dependencies, assessments, options, decisions, and meeting minutes.

---

## Running in Development

```powershell
$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"
cd CNSLifecycleAssurance
npm install
npm run tauri dev
```

*(Runs Vite on port `1434` / HMR `1435` and stores local data in `cns_assurance.sqlite`.)*

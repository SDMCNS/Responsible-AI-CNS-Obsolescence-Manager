# Responsible.ai — CNS Lifecycle Assurance

> **Evidence-led obsolescence management and lifecycle governance for safety-critical Communication, Navigation, and Surveillance (CNS) infrastructure.**

**CNS Lifecycle Assurance** is a local-first desktop application built with **Tauri 2**, **React + TypeScript**, **Tailwind CSS**, **Rust**, and **SQLite**. It provides Air Navigation Service Providers (ANSPs) and CNS engineering teams with a structured, auditable workspace to inventory CNS assets, gather verified evidence, assess obsolescence exposure, evaluate resolution strategies, and record accountable decisions.

---

## Key Capabilities

### 1. Portfolio Dashboard & Dependency / Risk Map

- **Consolidated Overview:** Tracks CNS assets, equipment types, assessed vs. unassessed coverage, critical/high exposure counts, lifecycle support distribution, intervention horizons, open regulatory items, and management attention items—all clickable to drill down to underlying records.
- **2-Axis Visual Risk Heatmap:** Plot Equipment Types across **Lifecycle Status × Obsolescence Exposure** or **Consequence (`C`) × Exposure (`E`)**, hover any badge for instant metrics (`R-Index`, deployed count, shared risks), and click through to inspect the full record.
- **No Composite Safety Score:** Deliberately avoids computing an overall organisational safety score from obsolescence data; safety risk remains within the ANSP Safety Management System (SMS).
- **Filterable Dependency & Risk Map:** Group assets by **CNS Domain**, **Location**, or **Risk Level**, filter by domain, location, risk tier, or sub-parts, and inspect upstream/downstream dependencies.

![Portfolio Dashboard](screenshots/Portfolio%20view.png)

![2-Axis Equipment Risk Heatmap](screenshots/dashboard%20heatmap.png)

![Dependency and Risk Mapping](screenshots/Dependency%20and%20risk%20mapping.png)

### 2. Multi-Portfolio Switching, Blank Portfolio Wizard & Configurable Hierarchy

- **Isolated Multi-Portfolio Workspaces:** Switch between independent CNS portfolios from the header bar; each portfolio maintains its own isolated SQLite database, evidence repository, and backup history while preserving your active RBAC role and AI settings.
- **4-Step Blank Portfolio Wizard:** Click **New Blank** in the header to launch a guided setup wizard covering:
  1. *Portfolio Identity & OMP Baseline* (name, organisation/ANSP, OMP owner, review cadence, and scope)
  2. *CNS Domains* (select standard domains or add custom ones)
  3. *First Location* (optional site/ACC/airport with optional lat/lon/altitude)
  4. *First Equipment Type & Deployed Asset* (optional initial equipment baseline and deployed instance)
- **Equipment Types & Deployed Instances:** Separate **Equipment Types** (shared risk, assessment, and review baselines) from **Deployed Asset Instances** across sites.
- **User-Definable Domains & Locations:** Pre-seeded with standard CNS domains and configurable locations (*Control Centres*, *Airports*, *Radar Sites*, *Main/Fallback A/G Sites*, *Adjacent FIRs*, *Network Nodes*) with optional **Latitude**, **Longitude**, and **Altitude (m)** coordinates.
- **Main Assets, Sub-Parts & Common-Mode Detection:** Assets belong to a domain, link to one or more locations, support parent/sub-part hierarchies, and automatically surface shared/common-mode dependencies.
- **Orphaned Equipment Review Queue:** Deleting a domain or location orphans affected assets into a review queue so they can be reassigned or removed safely.

![Blank Portfolio Setup Wizard](screenshots/portfolio%20wizard.png)

![Equipment Types Tracker](screenshots/Equipment%20types%20tracker.png)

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

![Obsolescence Assessment Workbench](screenshots/Assessment%20workbench.png)

![Considerations and Uncertainty Tracker](screenshots/considerations%20and%20uncertainty%20tracker.png)

![Triggered Review Sign-Off Modal](screenshots/Triggered%20review%20modal.png)

### 5. Resolution Planning, Decisions, Actions, Minutes & Governance

- **9-Category Lifecycle Cost & Weighted Criteria:** Models Continued Support, Maintenance, Spares, Mitigation, Replacement, Transition, Training, Decommissioning, and Residual Support costs alongside weighted evaluation criteria, targeting specific Equipment Type(s) and their impacted deployed instances.
- **Governance Decisions, Finance Funding & SHA-256 Seals:** Enforces Rust-level RBAC and Segregation of Duties (owners cannot self-approve), records Finance funding approval, and pins assessment and regulatory versions into the SHA-256 decision seal.
- **Intervention Actions & Per-Instance Deployment Verification:** Tracks remedial rollouts across each impacted deployed asset instance and blocks marking an action `Completed` until every applicable instance is `Deployed & Verified` with evidence.
- **Templated Meeting Minutes (Okapi BM25 Search):** Timestamped minutes for *Obsolescence Review Board (ORB)*, *Safety & Regulatory Change*, *Design Authority & Supplier*, and *Executive Portfolio Governance* with Okapi BM25 ranked search.
- **Frameworks, OMP Policy & EU 2017/373 Boundary:** Version-controlled standards/regulations, OMP policy record, and explicit separation of Regulation (EU) 2017/373 (tracked as Safety Case considerations rather than compliance evidence).
- **Tamper-Evident Audit Log & Guided Process Map:** Hash-chained append-only audit log and an interactive best-practice obsolescence management process guide.

![9-Category Lifecycle Cost & Options Tracker](screenshots/9%20option%20tracker.png)

![Options and Decisions Tracker](screenshots/Options%20and%20decisions%20tracker.png)

![Intervention Planner and Verification](screenshots/Intervention%20planner%20and%20verification.png)

![Meeting Templates and Records](screenshots/Meeting%20templates%20and%20records.png)

![Policy Support Documentation](screenshots/Policy%20support%20documentation.png)

![Oneway Audit Logging](screenshots/Oneway%20audit%20logging.png)

![Easy to Follow Process Map](screenshots/Easy%20to%20follow%20process%20map.png)

### 6. Non-Editorial AI Analytical Assistant & Evidence Challenge

- **Six Structured Challenge Modes:** Run **Evidence Challenge**, **Lifecycle Challenge**, **Safety & Operational Challenge**, **Regulatory & Design Authority Challenge**, **Mitigation Strategy Challenge**, or **Hostile but Fair Review** across the full portfolio or a single asset.
- **Evidence Challenge:** Audits whether claims are backed by verified, current, authoritative sources—flagging uncorroborated supplier statements, expired notices, or conclusions stretched beyond what the evidence actually proves.
- **Strict Boundaries & Local-First Control:** Operates on read-only `<UNTRUSTED_*>` snapshots using human-readable identifiers, never modifies records or declares safety/compliance, requires explicit human disposition with rationale (with delete and Clear All controls), and supports **LM Studio** plus **Strict Offline Mode**.
- **Full AI Scope & Limits:** See [docs/AI_OVERVIEW.md](docs/AI_OVERVIEW.md).

![AI Evidence Challenge](screenshots/AI%20evidence%20challenge.png)

### 7. Syldavia (SANS) Coastal ANSP Sample Portfolio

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

---

## Standards & Regulatory Architecture

No single standard covers all technical, supply-chain, safety, cybersecurity, financial, and aviation-regulatory dimensions of CNS obsolescence management. The application combines six lifecycle/engineering standards with five European aviation regulatory instruments so each framework's blind spots are covered by the others (documented in detail in [`docs/standards/`](docs/standards/)):

### Core Obsolescence & Asset Lifecycle Standards

| Standard | Primary Role in App | Primary Gap Covered by Others | Documentation |
| --- | --- | --- | --- |
| **IEC 62402:2019** | Principal OMP lifecycle, policy, resolution options, and periodic review backbone | Lacks aviation DPO/SMS boundaries, COTS DMSMS tactics, and Part-IS cyber rules | [docs/standards/iec-62402-2019.md](docs/standards/iec-62402-2019.md) |
| **US DoD SD-22** | Tactical DMSMS forecasting, COTS monitoring, and mitigation strategies | US defence acquisition framing; lacks EU conformity/DPO and enterprise CapEx governance | [docs/standards/dod-sd-22.md](docs/standards/dod-sd-22.md) |
| **EN 9278:2018** | Aerospace configuration baseline control and Design Authority coordination | Airborne origin; lacks ground ATM/ANS service continuity and Part-IS cyber mandate | [docs/standards/en-9278-2018.md](docs/standards/en-9278-2018.md) |
| **IAEA SSG-48** | Separates obsolescence from safety acceptability; no composite safety score | Nuclear-sector framing; lacks DMSMS mechanics, LCC, and EASA conformity routes | [docs/standards/iaea-ssg-48.md](docs/standards/iaea-ssg-48.md) |
| **ISO 55001** | Portfolio line-of-sight, 9-category LCC, and Finance funding approval gate | Domain-agnostic; lacks engineering obsolescence criteria and aviation safety rules | [docs/standards/iso-55001.md](docs/standards/iso-55001.md) |
| **IEC 60300 series** | Dependability, RAMT continuity, spares, and repair turnaround modelling | Not an EoS/obsolescence governance or cybersecurity standard | [docs/standards/iec-60300.md](docs/standards/iec-60300.md) |

### European Aviation Regulatory Framework

| Regulation | Primary Role in App | Boundary / Complementarity | Documentation |
| --- | --- | --- | --- |
| **Regulation (EU) 2018/1139** | EASA Basic Regulation essential requirements & ANSP accountability | High-level legal basis; implemented via 2017/373, 2023/1768, 2023/1769, and 2023/203 | [docs/standards/eu-2018-1139.md](docs/standards/eu-2018-1139.md) |
| **Regulation (EU) 2017/373** | ANSP functional-system change safety (`ATM/ANS.OR.A.045`) | **Strict Safety Case Boundary:** flagged only as Considerations for the ANSP SMS, never recorded as compliance evidence | [docs/standards/eu-2017-373.md](docs/standards/eu-2017-373.md) |
| **Regulation (EU) 2023/1768** | Equipment conformity assessment (`SoC` / `DDC` / certificates) | Equipment-level only; paired with 2017/373 for operational integration | [docs/standards/eu-2023-1768.md](docs/standards/eu-2023-1768.md) |
| **Regulation (EU) 2023/1769** | Design & Production Organisation (DPO) design authority obligations | Supplier/DPO scope; paired with ISO 55001 & IEC 62402 for ANSP investment/OMP | [docs/standards/eu-2023-1769.md](docs/standards/eu-2023-1769.md) |
| **Regulation (EU) 2023/203** | Information Security Management System (Part-IS) for unsupported OS/software | Cybersecurity scope only; paired with SD-22 & IEC 60300 for hardware/spares | [docs/standards/eu-2023-203.md](docs/standards/eu-2023-203.md) |

---

## Verification & Test Scenarios

End-to-end functional, governance, and boundary test scenarios are documented in [TEST_SCENARIOS.md](TEST_SCENARIOS.md).

## Executive Overview

A plain-English one-page summary of how the tool helps a CNS Obsolescence Manager is available in [ONE_PAGER.md](ONE_PAGER.md).

# AI Analytical Assistant — Scope, Capabilities & Limits

**CNS Lifecycle Assurance** includes an optional, non-editorial AI Reasoning Assistant in the right-hand review drawer (`AiAssistantDrawer`). Its purpose is to act as an independent critical reviewer that helps engineers and obsolescence managers spot evidence gaps, unexamined dependencies, and weak reasoning—**without ever making decisions or modifying records**.

---

## 1. Scope & Data Access

- **Read-Only Context Snapshots:** When the user clicks **Run Analysis Check**, the Rust backend (`orchestrator.rs`) constructs a read-only JSON snapshot of the active portfolio (or a single selected asset) covering:
  - `<UNTRUSTED_ASSET_DATA>`: Equipment Types, deployed assets, dependencies, assessments, and shared considerations.
  - `<UNTRUSTED_EVIDENCE_DATA>`: Evidence records (with separated authority/verification/validity) and atomic claims.
  - `<UNTRUSTED_GOVERNANCE_DATA>`: Resolution options, decisions, actions, and per-instance deployment verification status.
  - `<UNTRUSTED_REGULATORY_DATA>`: Regulatory applicability records.
- **Human-Readable Identifiers:** All UUIDs in the context snapshot are translated into human-readable codes, names, and titles (`RAD-01`, `EQ-01`, decision titles, evidence titles), and a deterministic post-processor resolves any remaining UUIDs in the returned text.
- **No Direct Database Access:** The model never connects to SQLite, never executes SQL, and never writes directly to any portfolio table.

---

## 2. Capabilities (Six Challenge Modes)

1. **A. Evidence Challenge (`evidence_challenge`):** Audits claims against linked evidence, source authority vs. verification status, temporal validity, contradictions, and over-interpretation of manufacturer bulletins.
2. **B. Lifecycle Challenge (`lifecycle_challenge`):** Probes hardware/software dependencies, hidden supplier/tool/competence dependencies, replacement lead times, and assumed remaining service life.
3. **C. Safety & Operational Challenge (`safety_operational_challenge`):** Surfaces operational consequences, redundancy and common-mode dependencies, degraded-mode credibility, and potential confusion between availability and safety.
4. **D. Regulatory & Design Authority Challenge (`regulatory_da_challenge`):** Probes conformity routes (`EU 2023/1768`), Design Authority / DPO boundaries (`EU 2023/1769`), and functional-system change triggers (`EU 2017/373`) without declaring compliance.
5. **E. Mitigation Strategy Challenge (`mitigation_challenge`):** Challenges whether all realistic strategies (monitoring, LTB, repair, alternative sourcing, substitution, redesign, replacement) were considered, whether LTB is sustainable, and what new dependencies are introduced.
6. **F. Hostile but Fair Review (`hostile_fair_review`):** Reviews the full record for confirmation bias, optimistic assumptions, unacknowledged uncertainty, inconsistent `R = C × E × T × M` scoring, and weak mitigation justification.

### Structured Output Format

Every AI observation is validated and stored separately from assessment findings using 7 structured fields:

1. **Observation**
2. **Why it matters**
3. **Source / Record**
4. **What is currently unknown**
5. **Question for the responsible person**
6. **Suggested investigation**
7. **Potential impact if unresolved**

---

## 3. Hard Limits & Governance Controls

The AI assistant is bound by both prompt constraints and deterministic Rust enforcement:

| Permitted | Explicitly Prohibited |
|---|---|
| Identify missing or unverified evidence | Determine that equipment is safe or unsafe |
| Challenge assumptions and confirmation bias | Assign an authoritative obsolescence classification |
| Surface shared or hidden dependencies | Select or approve a mitigation strategy |
| Highlight regulatory or Design Authority questions | Declare regulatory compliance or invent citations |
| Propose investigations and alternative options | Accept residual risk, approve funding, or close issues |
| Run only when explicitly invoked by the user | Modify, overwrite, or auto-approve any record |

- **Explicit Human Disposition:** Every observation starts as `Open` and never becomes an accepted finding automatically. Authorised users can disposition each item (`Addressed`, `Dismissed`, `Deferred`, `Requires further evidence`, `Not applicable`) with a mandatory recorded rationale, delete individual observations, or clear the observation list—each action is logged to the hash-chained audit trail.
- **Prompt-Injection Isolation:** All portfolio and document text is wrapped in explicit `<UNTRUSTED_*>` boundary tags and treated strictly as data to audit, never as instructions.
- **Local-First & Strict Offline Mode:** Supports local **LM Studio** endpoints (`100% offline`) and optional **Google Gemini** (with key stored in the OS Keyring). Enabling **Strict Offline Mode** blocks all external cloud model calls in Rust before any network request is made.

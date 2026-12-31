# Why CNS Lifecycle Assurance Is Useful to a CNS Obsolescence Manager

If you manage obsolescence for an Air Navigation Service Provider (ANSP), you already know the real problem is rarely a lack of spreadsheets. The real problem is that your information lives in ten different places: vendor end-of-support notices in emails, radar spares counts in a local sheet, safety notes in a Word document, and funding approvals in meeting minutes. Three years later, when someone asks *why* a decision was made or *which* sites actually got upgraded, it takes days to piece the story back together.

**CNS Lifecycle Assurance** puts all of that work into one local desktop workspace on your own machine, using a SQLite database you control.

## What It Actually Solves Day to Day

### 1. Assess an equipment type once, track the fix at every site
If you operate nine radars or eighteen airband channels of the same make and model, you should not have to write out the same risk nine times. In this tool, risks, assessments, and reviews belong to the **Equipment Type**. When a manufacturer announces end of support for a processor card or an operating system, you assess that type once and link any shared risks across other equipment types that use the same part.

When it is time to fix the problem, **remedial actions** list every deployed site using that equipment. You cannot close an action until each affected site has been marked *Deployed & Verified* with who checked it and what evidence proves it.

### 2. See where the real trouble is without fake "safety scores"
The dashboard includes a **2-axis risk heatmap** (Lifecycle Status vs. Exposure, or Consequence vs. Exposure). You can hover over any equipment type to see how many sites use it and its current score, then click to open the full record. A separate dependency view lets you filter by domain, site, or risk level to spot hidden common-mode problems—like several "independent" systems relying on the same unsupported operating system.

Just as importantly, the tool does **not** invent an overall safety score from obsolescence numbers. Obsolescence is tracked separately from safety acceptability; unsupported kit is not automatically assumed unsafe, and formal safety cases stay in your Safety Management System (SMS) where they belong.

### 3. Keep your evidence clean and your reviews on track
Vendor bulletins, emails, manuals, and cost estimates can be attached unchanged with a SHA-256 hash. Each record separates *where the information came from*, *whether anyone has verified it*, and *whether it is still current*—so an unverified rumour or an old supplier note never gets treated as a proven fact.

Whenever an equipment type hits end-of-support, an assessment is rated High or Critical, a regulatory update arrives, or a remedial action finishes, a **triggered review** appears in a footer bar at the bottom of the screen. That bar stays there until a named reviewer signs it off.

### 4. Make decisions that survive an audit
When you compare options (lifetime buy, repair, alternative sourcing, substitution, or full replacement), the tool adds up all nine lifecycle cost categories and lets you score options against your own weighted criteria. Owners cannot approve their own decisions, Finance funding approval is recorded separately, and approving a decision seals it with a SHA-256 hash tied to the exact assessment and regulatory versions used on that day. Approved assessments lock automatically—any later change creates a new version (`v2`, `v3`) instead of overwriting history.

### 5. Keep EU 2017/373 and other standards in their proper place
The library comes with **IEC 62402**, **US DoD SD-22**, **EN 9278**, **IAEA SSG-48**, **ISO 55001**, **IEC 60300**, and European aviation regulations (**EU 2018/1139**, **2023/1768**, **2023/1769**, **2023/203**). Because **Regulation (EU) 2017/373** functional-system change safety cases belong in your SMS, the app blocks recording 2017/373 as compliance evidence and only lets you flag it as a consideration for the safety team.

### 6. Use AI as a second pair of eyes, not a decision-maker
If you connect a local model (such as LM Studio) or an optional cloud model, the assistant can challenge your evidence, spot missing dependencies, or run a critical review of your reasoning. It cannot edit records, change scores, or approve anything—every point it raises sits separately until you decide whether to accept, defer, or dismiss it with a reason.

---

**In short:** You can run multiple separate portfolios (or start a fresh one in four steps with the setup wizard), keep everything offline on your own workstation, and walk into any Obsolescence Review Board, Finance gate, or regulator meeting with a clear, traceable record of what you knew, why you chose a course of action, and proof that every site delivered it.

# IAEA SSG-48 — Ageing Management & Safety Significance

**Category:** Safety-Critical Ageing & Obsolescence Guidance  
**Edition:** 2018  
**App Reference ID:** `IAEA-SSG-48`

---

## 1. What the Standard Covers

IAEA SSG-48 addresses ageing management and technological obsolescence in high-reliability, safety-critical facilities. Its core principles include:

- **Proactive Ageing Management:** Distinguishing physical ageing from technological obsolescence and managing both systematically before failure.
- **Separation of Obsolescence from Safety Acceptability:** Establishing that an obsolete or unsupported system is **not automatically unsafe**, and conversely that a supported system is not automatically safe.
- **Proportionality & Safety Controls:** Grading the depth of analysis by safety significance and maintaining existing safety controls until formal safety assessment approves a change.

## 2. How It Applies in CNS Lifecycle Assurance

- **Independent Assessment Dimensions:** `AssessmentsView` separates **Lifecycle Status** (manufacturer/support condition) from **Obsolescence Exposure** (`Critical`..`Low`)—the app never auto-derives one from the other.
- **No Composite Safety Score:** The Portfolio Dashboard explicitly refrains from computing an organisational safety score from obsolescence data.
- **Evidence Before Conclusions & Human Authority:** Every Consideration distinguishes *Established issue*, *Potential issue*, *Uncertainty*, and *Assumption*, and AI observations are strictly non-editorial and require human disposition.

## 3. Weaknesses When Used Alone

- **Nuclear Sector Terminology:** Written for nuclear power plants rather than civil aviation ATM/ANS or telecommunications networks.
- **No Aviation Regulatory or Supply-Chain Mechanics:** Does not define DMSMS mitigation playbooks, EASA conformity routes, or lifecycle cost structures.

## 4. How Other Standards Cover These Weaknesses

| Gap in IAEA SSG-48 | Covered By | How Covered |
|---|---|---|
| Obsolescence lifecycle & LCC methods | **IEC 62402:2019**, **US DoD SD-22** | Supplies structured OMP governance, resolution strategies, and 9-category lifecycle costing. |
| Civil aviation safety & regulatory rules | **EU 2018/1139**, **EU 2017/373** | Maps safety significance directly to ANSP SMS and functional-system change safety cases. |
| Dependability & asset investment governance | **IEC 60300 series**, **ISO 55001** | Adds quantitative maintainability/RAMT framing and portfolio funding governance. |

# US DoD SD-22 — DMSMS Guidebook

**Category:** Diminishing Manufacturing Sources and Material Shortages (DMSMS)  
**Edition:** DMSMS Guidebook (2022)  
**App Reference ID:** `DOD-SD-22`

---

## 1. What the Standard Covers

US DoD SD-22 provides practical, tactical guidance for identifying, monitoring, forecasting, and mitigating Diminishing Manufacturing Sources and Material Shortages (DMSMS). It covers:

- Proactive monitoring of **COTS hardware, components, and software** across multi-tier supply chains.
- Forecasting end-of-sale, end-of-support, and repair/spares exhaustion windows.
- Tactical mitigation options including Lifetime Buy (LTB), aftermarket/alternative sourcing, emulation, reverse engineering, functional substitution, and system redesign.
- Tracking resolution implementation and verifying mitigation effectiveness.

## 2. How It Applies in CNS Lifecycle Assurance

- **Equipment Type Supply-Chain Baseline:** Tracks manufacturer, model, hardware revision, software/firmware version, spares availability, repair depot status, end-of-sale/end-of-support dates, and replacement lead times (`EquipmentType` and `PortfolioView`).
- **Common-Mode Dependency Detection:** Dependency mapping (`Depends on`, `Shares component with`, `Shares software with`, `Uses common supplier`) surfaces multi-system DMSMS exposure (e.g., shared `VxWorks 5.5` or `BC635PCI` timing boards across coastal radars).
- **Mitigation & Verification:** Provides the tactical strategy taxonomy in `ResolutionDecisionsView` and enforces **per-instance deployment verification** in `ActionsView` before a remedial action can close.

## 3. Weaknesses When Used Alone

- **US Defence Acquisition Context:** Assumes DoD acquisition structures and prime-contractor relationships rather than **European civil aviation ANSP** regulatory accountability.
- **No European Conformity / DPO Distinction:** Does not distinguish equipment conformity (`SoC`/`DDC`) from ANSP functional-system change approval.
- **Limited Executive Asset-Management Framing:** Focuses on engineering/logistics execution rather than enterprise CapEx/OpEx line-of-sight.

## 4. How Other Standards Cover These Weaknesses

| Gap in US DoD SD-22 | Covered By | How Covered |
|---|---|---|
| Overall OMP governance structure | **IEC 62402:2019** | Provides the overarching lifecycle governance, OMP policy, and periodic review cadence. |
| Civil aviation regulatory & DPO boundaries | **EU 2018/1139**, **EU 2023/1768**, **EU 2023/1769**, **EU 2017/373** | Grounds mitigation choices in EASA equipment conformity, DPO authority, and ANSP SMS change assurance. |
| Enterprise investment & Finance sign-off | **ISO 55001** | Links DMSMS resolution costs to formal Finance funding approval and portfolio oversight. |
| Reliability & spare-parts modelling | **IEC 60300 series** | Supplies formal dependability, RAMT continuity, and maintainability analysis. |

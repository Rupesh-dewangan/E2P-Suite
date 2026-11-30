# MyBank Collateral Operations Platform (CVMS v4.0)
## System Workflow Manual & Architecture Guide

---

## 1. Executive Summary & Platform Scope

The **MyBank Collateral Operations Platform (CVMS v4.0)** is a unified, real-time banking operations platform engineered to orchestrate, govern, and settle:

- **Collateral Valuation Process (`VAL-*`)** — Multi-collateral isolation, request-level cross-branch routing, blind dual-valuation, subsequent re-appraisals, report versioning, and cancellation/waive-off governance.
- **Field Investigation (FI) Process (`FIV-*`)** — Multi-borrower intake, **Physical Verification Unit (`UNIT-*`)** address deduplication, neighbor & occupancy checks, outcome grading (`POSITIVE`, `NEGATIVE`, `REFER_TO_CREDIT`), and formal reopening.
- **Agency Agreements & Geo-Distance Tariff Engine** — 6-section contract lifecycle with Service Tier × Initiation Code tariff cards, Service Geo Limits (km), and automated Out-of-Geo-Limit (`OGL`) excess-km surcharge calculation.
- **Batch Invoicing & Financial Settlement Hub** — Unified monthly GST batch billing across Valuation and FI mandates, strict draft isolation (hidden from Bank users until submitted), direct invoice-to-application drilldown, dispute/resubmission loops, and PDF GST tax invoice export.
- **User Access Management (UAM), Dynamic RBAC & 12 System Masters** — Live operational & billing RBAC matrices, simplified multi-branch jurisdiction selector, dependency-protected masters, and an audited Agency Records Purge console.

```text
┌────────────────────┐      ┌───────────────────────────────────────────┐      ┌──────────────────────────┐
│  Upstream LOS      │      │      MyBank Collateral Ops Platform       │      │   Empanelled Agencies    │
│ (FinnOne / Prime)  │◄────►│  • Valuation Engine (VAL-* / COL-*)       │◄────►│  • Valuation Agencies    │
│                    │      │  • Field Investigation (FIV-* / UNIT-*)   │      │    (Parent & Child IDs)  │
└────────────────────┘      │  • Agency Agreements & OGL Tariff Engine  │      │  • FI Agencies &         │
                            │  • Unified Batch Billing & GST Settlement │      │    Field Investigators   │
                            │  • UAM, Live RBAC & 12 System Masters     │      └──────────────────────────┘
                            └───────────────────────────────────────────┘
                                                  ▲
                                                  │ Real-Time Sync (onSnapshot)
                                                  ▼
                            ┌───────────────────────────────────────────┐
                            │   Google Cloud / Firebase Firestore +     │
                            │   Express API & Audit Ledger              │
                            └───────────────────────────────────────────┘
```

---

## 2. Live Role-Based Access Control (RBAC) Governance Matrix

Permissions are dynamically enforced via two live configurable matrices in **UAM → RBAC Matrix**:
1. **Operational RBAC Matrix** (16 capabilities across 7 roles)
2. **Agency Billing RBAC Matrix** (6 capabilities governing `VENDOR_PARENT_ADMIN` and `VENDOR_FIELD_VALUER`)

| Role Code | Stakeholder Title | Scope | Key Permitted Capabilities |
| :--- | :--- | :--- | :--- |
| `BANK_ADMIN` | **Bank Super Admin** | Bank Internal | Full platform control: Dashboard, Valuation & FI Ops, Report Approvals, Agency Agreements, Employee & Agency UAM, Live RBAC Matrix, Agency Records Purge, all 12 System Masters, Submitted Invoice Settlement, and designated Super Admin Invoice Delete. |
| `BRANCH_OPS` | **Branch Operations Maker** | Bank Internal | Dashboard, Create Valuation & FI Requests, Document Centre, Query Workspace, Branch-scoped worklist (no report certification or master edits). |
| `CREDIT_RISK_MANAGER` | **Credit Risk Manager** | Bank Internal | Create & Approve Valuations, Create & Approve FI Reports, Query & Exception Workspaces, Agency Agreements, Submitted Invoice Scrutiny & Settlement. |
| `LEGAL_TECHNICAL_OFFICER` | **Legal & Technical Officer** | Bank Internal | Technical scrutiny & certification of Valuation & FI Reports, Collateral Cancellation & Waive-Off, Query & Exception Desk, Agency Agreements & Masters Configuration. |
| `VIEW_ONLY` | **Read-Only / Sales Tracker** | Bank Internal | Read-only access to Dashboard, Valuation Applications, and FI Process status trackers. No operational, billing, or admin write access. |
| `VENDOR_PARENT_ADMIN` | **Agency Parent Admin** | External Agency | Agency Dashboard, Valuation/FI Mandate Queue across all mapped branches, Acknowledge & Dispatch to Child Valuers, Submit Reports, Unbilled Cases, Draft/Submit Batch Invoices, Extra Charges & Dispute Resubmission. |
| `VENDOR_FIELD_VALUER` | **Field Valuer / Investigator** | External Agency | Branch-scoped assigned queue, physical site inspections, geo-tagged photos, distance logging, Valuation/FI report submission, query resolution, and billing privileges governed by Vendor Billing RBAC. |

---

## 3. Collateral Valuation Process — 10-Phase End-to-End Workflow (`VAL-*`)

1. **LOS Ingestion & Manual Initiation:** Requests ingest via LOS API or manual initiation by Branch Ops Makers. Captures applicant metadata, loan amount, facility type, originating branch, and **Initiation Code** (`NEW`, `SUBSEQUENT`, `DESKTOP`). Displayed in a clean single-row minimal Valuation Applications grid with fixed-width Property Address and instant full-address hover tooltip.
2. **Multi-Collateral Isolation & Request-Level Service Branch Routing:** Each pledged property is isolated under its own Collateral ID (`COL-01`, `COL-02`) with APF/Non-APF Service Tier and property attributes. Cross-branch servicing is configured strictly at the **request/collateral level**, removing redundant application-level reassignment.
3. **Empanelled Agency Allocation & Blind Dual-Valuation:** Eligible agencies are filtered automatically by active Agency Agreement validity, Agency Type, and Servicing Branch mapping. High-ticket exposures support independent dual/parallel valuation mandates with strict peer blindness.
4. **Agency Mandate Acceptance & Child Valuer Dispatch:** Agency Parent Admins acknowledge mandates within SLA windows and assign IBBI-registered Child Field Valuers mapped to the servicing branch.
5. **Physical Site Inspection & Geo-Distance Capture:** Field engineers verify boundaries (N/S/E/W), setbacks, occupancy, structural condition, construction progress, geo-tagged photos, and **actual travel distance (km)** against the agreement's Service Geo Limit.
6. **Valuation Report Compilation & Versioned Submission:** Agencies compute Fair Market Value (FMV), Realizable Value (RV), Distress Sale Value (DSV), and Circle Rate benchmarks, uploading signed PDFs with automatic **Report Version History** (`v1`, `v2`, `v3`).
7. **Bank Technical Scrutiny, Request Query Chat & SLA Pause:** Technical Officers validate circle rates and dual-valuation variance. Discrepancies trigger structured queries via **Request Query Chat**, pausing the SLA clock fairly until agency resubmission.
8. **Subsequent Re-Appraisal, Cancellation & Waive-Off Governance:** Supports tranche/subsequent revisits (`SubsequentInitiationTab`) and formal **Cancel Collateral** or **Waive Off** actions requiring standardized **Reason Codes**, automatically revoking active visits and writing to the immutable Audit Register.
9. **Final Certification, LTV Assessment & LOS Sync:** Credit Risk Managers certify accepted valuations for Loan-to-Value (LTV) sanctioning and track synchronized LOS Application Statuses.
10. **Automated Unbilled Accrual & Monthly Batch Settlement:** Accepted `VAL-*` mandates flow into the agency's **Unbilled Cases** queue with contracted tariffs and automatic OGL excess-km charges for consolidated monthly GST batch invoicing.

---

## 4. Field Investigation (FI) Process — 8-Phase End-to-End Workflow (`FIV-*`)

1. **Multi-Borrower & Multi-Address Intake:** Captures Primary Applicant, Co-Applicants, Guarantors, Directors/Partners, Tenants, and Sellers along with Residence, Permanent, Business, Office, and Factory addresses.
2. **Address Linking & Physical Verification Unit Consolidation (`UNIT-*`):** Co-located borrowers sharing the same physical premises are merged into a canonical **Physical Verification Unit**, eliminating duplicate site visits and applying linked-borrower zero-charge or incremental verification fee rules.
3. **FI Agency Mandate Allocation & Service Branch Routing:** Empanelled FI agencies are assigned per Physical Verification Unit (`FIV-*`) based on Servicing Branch jurisdiction, FI Service Tier, and active agreements.
4. **Investigator Dispatch & On-Site Verification:** FI agencies acknowledge mandates in the **FI Agency Portal**, dispatch investigators, record occupancy status, capture **Neighbor Reference Checks**, upload geo-tagged photos, and log actual travel distance (km).
5. **FI Report Submission & Outcome Grading:** Investigators complete per-borrower verification checks, upload signed PDF reports, and assign standardized outcomes: `POSITIVE`, `NEGATIVE`, or `REFER_TO_CREDIT`.
6. **Bank FI Scrutiny, Queries & Formal Reopening:** Reviewers inspect evidence via the **FI Report Review Modal**, raise categorized FI queries, or formally **Reopen** reports for fresh field re-verification with full Reopen History and report versioning.
7. **Unit Acceptance, Cancellation or Waive-Off:** Each Physical Verification Unit independently transitions to `Accepted`, `Cancelled`, or `Waived Off` with full audit logging.
8. **Unified FI Billing & Read-Only Invoice Drilldown:** Accepted `FIV-*` mandates accrue alongside Valuation mandates in the Batch Invoicing Hub. Clicking an FI Application ID from an Invoice opens a focused, read-only **Physical Verification Units** view for fast financial verification.

---

## 5. Architecture, Agreements, Billing Engine & 12 System Masters

### Core Architectural Pillars
- **Real-Time Cloud Synchronization:** React + TypeScript + Tailwind SPA backed by **Google Cloud / Firebase Firestore** (`onSnapshot` listeners) and an Express server layer (`server.ts`).
- **6-Section Agency Agreements (`AgencyAgreementManagement`):** Manages (1) Agency Profile & Registration, (2) Contract Validity with auto-derived expiry status, (3) Multi-Branch Service Jurisdiction, (4) Service Tier × Initiation Code Tariff Matrix, (5) Service Geo Limit (km), and (6) Mapped Extra Charges (`PER_KM`, `FIXED`, `PERCENT`).
- **Automated Geo-Distance & OGL Billing:** Compares actual recorded distance (`actualDistanceKm`) against the agreement's `serviceGeoLimitKm` to compute Out-of-Geo-Limit surcharges automatically, displayed request-wise inside each invoice.
- **Strict Invoice Draft Isolation & Governance:**
  - `DRAFT_GENERATED` invoices remain private to the Agency until formally submitted (`SUBMITTED_BY_VENDOR`).
  - Bank Finance views only submitted, disputed, or settled invoices, can Raise Dispute (unlocking Agency Edit & Resubmit) or Settle & Pay with payment references and PDF GST Tax Invoice export.
  - Invoice record deletion is strictly gated to designated Super Admin credentials with confirmation.
- **Simplified Multi-Branch Selector (`BranchSelectorPanel`):** Enables Single Branch, Multi-Branch Cluster, or Pan-India scope selection via instant search, multi-select Region & State filters, `Select Shown` / `Clear All`, and removable branch chips.
- **Agency Records Purge Window (`AgencyRecordPurgeWindow`):** Controlled Super Admin cleanup tool for erroneous allocations, test data, child accounts, invoices, or terminated agencies with mandatory reason codes and typed confirmation.

### Complete 12-Module System Masters Catalog
| Category | Masters Included |
| :--- | :--- |
| **Geographic Hierarchy** | Region Master, State Master, City Master, Branch Master |
| **Commercial & Tariff** | Agency Type Master, Service Tier Master, Extra Charges Master, Initiation Code Master |
| **Governance & Integration** | SLA & TAT Master, Reason Codes Master, Source LOS Systems, Security Audit Logs |

All System Masters enforce **Dependency Guardrails** (`DependencyBlockedModal`) preventing accidental deletion of active reference records, and follow a unified project modal template (sticky white header, scrollable body, sticky footer).

---

## 6. Real-World Banking Use Cases

1. **Multi-Property SME LAP with Cross-Branch Servicing:** A Bengaluru-originated ₹50M facility backed by properties in Bengaluru, Pune, and Mumbai routes each collateral independently to its local Servicing Branch and specialist regional agency.
2. **Multi-Borrower FI Deduplication:** Three co-applicants residing at one flat are linked into `UNIT-001` (single site visit) while a Guarantor's office is isolated as `UNIT-002`, preventing redundant FI billing.
3. **Under-Construction Tranche Re-Appraisal:** Initial disbursement mandates blind dual valuation; subsequent construction slabs trigger `SUBSEQUENT` initiation codes with reduced revisit tariffs and versioned history (`v1 → v2 → v3`).
4. **Mid-Sanction Title Defect Cancellation & Substitution:** Defective Collateral #2 is cancelled with `TITLE_DEFECT_DISCLOSED` (revoking pending field visits and writing to the Audit Register), while replacement Collateral #3 is onboarded cleanly.
5. **Unified Valuation + FI Month-End Batch Settlement:** Agency bundles 120 completed `VAL-*` and `FIV-*` mandates with automatic tariff & OGL excess-km calculation into one GST batch invoice; Bank Finance verifies each linked unit directly and settles electronically.

---

*MyBank Collateral Operations Platform (CVMS) — System Workflow Manual & Architecture Guide v4.0*

import {
  AgencyAgreement,
  AgencyAgreementWorkflowRequest,
  AgencyAgreementWorkflowStage,
  AgencyIdentificationItem,
  AgreementDraftChecklistMasterItem,
  AgreementLifecycleRequestType,
  AgreementTemplateMaster,
  AgreementVerificationCheckConfig,
  AgreementWorkflowDraftDoc,
  AgreementWorkflowKycDoc,
  AgreementWorkflowVerificationItem,
} from '../types';
import {
  getActiveAgreementExtraCharges,
  getActiveAgreementTariffs,
  getActiveChargeMatrixVersion,
} from '../utils/tariffHelpers';

export interface AgreementWorkflowStageMeta {
  key: AgencyAgreementWorkflowStage;
  stepNumber: number;
  label: string;
  shortLabel: string;
  ownerTeam: string;
  requiredRbacKey?: 'agreementNcmApproval' | 'agreementLegalConcurrence';
  requiredRoleLabel?: string;
  description: string;
}

export const POI_DOC_TYPES: string[] = [
  'Entity PAN Card',
  'Certificate of Incorporation (COI / MCA)',
  'LLP Incorporation Certificate',
  'Registered Partnership Deed',
  'Shop & Establishment Registration',
];

export const POA_DOC_TYPES: string[] = [
  'GSTIN Registration Certificate',
  'Registered Office Utility Bill (Electricity / Broadband)',
  'Registered Lease / Leave & License Agreement',
  'Municipal Trade License / Property Tax Receipt',
  'Bank Statement / Cancelled Cheque with Address',
];

export const LEGAL_DRAFT_TEMPLATES: string[] = [
  'MyBank Standard Valuer Empanelment MSA v4.2',
  'MyBank Standard Field Investigation (FI) MSA v3.8',
  'MyBank Legal & Technical Empanelment MSA v4.0',
  'MyBank Multi-Service Collateral Agency MSA v4.5',
];

export const IDENTIFICATION_PURPOSE_OPTIONS: {
  value: AgencyIdentificationItem['purpose'];
  label: string;
}[] = [
  { value: 'POI', label: 'POI (Proof of Identity)' },
  { value: 'POA', label: 'POA (Proof of Address)' },
  { value: 'TAX', label: 'Tax / GST / PAN' },
  { value: 'REGISTRATION', label: 'Registration (CIN / UDYAM / IBBI)' },
  { value: 'OTHER', label: 'Other Identification' },
];

export const IDENTIFICATION_DOC_TYPES: string[] = [
  'Entity PAN Card',
  'GSTIN Registration Certificate',
  'CIN / LLPIN / Firm Registration',
  'UDYAM MSME Registration',
  'Certificate of Incorporation (COI / MCA)',
  'LLP Incorporation Certificate',
  'Registered Partnership Deed',
  'Shop & Establishment Registration',
  'Registered Office Utility Bill (Electricity / Broadband)',
  'Registered Lease / Leave & License Agreement',
  'Municipal Trade License / Property Tax Receipt',
  'Bank Statement / Cancelled Cheque with Address',
  'IBBI / Statutory Valuation License',
  'Principal / Signatory PAN Card',
];

export const AGREEMENT_TEMPLATE_VARIABLES: Array<{
  token: string;
  label: string;
  description: string;
}> = [
  { token: '{{AGENCY_NAME}}', label: 'Agency Name', description: 'Legal entity name of the agency' },
  { token: '{{AGENCY_TYPE}}', label: 'Agency Type', description: 'Mapped agency category (Valuer, FI, etc.)' },
  { token: '{{CONSTITUTION}}', label: 'Constitution', description: 'Private Ltd, LLP, Partnership, etc.' },
  { token: '{{REGISTRATION_NO}}', label: 'Reg / CIN / IBBI No', description: 'Entity registration number' },
  { token: '{{ENTITY_PAN}}', label: 'Entity PAN', description: 'Entity PAN from Identification grid' },
  { token: '{{GSTIN}}', label: 'GSTIN', description: 'GST registration number' },
  { token: '{{PRINCIPAL_NAME}}', label: 'Authorized Signatory', description: 'Principal / Managing Partner name' },
  { token: '{{PRINCIPAL_CONTACT}}', label: 'Signatory Contact', description: 'Email and mobile number' },
  { token: '{{REGISTERED_ADDRESS}}', label: 'Registered Office', description: 'Full registered office address' },
  { token: '{{INITIATING_BRANCH}}', label: 'Initiating Branch', description: 'Bank branch initiating the agreement' },
  { token: '{{SERVICE_BRANCHES}}', label: 'Service Branches', description: 'Mapped territorial service branches' },
  { token: '{{SERVICE_GEO_LIMIT}}', label: 'Service Geo-Limit', description: 'Coverage radius / jurisdiction' },
  { token: '{{CONTRACT_START_DATE}}', label: 'Effective Date', description: 'Contract start date' },
  { token: '{{CONTRACT_EXPIRY_DATE}}', label: 'Expiry Date', description: 'Contract expiry date' },
  { token: '{{COMMITTEE_REF_NO}}', label: 'Committee Ref No', description: 'Committee approval resolution reference' },
  { token: '{{COMMITTEE_DATE}}', label: 'Committee Date', description: 'Date of Empanelment Committee approval' },
  { token: '{{COMMITTEE_CHAIRPERSON}}', label: 'Committee Chair', description: 'Approving committee chairperson' },
  { token: '{{NCM_REF_NO}}', label: 'Sanction Ref (Alias)', description: 'Committee / NCM sanction reference' },
  { token: '{{NCM_MAX_FEE_CAP}}', label: 'Approved Fee Cap', description: 'Committee approved max fee cap (INR)' },
  { token: '{{NCM_CONDITIONS}}', label: 'Sanction Conditions', description: 'Special commercial covenants from Committee' },
  { token: '{{LEGAL_REF_NO}}', label: 'Legal Ref No', description: 'Legal concurrence reference' },
  { token: '{{LEGAL_COUNSEL}}', label: 'Legal Counsel', description: 'Reviewing bank legal officer' },
  { token: '{{JURISDICTION}}', label: 'Jurisdiction', description: 'Governing courts & arbitration city' },
  { token: '{{REQUEST_ID}}', label: 'Request ID', description: 'Workflow request tracking ID' },
  { token: '{{AGREEMENT_ID}}', label: 'Agreement ID', description: 'Parent or generated Agreement ID' },
  { token: '{{VERSION_SUMMARY}}', label: 'Version Summary', description: 'New empanelment or version transition' },
  { token: '{{AMENDMENT_REASON}}', label: 'Business Justification', description: 'Renewal/Amendment scope & justification' },
  { token: '{{CHARGES_MATRIX_TABLE}}', label: 'Charges Matrix', description: 'Formatted agreed tariff schedule' },
  { token: '{{EXTRA_CHARGES_TABLE}}', label: 'Extra Charges', description: 'Formatted OGL / surcharge schedule' },
  { token: '{{GENERATED_DATE}}', label: 'Draft Date', description: 'Date of draft generation' },
];

export const INITIAL_AGREEMENT_TEMPLATES: AgreementTemplateMaster[] = [
  {
    id: 'TPL-VAL-MSA-V4',
    templateCode: 'VAL-MSA-V4',
    templateName: 'MyBank Standard Valuer Empanelment MSA v4.2',
    version: 'v4.2',
    requestTypes: ['NEW'],
    applicableAgencyTypes: ['VALUER'],
    isActive: true,
    description: 'Master Service Agreement for IBBI-registered collateral valuation agencies.',
    updatedAt: '2026-11-01',
    updatedBy: 'Legal Department',
    bodyTemplate: `========================================================================
               MYBANK LIMITED — MASTER SERVICE AGREEMENT
                 (VALUATION AGENCY EMPANELMENT — {{VERSION_SUMMARY}})
========================================================================
Agreement Ref      : {{AGREEMENT_ID}}   |   Workflow Request : {{REQUEST_ID}}
Legal Concurrence  : {{LEGAL_REF_NO}}   |   Legal Counsel    : {{LEGAL_COUNSEL}}
Draft Generated On : {{GENERATED_DATE}}

THIS MASTER SERVICE AGREEMENT ("Agreement") is executed between:

1. PARTIES
   (a) MYBANK LIMITED, a banking company having its initiating office at
       {{INITIATING_BRANCH}} (hereinafter referred to as the "Bank"); AND
   (b) {{AGENCY_NAME}}, a {{CONSTITUTION}} ({{AGENCY_TYPE}}), bearing
       Registration No. {{REGISTRATION_NO}}, Entity PAN {{ENTITY_PAN}},
       GSTIN {{GSTIN}}, having its registered office at {{REGISTERED_ADDRESS}},
       represented through its Authorized Signatory {{PRINCIPAL_NAME}}
       ({{PRINCIPAL_CONTACT}}) (hereinafter referred to as the "Agency").

2. SCOPE OF VALUATION SERVICES & TERRITORIAL COVERAGE
   The Agency is empanelled to conduct independent property and collateral
   valuations in compliance with IBBI Valuation Standards and Bank Credit Policy.
   - Effective Term   : {{CONTRACT_START_DATE}} to {{CONTRACT_EXPIRY_DATE}}
   - Service Branches : {{SERVICE_BRANCHES}}
   - Geo-Limit        : {{SERVICE_GEO_LIMIT}}

3. COMMERCIAL SANCTION & SCHEDULE OF CHARGES (ANNEXURE A)
   NCM Sanction Ref   : {{NCM_REF_NO}} (Approved Fee Cap: {{NCM_MAX_FEE_CAP}})
   Commercial Terms   : {{NCM_CONDITIONS}}

   A. Agreed Professional Fee Matrix:
{{CHARGES_MATRIX_TABLE}}

   B. Approved Extra Charges / OGL Matrix:
{{EXTRA_CHARGES_TABLE}}

4. REGULATORY COMPLIANCE, INDEMNITY & CONFIDENTIALITY
   4.1 The Agency shall strictly adhere to RBI Guidelines on Managing Risks and
       Code of Conduct in Outsourcing of Financial Services by Banks.
   4.2 The Agency indemnifies the Bank against loss arising from negligent
       valuation, misrepresentation, data leakage, or unauthorized sub-contracting.
   4.3 All borrower and collateral information shall remain strictly confidential
       for a period of five (5) years post termination.

5. GOVERNING LAW & JURISDICTION
   This Agreement shall be governed by the laws of India and subject to the
   exclusive jurisdiction of the competent courts at {{JURISDICTION}}.

IN WITNESS WHEREOF, the Parties have caused this Agreement to be executed by
their duly authorized signatories.

FOR MYBANK LIMITED                        FOR {{AGENCY_NAME}}
Authorized Signatory                      {{PRINCIPAL_NAME}} (Authorized Signatory)`,
  },
  {
    id: 'TPL-FI-MSA-V3',
    templateCode: 'FI-MSA-V3',
    templateName: 'MyBank Standard Field Investigation (FI) MSA v3.8',
    version: 'v3.8',
    requestTypes: ['NEW'],
    applicableAgencyTypes: ['FI'],
    isActive: true,
    description: 'Master Service Agreement for residence, office, and business Field Investigation agencies.',
    updatedAt: '2026-11-01',
    updatedBy: 'Legal Department',
    bodyTemplate: `========================================================================
               MYBANK LIMITED — MASTER SERVICE AGREEMENT
              (FIELD INVESTIGATION AGENCY — {{VERSION_SUMMARY}})
========================================================================
Agreement Ref      : {{AGREEMENT_ID}}   |   Workflow Request : {{REQUEST_ID}}
Legal Concurrence  : {{LEGAL_REF_NO}}   |   Legal Counsel    : {{LEGAL_COUNSEL}}
Draft Generated On : {{GENERATED_DATE}}

THIS AGREEMENT is entered into by and between:

1. PARTIES
   (a) MYBANK LIMITED (Initiating Office: {{INITIATING_BRANCH}}) ("Bank"); AND
   (b) {{AGENCY_NAME}}, a {{CONSTITUTION}} ({{AGENCY_TYPE}}), Registration No.
       {{REGISTRATION_NO}}, PAN {{ENTITY_PAN}}, GSTIN {{GSTIN}}, Registered Office:
       {{REGISTERED_ADDRESS}}, represented by {{PRINCIPAL_NAME}} ({{PRINCIPAL_CONTACT}})
       ("Investigation Agency").

2. SCOPE OF FIELD INVESTIGATION & SLA OBLIGATIONS
   The Investigation Agency shall perform physical residence, office, employment,
   and trade reference verifications with geo-tagged evidence within Bank TAT SLAs.
   - Effective Term   : {{CONTRACT_START_DATE}} to {{CONTRACT_EXPIRY_DATE}}
   - Service Branches : {{SERVICE_BRANCHES}}
   - Geo-Limit        : {{SERVICE_GEO_LIMIT}}

3. APPROVED FEE SCHEDULE & SURCHARGES (ANNEXURE A)
   NCM Sanction Ref   : {{NCM_REF_NO}} (Max Fee Cap: {{NCM_MAX_FEE_CAP}})
   Special Conditions : {{NCM_CONDITIONS}}

   A. Agreed Verification Fee Matrix:
{{CHARGES_MATRIX_TABLE}}

   B. Out-of-Geo-Limit & Extra Charges:
{{EXTRA_CHARGES_TABLE}}

4. DATA PRIVACY, CODE OF CONDUCT & INDEMNITY
   4.1 Field executives shall carry valid authorization IDs and adhere strictly
       to RBI Fair Practices Code and Digital Personal Data Protection norms.
   4.2 Any fabricated visit, unauthorized disclosure, or breach of confidentiality
       shall trigger immediate termination and blacklisting.

5. JURISDICTION & DISPUTE RESOLUTION
   Courts at {{JURISDICTION}} shall have exclusive jurisdiction over all disputes.

FOR MYBANK LIMITED                        FOR {{AGENCY_NAME}}
Authorized Signatory                      {{PRINCIPAL_NAME}} (Authorized Signatory)`,
  },
  {
    id: 'TPL-REN-ADD-V2',
    templateCode: 'REN-ADD-V2',
    templateName: 'MyBank Standard Agreement Renewal Addendum v2.0',
    version: 'v2.0',
    requestTypes: ['RENEWAL'],
    applicableAgencyTypes: ['ALL'],
    isActive: true,
    description: 'Standard Renewal Addendum extending validity tenure and activating the revised Charge Matrix version.',
    updatedAt: '2026-11-10',
    updatedBy: 'Legal Department',
    bodyTemplate: `========================================================================
              MYBANK LIMITED — AGREEMENT RENEWAL ADDENDUM
                        ({{VERSION_SUMMARY}})
========================================================================
Parent Agreement   : {{AGREEMENT_ID}}   |   Renewal Request  : {{REQUEST_ID}}
Legal Concurrence  : {{LEGAL_REF_NO}}   |   Legal Counsel    : {{LEGAL_COUNSEL}}
Draft Generated On : {{GENERATED_DATE}}

THIS RENEWAL ADDENDUM ("Addendum") supplements and renews the Principal Master
Service Agreement bearing Agreement ID {{AGREEMENT_ID}} between:
  - MYBANK LIMITED ("Bank"), and
  - {{AGENCY_NAME}} ({{AGENCY_TYPE}} | PAN: {{ENTITY_PAN}} | GSTIN: {{GSTIN}}),
    represented by {{PRINCIPAL_NAME}} ({{PRINCIPAL_CONTACT}}) ("Agency").

1. RENEWAL PURPOSE & BUSINESS JUSTIFICATION
   {{AMENDMENT_REASON}}

2. EXTENDED VALIDITY TERM & COVERAGE
   - Renewed Contract Term : {{CONTRACT_START_DATE}} to {{CONTRACT_EXPIRY_DATE}}
   - Covered Branches      : {{SERVICE_BRANCHES}}
   - Service Geo-Limit     : {{SERVICE_GEO_LIMIT}}

3. REVISED VERSION-CONTROLLED CHARGES MATRIX (SUPERSEDES PRIOR MATRIX)
   NCM Sanction Ref : {{NCM_REF_NO}} (Approved Cap: {{NCM_MAX_FEE_CAP}})
   NCM Conditions   : {{NCM_CONDITIONS}}

   A. Revised Tariff Schedule:
{{CHARGES_MATRIX_TABLE}}

   B. Revised Extra Charges / OGL Schedule:
{{EXTRA_CHARGES_TABLE}}

4. CONTINUITY OF PRINCIPAL AGREEMENT
   All covenants, indemnities, confidentiality, RBI outsourcing clauses, and
   jurisdiction ({{JURISDICTION}}) under {{AGREEMENT_ID}} remain in full force.

FOR MYBANK LIMITED                        FOR {{AGENCY_NAME}}
Authorized Signatory                      {{PRINCIPAL_NAME}} (Authorized Signatory)`,
  },
  {
    id: 'TPL-AMD-ADD-V2',
    templateCode: 'AMD-ADD-V2',
    templateName: 'MyBank Commercial & Tariff Amendment Addendum v2.0',
    version: 'v2.0',
    requestTypes: ['AMENDMENT'],
    applicableAgencyTypes: ['ALL'],
    isActive: true,
    description: 'Mid-term Amendment Addendum for commercial tariff revisions, extra charges, or branch jurisdiction changes.',
    updatedAt: '2026-11-10',
    updatedBy: 'Legal Department',
    bodyTemplate: `========================================================================
           MYBANK LIMITED — COMMERCIAL AMENDMENT ADDENDUM
                        ({{VERSION_SUMMARY}})
========================================================================
Parent Agreement   : {{AGREEMENT_ID}}   |   Amendment Request: {{REQUEST_ID}}
Legal Concurrence  : {{LEGAL_REF_NO}}   |   Legal Counsel    : {{LEGAL_COUNSEL}}
Draft Generated On : {{GENERATED_DATE}}

THIS AMENDMENT ADDENDUM modifies the existing Master Service Agreement
{{AGREEMENT_ID}} executed between MYBANK LIMITED ("Bank") and {{AGENCY_NAME}}
(PAN: {{ENTITY_PAN}} | GSTIN: {{GSTIN}} | Principal: {{PRINCIPAL_NAME}}) ("Agency").

1. SCOPE & JUSTIFICATION OF AMENDMENT
   {{AMENDMENT_REASON}}

2. EFFECTIVE SCHEDULE & TERRITORY
   - Governing Validity : {{CONTRACT_START_DATE}} to {{CONTRACT_EXPIRY_DATE}}
   - Service Branches   : {{SERVICE_BRANCHES}}
   - Service Geo-Limit  : {{SERVICE_GEO_LIMIT}}

3. AMENDED CHARGES MATRIX (EFFECTIVE UPON ACTIVATION)
   NCM Approval Ref : {{NCM_REF_NO}} (Max Fee Cap: {{NCM_MAX_FEE_CAP}})
   Sanction Remarks : {{NCM_CONDITIONS}}

   A. Amended Professional Fee Schedule:
{{CHARGES_MATRIX_TABLE}}

   B. Amended Extra Charges / OGL Schedule:
{{EXTRA_CHARGES_TABLE}}

4. RATIFICATION
   Except as expressly amended herein, all remaining terms, indemnity, SLA, and
   governing jurisdiction ({{JURISDICTION}}) of {{AGREEMENT_ID}} remain unchanged.

FOR MYBANK LIMITED                        FOR {{AGENCY_NAME}}
Authorized Signatory                      {{PRINCIPAL_NAME}} (Authorized Signatory)`,
  },
];

// Streamlined 4-tab Maker-Checker workflow:
// 1. Initiation & Screening (Credit Manager -> NCM Authority)
// 2. Due Diligence & Approval (Credit Manager -> Committee Approval)
// 3. Legal Drafting & Vetting (Credit Manager -> Legal Team)
// 4. Execution & Activation (Credit Manager -> Legal Team)
export const AGREEMENT_WORKFLOW_STAGES: AgreementWorkflowStageMeta[] = [
  {
    key: 'REQUEST_GENERATION',
    stepNumber: 1,
    label: 'Request Initiation & Bureau Screening',
    shortLabel: 'Initiation & Screening',
    ownerTeam: 'Credit Manager (Recommender) → NCM Authority (Approver)',
    description:
      'Agency profile, POI/POA, and CIBIL bureau screening by Recommender — approved by NCM Authority',
  },
  {
    key: 'VERIFICATION',
    stepNumber: 2,
    label: 'Due Diligence & Committee Approval',
    shortLabel: 'Due Diligence & Approval',
    ownerTeam: 'Credit Manager (Recommender) → Committee Authority (Approver)',
    description:
      'KYC verification, document checklist, RCU screening, and billing-linked tariff matrix by Recommender — approved by Committee Authority',
  },
  {
    key: 'LEGAL_CONCURRENCE',
    stepNumber: 3,
    label: 'Legal Drafting & Vetting',
    shortLabel: 'Legal Drafting & Vetting',
    ownerTeam: 'Credit Manager (Recommender) → Legal Team (Approver)',
    description:
      'Agreement template merge and draft preparation by Recommender — legal vetting and concurrence lock by Legal Team',
  },
  {
    key: 'EXECUTION',
    stepNumber: 4,
    label: 'Execution & Activation',
    shortLabel: 'Execution & Activation',
    ownerTeam: 'Credit Manager (Recommender) → Legal Team (Approver)',
    description:
      'Contract validity, service branches, stamp duty, and executed copy by Recommender — final legal sign-off and activation by Legal Team',
  },
];

export const INITIAL_VERIFICATION_CHECK_CONFIGS: AgreementVerificationCheckConfig[] = [
  {
    id: 'VER-PAN',
    checkCode: 'PAN',
    checkName: 'Entity PAN Verification',
    category: 'KYC_API',
    executionMode: 'API',
    providerName: 'NSDL / Protean PAN API',
    apiEndpoint: 'https://api.mybank.internal/kyc/v2/pan/verify',
    httpMethod: 'POST',
    authType: 'API_KEY',
    timeoutMs: 8000,
    payloadSourceField: 'entityPan',
    actionLabel: 'Validate PAN',
    applicableAgencyTypes: ['ALL'],
    mandatory: true,
    isActive: true,
    description: 'Verifies entity PAN status, constitution match, and legal name against NSDL registry',
  },
  {
    id: 'VER-GST',
    checkCode: 'GST',
    checkName: 'GSTIN Registration & Filing Check',
    category: 'KYC_API',
    executionMode: 'API',
    providerName: 'GSTN Public Search API',
    apiEndpoint: 'https://api.mybank.internal/kyc/v2/gstin/validate',
    httpMethod: 'POST',
    authType: 'BEARER_TOKEN',
    timeoutMs: 10000,
    payloadSourceField: 'gstin',
    actionLabel: 'Validate GST',
    applicableAgencyTypes: ['ALL'],
    mandatory: true,
    isActive: true,
    description: 'Validates active GSTIN status, state jurisdiction, and recent GSTR-3B return regularity',
  },
  {
    id: 'VER-UDYAM',
    checkCode: 'UDYAM',
    checkName: 'UDYAM MSME Verification',
    category: 'KYC_API',
    executionMode: 'API',
    providerName: 'NIC Udyam Portal API',
    apiEndpoint: 'https://api.mybank.internal/kyc/v2/udyam/verify',
    httpMethod: 'POST',
    authType: 'API_KEY',
    timeoutMs: 8000,
    payloadSourceField: 'udyamNumber',
    actionLabel: 'Validate UDYAM',
    applicableAgencyTypes: ['ALL'],
    mandatory: false,
    isActive: true,
    description: 'Verifies MSME Udyam registration classification for statutory payment cycle compliance',
  },
  {
    id: 'VER-ITR',
    checkCode: 'ITR',
    checkName: 'ITR Filing & Tax Compliance Check',
    category: 'TAX_COMPLIANCE',
    executionMode: 'API',
    providerName: 'ITD / Perfios ITR API',
    apiEndpoint: 'https://api.mybank.internal/kyc/v2/itr/status',
    httpMethod: 'POST',
    authType: 'OAUTH2',
    timeoutMs: 12000,
    payloadSourceField: 'entityPan',
    actionLabel: 'Validate ITR',
    applicableAgencyTypes: ['ALL'],
    mandatory: true,
    isActive: true,
    description: 'Confirms last 2 assessment years ITR filing status and Section 206AB TDS compliance',
  },
  {
    id: 'VER-RCU',
    checkCode: 'RCU',
    checkName: 'RCU Screening & Verification',
    category: 'RISK_RCU',
    executionMode: 'WORKFLOW_API',
    providerName: 'MyBank RCU Screening Hub',
    apiEndpoint: 'https://api.mybank.internal/rcu/v1/initiate',
    httpMethod: 'POST',
    authType: 'BEARER_TOKEN',
    timeoutMs: 15000,
    payloadSourceField: 'entityPan',
    actionLabel: 'Initiate RCU',
    applicableAgencyTypes: ['ALL'],
    mandatory: true,
    isActive: true,
    description: 'Triggers Risk Containment Unit (RCU) document authenticity & negative database screening',
  },
  {
    id: 'VER-BANK',
    checkCode: 'BANK_PENNY_DROP',
    checkName: 'Bank Account Penny Drop',
    category: 'BANK_VERIFY',
    executionMode: 'API',
    providerName: 'NPCI IMPS Penny Drop',
    apiEndpoint: 'https://api.mybank.internal/payments/v1/penny-drop',
    httpMethod: 'POST',
    authType: 'HMAC_SIGNATURE',
    timeoutMs: 10000,
    payloadSourceField: 'bankAccountNo',
    actionLabel: 'Verify Account',
    applicableAgencyTypes: ['ALL'],
    mandatory: false,
    isActive: true,
    description: 'Performs ₹1 IMPS penny drop to confirm active beneficiary account name & IFSC match',
  },
];

export const INITIAL_DRAFT_DOC_CHECKLIST_MASTER: AgreementDraftChecklistMasterItem[] = [
  {
    id: 'DRF-CHK-001',
    docName: 'Signed Commercial Tariff & Fee Schedule Acceptance Sheet',
    category: 'COMMERCIAL_TARIFF',
    mandatory: true,
    applicableAgencyTypes: ['ALL'],
    description: 'Agency sign-off confirming agreed base fees, OGL surcharges, and billing cycle terms',
    isActive: true,
  },
  {
    id: 'DRF-CHK-002',
    docName: 'Board Resolution / Partnership Authorization for Signatory',
    category: 'SIGNATORY',
    mandatory: true,
    applicableAgencyTypes: ['ALL'],
    description: 'Certified authorization empowering the named agency signatory to execute the Master Service Agreement',
    isActive: true,
  },
  {
    id: 'DRF-CHK-003',
    docName: 'Non-Disclosure & Data Confidentiality Undertaking (NDA)',
    category: 'LEGAL_MSA',
    mandatory: true,
    applicableAgencyTypes: ['ALL'],
    description: 'Signed confidentiality undertaking compliant with RBI outsourcing & customer data protection norms',
    isActive: true,
  },
  {
    id: 'DRF-CHK-004',
    docName: 'Professional Indemnity Insurance Policy Copy',
    category: 'COMPLIANCE',
    mandatory: true,
    applicableAgencyTypes: ['VALUER', 'TECHNICAL', 'LEGAL'],
    description: 'Active indemnity insurance cover matching bank empanelment threshold',
    isActive: true,
  },
  {
    id: 'DRF-CHK-005',
    docName: 'Anti-Bribery, Ethics & Code of Conduct Declaration',
    category: 'COMPLIANCE',
    mandatory: true,
    applicableAgencyTypes: ['ALL'],
    description: 'Signed declaration on zero conflict-of-interest and ethical valuation/field conduct',
    isActive: true,
  },
  {
    id: 'DRF-CHK-006',
    docName: 'Branch Coverage, Geo-Limit & Escalation Matrix Annexure',
    category: 'COMMERCIAL_TARIFF',
    mandatory: false,
    applicableAgencyTypes: ['ALL'],
    description: 'Mapped branch roster and L1/L2/L3 escalation contact matrix',
    isActive: true,
  },
];

export function buildIdentificationRowsFromKyc(
  kyc?: AgencyAgreementWorkflowRequest['kycDetails']
): AgencyIdentificationItem[] {
  if (kyc?.identifications && kyc.identifications.length > 0) {
    return kyc.identifications;
  }
  const rows: AgencyIdentificationItem[] = [
    {
      id: 'ID-PAN',
      purpose: 'POI',
      docType: kyc?.poiDocType || 'Entity PAN Card',
      idNumber: kyc?.entityPan || '',
      fileName: kyc?.poiFileName || '',
      mandatory: true,
    },
    {
      id: 'ID-GST-POA',
      purpose: 'POA',
      docType: kyc?.poaDocType || 'GSTIN Registration Certificate',
      idNumber: kyc?.gstin || '',
      fileName: kyc?.poaFileName || '',
      mandatory: true,
    },
  ];
  if (kyc?.cinOrFirmRegNo) {
    rows.push({
      id: 'ID-CIN',
      purpose: 'REGISTRATION',
      docType: 'CIN / LLPIN / Firm Registration',
      idNumber: kyc.cinOrFirmRegNo,
      fileName: '',
    });
  }
  if (kyc?.udyamNumber) {
    rows.push({
      id: 'ID-UDYAM',
      purpose: 'REGISTRATION',
      docType: 'UDYAM MSME Registration',
      idNumber: kyc.udyamNumber,
      fileName: '',
    });
  }
  return rows;
}

export function syncKycFieldsFromIdentifications(
  kyc: AgencyAgreementWorkflowRequest['kycDetails'],
  rows: AgencyIdentificationItem[]
): AgencyAgreementWorkflowRequest['kycDetails'] {
  const panRow =
    rows.find((r) => /pan/i.test(r.docType) && !/principal/i.test(r.docType)) ||
    rows.find((r) => r.purpose === 'POI');
  const gstRow = rows.find((r) => /gst/i.test(r.docType));
  const cinRow = rows.find((r) => /cin|llpin|incorporation|partnership|firm/i.test(r.docType));
  const udyamRow = rows.find((r) => /udyam|msme/i.test(r.docType));
  const poiRow = rows.find((r) => r.purpose === 'POI') || panRow;
  const poaRow = rows.find((r) => r.purpose === 'POA') || gstRow;

  return {
    ...kyc,
    identifications: rows,
    entityPan: panRow ? panRow.idNumber.trim().toUpperCase() : kyc.entityPan || '',
    gstin: gstRow ? gstRow.idNumber.trim().toUpperCase() : kyc.gstin || '',
    cinOrFirmRegNo: cinRow ? cinRow.idNumber.trim().toUpperCase() : kyc.cinOrFirmRegNo || '',
    udyamNumber: udyamRow ? udyamRow.idNumber.trim().toUpperCase() : kyc.udyamNumber || '',
    poiDocType: poiRow?.docType || kyc.poiDocType || POI_DOC_TYPES[0],
    poiFileName: poiRow?.fileName ?? kyc.poiFileName ?? '',
    poaDocType: poaRow?.docType || kyc.poaDocType || POA_DOC_TYPES[0],
    poaFileName: poaRow?.fileName ?? kyc.poaFileName ?? '',
  };
}

export function normalizeWorkflowStage(
  stage: AgencyAgreementWorkflowStage
): AgencyAgreementWorkflowStage {
  if (stage === 'KYC_COLLECTION' || stage === 'CIBIL_INITIATION') return 'REQUEST_GENERATION';
  if (stage === 'NCM_APPROVAL') return 'VERIFICATION';
  if (stage === 'DRAFT_FINAL') return 'EXECUTION';
  return stage;
}

export function mapStageToStepperKey(
  stage: AgencyAgreementWorkflowStage
): AgencyAgreementWorkflowStage {
  const normalized = normalizeWorkflowStage(stage);
  if (normalized === 'COMMITTEE_APPROVAL') {
    return 'VERIFICATION';
  }
  if (normalized === 'LEGAL_REVIEW' || normalized === 'AGREEMENT_CREATED') {
    return 'EXECUTION';
  }
  return normalized;
}

export function getWorkflowStageIndex(stage: AgencyAgreementWorkflowStage): number {
  const stepperKey = mapStageToStepperKey(stage);
  const idx = AGREEMENT_WORKFLOW_STAGES.findIndex((s) => s.key === stepperKey);
  return idx >= 0 ? idx : 0;
}

export function getWorkflowStageMeta(stage: AgencyAgreementWorkflowStage): AgreementWorkflowStageMeta {
  const normalized = normalizeWorkflowStage(stage);
  if (normalized === 'COMMITTEE_APPROVAL') {
    return {
      key: 'COMMITTEE_APPROVAL',
      stepNumber: 2,
      label: 'Due Diligence · Committee Approval',
      shortLabel: 'Due Diligence & Approval',
      ownerTeam: 'Committee Approval (Role-Gated)',
      requiredRbacKey: 'agreementNcmApproval',
      requiredRoleLabel: 'Committee Approval Authority (CREDIT_RISK_MANAGER)',
      description:
        'Committee sanction on verified KYC/RCU, tariff matrix & fee cap before Legal Drafting & Vetting',
    };
  }
  if (normalized === 'LEGAL_REVIEW') {
    return {
      key: 'LEGAL_REVIEW',
      stepNumber: 4,
      label: 'Execution · Final Legal Sign-Off',
      shortLabel: 'Execution & Activation',
      ownerTeam: 'Legal Team (Role-Gated)',
      requiredRbacKey: 'agreementLegalConcurrence',
      requiredRoleLabel: 'Legal Team (LEGAL_TECHNICAL_OFFICER)',
      description:
        'Final Legal verification of e-stamp, counter-signatures & locked draft prior to Agreement ID activation',
    };
  }
  if (normalized === 'AGREEMENT_CREATED') {
    return {
      key: 'AGREEMENT_CREATED',
      stepNumber: 4,
      label: 'Agreement Activated',
      shortLabel: 'Execution & Activation',
      ownerTeam: 'System Registry',
      description: 'Agreement ID created and published live to Agreement Register',
    };
  }
  return (
    AGREEMENT_WORKFLOW_STAGES.find((s) => s.key === normalized) || AGREEMENT_WORKFLOW_STAGES[0]
  );
}

export function resolveVerificationSourceValue(
  req: Pick<AgencyAgreementWorkflowRequest, 'kycDetails' | 'registrationNo'>,
  sourceField?: AgreementVerificationCheckConfig['payloadSourceField']
): string {
  const kyc = req.kycDetails || ({} as AgencyAgreementWorkflowRequest['kycDetails']);
  switch (sourceField) {
    case 'entityPan':
      return kyc.entityPan || '';
    case 'gstin':
      return kyc.gstin || '';
    case 'udyamNumber':
      return kyc.udyamNumber || '';
    case 'cinOrFirmRegNo':
      return kyc.cinOrFirmRegNo || req.registrationNo || '';
    case 'bankAccountNo':
      return kyc.bankAccountNo ? `${kyc.bankAccountNo}${kyc.ifscCode ? ` / ${kyc.ifscCode}` : ''}` : '';
    default:
      return kyc.entityPan || '';
  }
}

export function buildVerificationItemsFromConfig(
  configs: AgreementVerificationCheckConfig[],
  req: Pick<AgencyAgreementWorkflowRequest, 'agencyType' | 'kycDetails' | 'registrationNo' | 'verificationDetails'>
): AgreementWorkflowVerificationItem[] {
  const activeConfigs = (configs && configs.length > 0
    ? configs
    : INITIAL_VERIFICATION_CHECK_CONFIGS
  ).filter((cfg) => {
    if (!cfg.isActive) return false;
    if (!cfg.applicableAgencyTypes || cfg.applicableAgencyTypes.length === 0) return true;
    if (cfg.applicableAgencyTypes.includes('ALL')) return true;
    if (!req.agencyType) return true;
    return cfg.applicableAgencyTypes.includes(req.agencyType);
  });

  const existingChecks = req.verificationDetails?.checks || [];
  const existingMap = new Map<string, AgreementWorkflowVerificationItem>();
  existingChecks.forEach((chk) => {
    if (chk.configId) existingMap.set(chk.configId, chk);
    existingMap.set(chk.id, chk);
    if (chk.checkCode) existingMap.set(`CODE:${chk.checkCode}`, chk);
  });

  const merged: AgreementWorkflowVerificationItem[] = activeConfigs.map((cfg) => {
    const existing =
      existingMap.get(cfg.id) || existingMap.get(`CODE:${cfg.checkCode}`);
    const derivedValue = resolveVerificationSourceValue(req, cfg.payloadSourceField);
    if (existing) {
      return {
        ...existing,
        configId: cfg.id,
        checkCode: cfg.checkCode,
        checkName: cfg.checkName,
        category: cfg.category,
        executionMode: cfg.executionMode,
        providerName: cfg.providerName,
        apiEndpoint: cfg.apiEndpoint,
        httpMethod: cfg.httpMethod,
        actionLabel: cfg.actionLabel || (cfg.executionMode === 'WORKFLOW_API' ? `Initiate ${cfg.checkCode}` : `Validate ${cfg.checkCode}`),
        mandatory: cfg.mandatory,
        inputValue: existing.inputValue || derivedValue,
      };
    }
    return {
      id: cfg.id,
      configId: cfg.id,
      checkCode: cfg.checkCode,
      checkName: cfg.checkName,
      category: cfg.category,
      executionMode: cfg.executionMode,
      providerName: cfg.providerName,
      apiEndpoint: cfg.apiEndpoint,
      httpMethod: cfg.httpMethod,
      actionLabel:
        cfg.actionLabel ||
        (cfg.executionMode === 'WORKFLOW_API'
          ? `Initiate ${cfg.checkCode}`
          : `Validate ${cfg.checkCode}`),
      mandatory: cfg.mandatory,
      inputValue: derivedValue,
      status: 'PENDING',
    };
  });

  // Keep any previously executed historical checks or user-added custom identification checks
  existingChecks.forEach((chk) => {
    const alreadyPresent = merged.some(
      (m) => m.configId === chk.configId || m.id === chk.id || m.checkCode === chk.checkCode
    );
    if (!alreadyPresent && (chk.status !== 'PENDING' || chk.id.startsWith('CUSTOM-ID-'))) {
      merged.push(chk);
    }
  });

  return merged;
}

export function deriveRcuDetailsFromWorkflow(
  req: Pick<AgencyAgreementWorkflowRequest, 'verificationDetails'>
): NonNullable<NonNullable<AgencyAgreementWorkflowRequest['verificationDetails']>['rcuDetails']> {
  if (req.verificationDetails?.rcuDetails) {
    return req.verificationDetails.rcuDetails;
  }
  const legacyRcu = (req.verificationDetails?.checks || []).find(
    (c) => c.category === 'RISK_RCU' || c.checkCode === 'RCU'
  );
  if (legacyRcu) {
    const mappedStatus =
      legacyRcu.status === 'VERIFIED'
        ? 'POSITIVE'
        : legacyRcu.status === 'INITIATED'
        ? 'INITIATED'
        : legacyRcu.status === 'WAIVED'
        ? 'WAIVED'
        : legacyRcu.status === 'FAILED'
        ? 'NEGATIVE'
        : 'PENDING';
    return {
      rcuRefNumber: legacyRcu.apiRefId || '',
      rcuAgencyName: legacyRcu.providerName || 'Internal RCU Desk',
      initiatedAt: legacyRcu.verifiedAt || '',
      initiatedBy: legacyRcu.verifiedBy || '',
      reportStatus: mappedStatus,
      reportFileName:
        mappedStatus === 'POSITIVE' ? `${legacyRcu.apiRefId || 'RCU'}_Screening_Report.pdf` : '',
      reportSavedAt: mappedStatus === 'POSITIVE' ? legacyRcu.verifiedAt || '' : '',
      reportSavedBy: mappedStatus === 'POSITIVE' ? legacyRcu.verifiedBy || '' : '',
      remarks: legacyRcu.responseSummary || '',
    };
  }
  return {
    rcuRefNumber: '',
    rcuAgencyName: 'Internal RCU Desk',
    reportStatus: 'PENDING',
    reportFileName: '',
    remarks: '',
  };
}

export function buildDraftDocumentsFromMaster(
  masterItems: AgreementDraftChecklistMasterItem[],
  agencyType?: string,
  existingDocs: AgreementWorkflowDraftDoc[] = []
): AgreementWorkflowDraftDoc[] {
  const activeMaster = (masterItems && masterItems.length > 0
    ? masterItems
    : INITIAL_DRAFT_DOC_CHECKLIST_MASTER
  ).filter((item) => {
    if (!item.isActive) return false;
    if (!item.applicableAgencyTypes || item.applicableAgencyTypes.length === 0) return true;
    if (item.applicableAgencyTypes.includes('ALL')) return true;
    if (!agencyType) return true;
    return item.applicableAgencyTypes.includes(agencyType);
  });

  const existingByMasterId = new Map<string, AgreementWorkflowDraftDoc>();
  existingDocs.forEach((doc) => {
    if (!doc.isAdditional) {
      if (doc.masterItemId) existingByMasterId.set(doc.masterItemId, doc);
      existingByMasterId.set(doc.id, doc);
    }
  });

  const merged: AgreementWorkflowDraftDoc[] = activeMaster.map((m) => {
    const existing = existingByMasterId.get(m.id);
    if (existing) {
      return {
        ...existing,
        masterItemId: m.id,
        docName: m.docName,
        category: m.category,
        mandatory: m.mandatory,
        uploadDate:
          existing.uploadDate ||
          (existing.fileName && existing.collectedAt
            ? existing.collectedAt.split(' ')[0]
            : undefined),
      };
    }
    return {
      id: m.id,
      masterItemId: m.id,
      docName: m.docName,
      category: m.category,
      mandatory: m.mandatory,
      status: 'PENDING',
    };
  });

  // Preserve any custom/additional/historical docs already attached on this request
  existingDocs.forEach((doc) => {
    const alreadyPresent = merged.some(
      (item) =>
        item.id === doc.id ||
        (!doc.isAdditional && doc.masterItemId && item.masterItemId === doc.masterItemId)
    );
    if (!alreadyPresent) {
      merged.push({
        ...doc,
        uploadDate:
          doc.uploadDate ||
          (doc.fileName && doc.collectedAt ? doc.collectedAt.split(' ')[0] : undefined),
      });
    }
  });

  return merged;
}

export function findDefaultTemplateForRequest(
  templates: AgreementTemplateMaster[] | undefined,
  req: Pick<AgencyAgreementWorkflowRequest, 'agencyType' | 'requestType' | 'legalConcurrence'>
): AgreementTemplateMaster {
  const activeList = (templates && templates.length > 0 ? templates : INITIAL_AGREEMENT_TEMPLATES).filter(
    (t) => t.isActive !== false
  );
  const pool = activeList.length > 0 ? activeList : INITIAL_AGREEMENT_TEMPLATES;

  if (req.legalConcurrence?.draftTemplateId) {
    const byId = pool.find((t) => t.id === req.legalConcurrence.draftTemplateId);
    if (byId) return byId;
  }
  if (req.legalConcurrence?.draftTemplateName) {
    const byName = pool.find((t) => t.templateName === req.legalConcurrence.draftTemplateName);
    if (byName) return byName;
  }

  const reqType: AgreementLifecycleRequestType = req.requestType || 'NEW';
  const agencyType = req.agencyType || '';

  // Priority 1: Exact match on requestType AND agencyType
  const exactBoth = pool.find(
    (t) =>
      t.requestTypes.includes(reqType) &&
      t.applicableAgencyTypes.includes(agencyType) &&
      !t.applicableAgencyTypes.includes('ALL')
  );
  if (exactBoth) return exactBoth;

  // Priority 2: Match on requestType with ALL agency types
  const matchReqType = pool.find(
    (t) =>
      t.requestTypes.includes(reqType) &&
      (t.applicableAgencyTypes.includes('ALL') || t.applicableAgencyTypes.length === 0)
  );
  if (matchReqType) return matchReqType;

  // Priority 3: Match on agencyType with ALL request types
  const matchAgency = pool.find(
    (t) =>
      t.applicableAgencyTypes.includes(agencyType) &&
      (t.requestTypes.includes('ALL') || t.requestTypes.includes(reqType))
  );
  if (matchAgency) return matchAgency;

  return pool[0];
}

export function renderAgreementTemplate(
  bodyTemplate: string,
  req: AgencyAgreementWorkflowRequest
): string {
  const lc = req.legalConcurrence;
  const df = req.draftFinal;
  const kyc = req.kycDetails;
  const reqType = req.requestType || 'NEW';
  const startDate = df?.contractStartDate || req.proposedStartDate || 'To be confirmed at Execution';
  const expiryDate = df?.contractExpiryDate || req.proposedExpiryDate || 'To be confirmed at Execution';
  const branchSummary =
    req.serviceBranchNames && req.serviceBranchNames.length > 0
      ? req.serviceBranchNames.join(', ')
      : req.serviceBranchCodes && req.serviceBranchCodes.length > 0
      ? req.serviceBranchCodes.join(', ')
      : 'To be confirmed at Execution stage';

  const tariffLines =
    df?.tariffs && df.tariffs.length > 0
      ? df.tariffs
          .map(
            (t, i) =>
              `   ${i + 1}. ${t.serviceTier} (${t.serviceType}) — INR ${t.charge.toLocaleString('en-IN')}`
          )
          .join('\n')
      : '   (No tariff rows configured yet)';

  const extraLines =
    df?.extraCharges && df.extraCharges.length > 0
      ? df.extraCharges
          .map(
            (e, i) =>
              `   ${i + 1}. ${e.chargeType} — INR ${e.charge.toLocaleString('en-IN')}${
                e.notes ? ` (${e.notes})` : ''
              }`
          )
          .join('\n')
      : '   None / As per Bank Standard OGL Policy';

  const versionSummary =
    reqType !== 'NEW' && req.parentAgreementId
      ? `${reqType} v${req.baseVersionNumber || 1}.0 -> v${
          req.targetVersionNumber || (req.baseVersionNumber || 1) + 1
        }.0`
      : 'NEW EMPANELMENT (v1.0)';

  const replacements: Record<string, string> = {
    '{{AGENCY_NAME}}': req.agencyName || 'TBD',
    '{{AGENCY_TYPE}}': req.agencyTypeName || req.agencyType || 'Empanelled Agency',
    '{{CONSTITUTION}}': (req.constitutionType || 'PRIVATE_LIMITED').replace(/_/g, ' '),
    '{{REGISTRATION_NO}}': req.registrationNo || kyc?.cinOrFirmRegNo || 'N/A',
    '{{ENTITY_PAN}}': kyc?.entityPan || 'N/A',
    '{{GSTIN}}': kyc?.gstin || 'N/A',
    '{{PRINCIPAL_NAME}}': req.agencyPrincipalName || 'Authorized Signatory',
    '{{PRINCIPAL_CONTACT}}': [req.emailId, req.mobileNo].filter(Boolean).join(' | ') || 'N/A',
    '{{REGISTERED_ADDRESS}}':
      [req.registeredAddress, req.city, req.state, req.pincode].filter(Boolean).join(', ') ||
      'As per Proof of Address',
    '{{INITIATING_BRANCH}}': req.initiatingBranchName || req.initiatingBranchCode || 'Head Office',
    '{{SERVICE_BRANCHES}}': branchSummary,
    '{{SERVICE_GEO_LIMIT}}': df?.finalServiceGeoLimit || req.serviceGeoLimit || 'As agreed at Execution',
    '{{CONTRACT_START_DATE}}': startDate,
    '{{CONTRACT_EXPIRY_DATE}}': expiryDate,
    '{{COMMITTEE_REF_NO}}':
      req.committeeApproval?.committeeRefNo || req.ncmApproval?.approvalRefNo || 'Pending',
    '{{COMMITTEE_DATE}}':
      req.committeeApproval?.meetingDate || req.committeeApproval?.decidedAt || 'Pending',
    '{{COMMITTEE_CHAIRPERSON}}':
      req.committeeApproval?.chairpersonName || req.ncmApproval?.approverName || 'Empanelment Committee',
    '{{NCM_REF_NO}}':
      req.committeeApproval?.committeeRefNo || req.ncmApproval?.approvalRefNo || 'Pending',
    '{{NCM_MAX_FEE_CAP}}': `INR ${(
      req.committeeApproval?.approvedMaxFeeCap ||
      req.ncmApproval?.approvedMaxFeeCap ||
      req.ncmRecommendation?.suggestedMaxFeeCap ||
      0
    ).toLocaleString('en-IN')}`,
    '{{NCM_CONDITIONS}}':
      req.committeeApproval?.conditions ||
      req.ncmApproval?.conditions ||
      'Standard Bank SLA covenants apply.',
    '{{LEGAL_REF_NO}}': lc?.legalRefNo || 'Pending',
    '{{LEGAL_COUNSEL}}': lc?.legalCounselName || 'Bank Legal Team',
    '{{JURISDICTION}}':
      lc?.governingJurisdiction ||
      [req.city, req.state].filter(Boolean).join(', ') ||
      'Mumbai, Maharashtra',
    '{{REQUEST_ID}}': req.requestId,
    '{{AGREEMENT_ID}}': req.generatedAgreementId || req.parentAgreementId || 'TO BE ASSIGNED',
    '{{VERSION_SUMMARY}}': versionSummary,
    '{{AMENDMENT_REASON}}':
      req.amendmentReason || req.businessJustification || 'As approved by Empanelment Committee.',
    '{{CHARGES_MATRIX_TABLE}}': tariffLines,
    '{{EXTRA_CHARGES_TABLE}}': extraLines,
    '{{GENERATED_DATE}}': lc?.generatedDraftAt || new Date().toISOString().split('T')[0],
  };

  let output = bodyTemplate;
  Object.entries(replacements).forEach(([token, val]) => {
    output = output.split(token).join(val);
  });
  return output;
}

export function buildDraftAgreementDocumentText(
  req: AgencyAgreementWorkflowRequest,
  templates?: AgreementTemplateMaster[]
): string {
  if (req.legalConcurrence?.vettedDraftContent?.trim()) {
    return req.legalConcurrence.vettedDraftContent;
  }
  const tpl = findDefaultTemplateForRequest(templates, req);
  if (tpl?.bodyTemplate) {
    return renderAgreementTemplate(tpl.bodyTemplate, req);
  }
  const lc = req.legalConcurrence;
  const df = req.draftFinal;
  const kyc = req.kycDetails;
  const template = lc.draftTemplateName || LEGAL_DRAFT_TEMPLATES[0];
  const jurisdiction = lc.governingJurisdiction || `${req.city || 'Mumbai'}, ${req.state || 'Maharashtra'}`;
  const draftRef = lc.generatedDraftRefNo || 'DRAFT-PENDING';
  const startDate = df?.contractStartDate || req.proposedStartDate || 'TBD';
  const expiryDate = df?.contractExpiryDate || req.proposedExpiryDate || 'TBD';
  const branchSummary =
    req.serviceBranchNames && req.serviceBranchNames.length > 0
      ? req.serviceBranchNames.join(', ')
      : 'To be confirmed at Execution stage';
  const tariffLines =
    df?.tariffs && df.tariffs.length > 0
      ? df.tariffs
          .map(
            (t, i) =>
              `  ${i + 1}. ${t.serviceTier} (${t.serviceType}) — INR ${t.charge.toLocaleString('en-IN')}`
          )
          .join('\n')
      : '  Commercial tariff schedule annexed at Verification stage.';

  const reqType = req.requestType || 'NEW';
  const versionLine =
    reqType !== 'NEW' && req.parentAgreementId
      ? `Lifecycle Action   : ${reqType} of ${req.parentAgreementId} (v${req.baseVersionNumber || 1}.0 -> v${req.targetVersionNumber || (req.baseVersionNumber || 1) + 1}.0)`
      : `Lifecycle Action   : NEW EMPANELMENT (Charge Matrix v1.0)`;

  return [
    '========================================================================',
    '               MYBANK LIMITED — MASTER SERVICE AGREEMENT                ',
    '                  (LEGAL-GENERATED EXECUTION DRAFT COPY)                ',
    '========================================================================',
    `Draft Reference No : ${draftRef}`,
    `Draft File Name    : ${lc.generatedDraftCopyName || df.draftDocumentName || 'Pending Generation'}`,
    `MSA Template       : ${template}`,
    `Workflow Request   : ${req.requestId}`,
    versionLine,
    `Legal Concurrence  : ${lc.legalRefNo || 'Pending'} (Counsel: ${lc.legalCounselName || 'Bank Legal Team'})`,
    `Generated On       : ${lc.generatedDraftAt || 'N/A'} by ${lc.generatedDraftBy || 'Bank Legal Team'}`,
    '------------------------------------------------------------------------',
    '',
    '1. PARTIES TO THE AGREEMENT',
    `   Bank   : MyBank Limited (Initiating Branch: ${req.initiatingBranchName || req.initiatingBranchCode})`,
    `   Agency : ${req.agencyName}`,
    `   Type   : ${req.agencyTypeName || req.agencyType} | Constitution: ${req.constitutionType.replace(/_/g, ' ')}`,
    `   Reg No : ${req.registrationNo || 'N/A'} | PAN: ${kyc.entityPan || 'N/A'} | GSTIN: ${kyc.gstin || 'N/A'}`,
    `   Office : ${[req.registeredAddress, req.city, req.state, req.pincode].filter(Boolean).join(', ') || 'As per POA'}`,
    `   Signatory : ${req.agencyPrincipalName} (${req.emailId} | ${req.mobileNo})`,
    '',
    '2. TERM & TERRITORIAL COVERAGE',
    `   Effective Term   : ${startDate} to ${expiryDate}`,
    `   Service Branches : ${branchSummary}`,
    `   Service Geo-Limit: ${df?.finalServiceGeoLimit || req.serviceGeoLimit || 'As agreed'}`,
    '',
    '3. COMMERCIAL APPROVAL & FEE SCHEDULE',
    `   NCM Sanction Ref : ${req.ncmApproval.approvalRefNo || 'Pending'} (Max Fee Cap: INR ${(req.ncmApproval.approvedMaxFeeCap || 0).toLocaleString('en-IN')})`,
    `   Sanction Terms   : ${req.ncmApproval.conditions || 'Standard bank SLA covenants apply.'}`,
    '   Agreed Tariffs:',
    tariffLines,
    '',
    '4. COMPLIANCE, INDEMNITY & RBI OUTSOURCING COVENANTS',
    '   - Agency shall adhere strictly to RBI Guidelines on Managing Risks and Code of',
    '     Conduct in Outsourcing of Financial Services by Banks.',
    '   - Agency indemnifies MyBank against gross negligence, misrepresentation, or breach',
    '     of confidentiality / customer data protection obligations.',
    `   - Deviation Notes: ${lc.deviationNotes || 'None — Standard MyBank MSA clauses apply without deviation.'}`,
    '',
    '5. GOVERNING LAW & JURISDICTION',
    `   This Agreement shall be governed by the laws of India with exclusive jurisdiction of courts at ${jurisdiction}.`,
    '',
    '6. EXECUTION & COUNTER-SIGNATURE BLOCK',
    `   For ${req.agencyName}: _______________________ (${req.agencyPrincipalName})`,
    `   For MyBank Limited : _______________________ (Authorized Bank Signatory)`,
    '========================================================================',
  ].join('\n');
}

export function createDefaultKycChecklist(): AgreementWorkflowKycDoc[] {
  return [
    {
      id: 'KYC-POI',
      docType: 'Proof of Identity (POI)',
      status: 'PENDING',
      mandatory: true,
    },
    {
      id: 'KYC-POA',
      docType: 'Proof of Address (POA)',
      status: 'PENDING',
      mandatory: true,
    },
  ];
}

export function generateNextWorkflowRequestId(existing: AgencyAgreementWorkflowRequest[]): string {
  const year = new Date().getFullYear();
  const maxNum = existing.reduce((max, item) => {
    const match = (item.requestId || '').match(/AGR-REQ-\d+-(\d+)/);
    const num = match ? parseInt(match[1], 10) : 0;
    return num > max ? num : max;
  }, 0);
  return `AGR-REQ-${year}-${String(maxNum + 1).padStart(3, '0')}`;
}

function formatNowStamp(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function computeNextDayIso(isoDate?: string): string {
  const today = new Date().toISOString().split('T')[0];
  if (!isoDate) return today;
  const parsed = new Date(isoDate);
  if (isNaN(parsed.getTime())) return today;
  parsed.setDate(parsed.getDate() + 1);
  const candidate = parsed.toISOString().split('T')[0];
  return candidate < today ? today : candidate;
}

function computeExpiryTwoYearsIso(startIso: string): string {
  const parsed = new Date(startIso);
  if (isNaN(parsed.getTime())) return startIso;
  parsed.setFullYear(parsed.getFullYear() + 2);
  parsed.setDate(parsed.getDate() - 1);
  return parsed.toISOString().split('T')[0];
}

export function createLifecycleWorkflowRequestFromAgreement(params: {
  agreement: AgencyAgreement;
  requestType: Extract<AgreementLifecycleRequestType, 'RENEWAL' | 'AMENDMENT'>;
  existingWorkflows: AgencyAgreementWorkflowRequest[];
  draftChecklistMaster: AgreementDraftChecklistMasterItem[];
  verificationConfigs: AgreementVerificationCheckConfig[];
  requestedBy: string;
  requestedByRole: string;
  reason?: string;
}): AgencyAgreementWorkflowRequest {
  const {
    agreement,
    requestType,
    existingWorkflows,
    draftChecklistMaster,
    verificationConfigs,
    requestedBy,
    requestedByRole,
    reason,
  } = params;

  const activeVersion = getActiveChargeMatrixVersion(agreement);
  const baseVersionNumber = activeVersion.versionNumber || agreement.currentVersion || 1;
  const targetVersionNumber = baseVersionNumber + 1;
  const targetVersionLabel = `v${targetVersionNumber}.0`;
  const requestId = generateNextWorkflowRequestId(existingWorkflows);
  const nowStamp = formatNowStamp();
  const todayIso = new Date().toISOString().split('T')[0];

  const isRenewal = requestType === 'RENEWAL';
  const nextStartDate = isRenewal
    ? computeNextDayIso(agreement.contractExpiryDate)
    : agreement.contractStartDate || todayIso;
  const nextExpiryDate = isRenewal
    ? computeExpiryTwoYearsIso(nextStartDate)
    : agreement.contractExpiryDate || computeExpiryTwoYearsIso(nextStartDate);

  const activeTariffs = getActiveAgreementTariffs(agreement);
  const activeExtraCharges = getActiveAgreementExtraCharges(agreement);

  const clonedTariffs = activeTariffs.map((t, idx) => ({
    ...t,
    id: `WTRF-${Date.now()}-${idx}`,
    applicableFrom: isRenewal ? nextStartDate : todayIso,
    versionNumber: targetVersionNumber,
    versionLabel: targetVersionLabel,
    trail: [...(t.trail || [])],
  }));

  const clonedExtraCharges = activeExtraCharges.map((e, idx) => ({
    ...e,
    id: `WEXT-${Date.now()}-${idx}`,
    applicableFrom: isRenewal ? nextStartDate : todayIso,
    versionNumber: targetVersionNumber,
    versionLabel: targetVersionLabel,
    trail: [...(e.trail || [])],
  }));

  const branchCodes = [...(agreement.serviceBranchCodes || (agreement as any).mappedBranchCodes || [])];
  const branchNames = [...(agreement.serviceBranchNames || [])];
  const geoLimitStr =
    typeof agreement.serviceGeoLimit === 'number'
      ? `Within ${agreement.serviceGeoLimit} KM radius`
      : agreement.serviceGeoLimit || 'Within 30 KM radius';

  const kycBase: AgencyAgreementWorkflowRequest['kycDetails'] = {
    entityPan: '',
    gstin: '',
    cinOrFirmRegNo: agreement.corporateCin || agreement.registrationNo || '',
    udyamNumber: '',
    principalPan: '',
    poiDocType: POI_DOC_TYPES[0],
    poiFileName: '',
    poaDocType: POA_DOC_TYPES[0],
    poaFileName: '',
    bankName: '',
    bankAccountNo: '',
    ifscCode: '',
    beneficiaryName: agreement.agencyName,
    checklist: createDefaultKycChecklist(),
    kycRemarks: `Carried forward from executed agreement ${agreement.agreementId} (v${baseVersionNumber}.0).`,
  };
  kycBase.identifications = buildIdentificationRowsFromKyc(kycBase);

  const actionLabel = isRenewal ? 'Renewal' : 'Amendment';
  const defaultReason = isRenewal
    ? `Renewal of executed agreement ${agreement.agreementId} (v${baseVersionNumber}.0 → ${targetVersionLabel}) with revised validity and version-controlled charge matrix.`
    : `Commercial / scope amendment to active agreement ${agreement.agreementId} (v${baseVersionNumber}.0 → ${targetVersionLabel}) with version-controlled charge matrix.`;

  const baseReq: AgencyAgreementWorkflowRequest = {
    requestId,
    requestType,
    parentAgreementId: agreement.agreementId,
    baseVersionNumber,
    targetVersionNumber,
    amendmentReason: (reason || '').trim() || defaultReason,
    currentStage: 'VERIFICATION',
    workflowStatus: 'IN_PROGRESS',
    agencyType: agreement.agencyType,
    agencyTypeName: agreement.agencyTypeName || agreement.agencyType,
    agencyName: agreement.agencyName,
    constitutionType: 'PRIVATE_LIMITED',
    registrationNo: agreement.ibbiFirmRegistration || agreement.registrationNo || '',
    agencyPrincipalName: agreement.agencyPrincipalName || '',
    mobileNo: agreement.mobileNo || '',
    emailId: agreement.emailId || '',
    registeredAddress: '',
    city: '',
    state: '',
    pincode: '',
    initiatingBranchCode: branchCodes[0] || '',
    initiatingBranchName: branchNames[0] || branchCodes[0] || '',
    serviceBranchCodes: branchCodes,
    serviceBranchNames: branchNames,
    serviceGeoLimit: geoLimitStr,
    proposedStartDate: nextStartDate,
    proposedExpiryDate: nextExpiryDate,
    businessJustification: (reason || '').trim() || defaultReason,
    requestedBy,
    requestedAt: nowStamp,
    kycDetails: kycBase,
    cibilDetails: {
      cibilRefNumber: '',
      commercialCmrRank: '',
      principalCibilScore: '',
      rbiCautionListStatus: 'PENDING',
      ibaCautionListStatus: 'PENDING',
      bureauOutcome: 'PENDING',
      remarks: '',
    },
    ncmRecommendation: {
      recommendedBy: requestedBy,
      recommendationStatus: 'RECOMMENDED',
      suggestedMaxFeeCap:
        clonedTariffs.length > 0 ? Math.max(...clonedTariffs.map((t) => Number(t.charge) || 0)) : 15000,
      remarks: `${actionLabel} recommended based on existing active agreement ${agreement.agreementId} (v${baseVersionNumber}.0).`,
      recommendedAt: nowStamp,
    },
    ncmApproval: {
      approvalRefNo: '',
      approverName: '',
      approverDesignation: 'Empanelment Committee',
      decision: 'PENDING',
      approvedMaxFeeCap:
        clonedTariffs.length > 0 ? Math.max(...clonedTariffs.map((t) => Number(t.charge) || 0)) : 15000,
    },
    verificationDetails: {
      checks: [],
      remarks: '',
    },
    committeeApproval: {
      committeeRefNo: '',
      committeeName: 'Empanelment & Vendor Approval Committee',
      meetingDate: todayIso,
      chairpersonName: '',
      committeeMembers: 'NCM, Head - Collateral Ops, Credit Risk Representative',
      decision: 'PENDING',
      approvedMaxFeeCap:
        clonedTariffs.length > 0 ? Math.max(...clonedTariffs.map((t) => Number(t.charge) || 0)) : 15000,
      conditions: '',
      remarks: '',
    },
    legalConcurrence: {
      legalRefNo: '',
      legalCounselName: '',
      decision: 'PENDING',
      constitutionVetted: false,
      indemnityClauseVetted: false,
      rbiOutsourcingCompliant: false,
      stampDutyJurisdictionConfirmed: false,
      draftTemplateName:
        agreement.agencyType === 'FI' ? LEGAL_DRAFT_TEMPLATES[1] : LEGAL_DRAFT_TEMPLATES[0],
      governingJurisdiction: 'Mumbai, Maharashtra',
      deviationNotes: `${actionLabel} Addendum to Master Agreement ${agreement.agreementId} (superseding v${baseVersionNumber}.0).`,
      remarks: '',
    },
    draftFinal: {
      draftVersion: `${targetVersionLabel}-DRAFT`,
      draftDocumentName: '',
      contractStartDate: nextStartDate,
      contractExpiryDate: nextExpiryDate,
      finalServiceGeoLimit: geoLimitStr,
      tariffs: clonedTariffs,
      extraCharges: clonedExtraCharges,
      draftDocuments: buildDraftDocumentsFromMaster(draftChecklistMaster, agreement.agencyType),
      agencyDraftAccepted: false,
      bankDraftVerified: false,
    },
    executionDetails: {
      executionMode: 'E_STAMP_ESIGN',
      stampPaperNumber: '',
      stampDutyAmount: 500,
      executionDate: '',
      agencySignatoryName: agreement.agencyPrincipalName || '',
      agencySignedDate: '',
      bankSignatoryName: '',
      bankSignatoryDesignation: 'VP - Credit Administration',
      bankCounterSignedDate: '',
      executedDocumentName: '',
    },
    legalReview: {
      legalReviewRefNo: '',
      reviewerName: '',
      decision: 'PENDING',
      stampDutyVerified: false,
      signaturesVerified: false,
      annexuresAndTariffVerified: false,
      draftChecklistVerified: false,
      remarks: '',
    },
    stageHistory: [
      {
        id: `STG-${Date.now()}-INIT`,
        stage: 'REQUEST_GENERATION',
        action: `${actionLabel} Initiated for ${agreement.agreementId} (v${baseVersionNumber}.0 → ${targetVersionLabel}) — Routed to Verification & Commercials`,
        actor: requestedBy,
        actorRole: requestedByRole,
        timestamp: nowStamp,
        decision: 'CREATED',
        remarks: `User Justification: ${(reason || '').trim() || defaultReason}`,
      },
    ],
    updatedAt: new Date().toISOString(),
  };

  baseReq.verificationDetails = {
    checks: buildVerificationItemsFromConfig(verificationConfigs, baseReq),
    remarks: '',
  };

  return baseReq;
}

export const INITIAL_AGREEMENT_WORKFLOWS: AgencyAgreementWorkflowRequest[] = [
  {
    requestId: 'AGR-REQ-2026-001',
    currentStage: 'VERIFICATION',
    workflowStatus: 'IN_PROGRESS',
    agencyType: 'VALUER',
    agencyTypeName: 'Valuer',
    agencyName: 'Colliers International India Valuation Services Pvt Ltd',
    constitutionType: 'PRIVATE_LIMITED',
    registrationNo: 'IBBI/RV-E/02/2021/412',
    agencyPrincipalName: 'Siddharth Deshmukh',
    mobileNo: '+91 98204 77812',
    emailId: 'empanelment@colliers-india.in',
    registeredAddress: 'Level 14, One BKC, Bandra Kurla Complex',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400051',
    initiatingBranchCode: 'MUM-BKC',
    initiatingBranchName: 'Mumbai - BKC Corporate Branch',
    serviceBranchCodes: ['MUM-BKC', 'PUN-FC', 'BLR-HSR'],
    serviceBranchNames: [
      'Mumbai - BKC Corporate Branch',
      'Pune - FC Road Branch',
      'Bangalore - HSR Layout Hub',
    ],
    serviceGeoLimit: 'Within 30 KM radius from servicing branch municipal boundary',
    proposedStartDate: '2026-12-01',
    proposedExpiryDate: '2028-11-30',
    businessJustification:
      'High-value commercial and residential valuation expansion across Mumbai-Pune-Bengaluru corridor to improve SLA turnaround.',
    requestedBy: 'Rupesh Raipur',
    requestedAt: '2026-11-18 10:15',
    kycDetails: {
      entityPan: 'AABCC8412K',
      gstin: '27AABCC8412K1Z5',
      cinOrFirmRegNo: 'U70109MH2018PTC314902',
      udyamNumber: 'UDYAM-MH-19-0084125',
      principalPan: 'AFKPD6219R',
      poiDocType: 'Entity PAN Card',
      poiFileName: 'Colliers_Entity_PAN.pdf',
      poaDocType: 'GSTIN Registration Certificate',
      poaFileName: 'Colliers_GSTIN_MH.pdf',
      bankName: 'HDFC Bank Ltd',
      bankAccountNo: '50200048912044',
      ifscCode: 'HDFC0000240',
      beneficiaryName: 'Colliers International India Valuation Services Pvt Ltd',
      checklist: [
        {
          id: 'KYC-POI',
          docType: 'Proof of Identity (POI)',
          documentNumber: 'AABCC8412K',
          fileName: 'Colliers_Entity_PAN.pdf',
          status: 'VERIFIED',
          mandatory: true,
          verifiedBy: 'Rupesh Raipur',
          verifiedAt: '2026-11-18 10:15',
        },
        {
          id: 'KYC-POA',
          docType: 'Proof of Address (POA)',
          documentNumber: '27AABCC8412K1Z5',
          fileName: 'Colliers_GSTIN_MH.pdf',
          status: 'VERIFIED',
          mandatory: true,
          verifiedBy: 'Rupesh Raipur',
          verifiedAt: '2026-11-18 10:15',
        },
      ],
      kycCompletedBy: 'Rupesh Raipur',
      kycCompletedAt: '2026-11-18 10:15',
      kycRemarks: 'Basic agency POI and POA documents captured during request generation.',
    },
    cibilDetails: {
      cibilRefNumber: 'CIBIL-COM-2026-88412',
      initiatedAt: '2026-11-20 14:20',
      initiatedBy: 'Meera Krishnan',
      commercialCmrRank: 'CMR-2',
      principalCibilScore: '798',
      rbiCautionListStatus: 'CLEAR',
      ibaCautionListStatus: 'CLEAR',
      bureauOutcome: 'FAVORABLE',
      reportFileName: 'CIBIL_Commercial_Colliers_2026.pdf',
      remarks: 'Strong CMR-2 commercial rating; zero adverse entries in RBI and IBA third-party caution lists.',
    },
    ncmApproval: {
      approvalRefNo: 'NCM-APR-2026-041',
      approverName: 'Priya Nair',
      approverDesignation: 'Chief Credit Risk Approver (NCM)',
      decision: 'APPROVED',
      approvedMaxFeeCap: 18000,
      conditions: 'Standard 48-hour SLA applies for metro residential & commercial appraisals.',
      remarks: 'Approved for 24-month empanelment. Proceed to post-NCM KYC & RCU Verification.',
      decidedAt: '2026-11-22 16:40',
    },
    verificationDetails: {
      checks: [
        {
          id: 'VER-PAN',
          configId: 'VER-PAN',
          checkCode: 'PAN',
          checkName: 'Entity PAN Verification',
          category: 'KYC_API',
          executionMode: 'API',
          providerName: 'NSDL / Protean PAN API',
          apiEndpoint: 'https://api.mybank.internal/kyc/v2/pan/verify',
          httpMethod: 'POST',
          actionLabel: 'Validate PAN',
          mandatory: true,
          inputValue: 'AABCC8412K',
          status: 'VERIFIED',
          apiRefId: 'NSDL-PAN-2026-441209',
          httpStatusCode: 200,
          responseSummary: 'VALID • Active Company PAN matched with Colliers International India Valuation Services Pvt Ltd',
          verifiedBy: 'Anand Murthy',
          verifiedAt: '2026-11-23 11:05',
        },
        {
          id: 'VER-GST',
          configId: 'VER-GST',
          checkCode: 'GST',
          checkName: 'GSTIN Registration & Filing Check',
          category: 'KYC_API',
          executionMode: 'API',
          providerName: 'GSTN Public Search API',
          apiEndpoint: 'https://api.mybank.internal/kyc/v2/gstin/validate',
          httpMethod: 'POST',
          actionLabel: 'Validate GST',
          mandatory: true,
          inputValue: '27AABCC8412K1Z5',
          status: 'VERIFIED',
          apiRefId: 'GSTN-2026-773190',
          httpStatusCode: 200,
          responseSummary: 'ACTIVE • Regular Taxpayer (Maharashtra), GSTR-3B filings up-to-date',
          verifiedBy: 'Anand Murthy',
          verifiedAt: '2026-11-23 11:07',
        },
        {
          id: 'VER-UDYAM',
          configId: 'VER-UDYAM',
          checkCode: 'UDYAM',
          checkName: 'UDYAM MSME Verification',
          category: 'KYC_API',
          executionMode: 'API',
          providerName: 'NIC Udyam Portal API',
          apiEndpoint: 'https://api.mybank.internal/kyc/v2/udyam/verify',
          httpMethod: 'POST',
          actionLabel: 'Validate UDYAM',
          mandatory: false,
          inputValue: 'UDYAM-MH-19-0084125',
          status: 'PENDING',
        },
        {
          id: 'VER-ITR',
          configId: 'VER-ITR',
          checkCode: 'ITR',
          checkName: 'ITR Filing & Tax Compliance Check',
          category: 'TAX_COMPLIANCE',
          executionMode: 'API',
          providerName: 'ITD / Perfios ITR API',
          apiEndpoint: 'https://api.mybank.internal/kyc/v2/itr/status',
          httpMethod: 'POST',
          actionLabel: 'Validate ITR',
          mandatory: true,
          inputValue: 'AABCC8412K',
          status: 'PENDING',
        },
        {
          id: 'VER-RCU',
          configId: 'VER-RCU',
          checkCode: 'RCU',
          checkName: 'RCU Screening & Verification',
          category: 'RISK_RCU',
          executionMode: 'WORKFLOW_API',
          providerName: 'MyBank RCU Screening Hub',
          apiEndpoint: 'https://api.mybank.internal/rcu/v1/initiate',
          httpMethod: 'POST',
          actionLabel: 'Initiate RCU',
          mandatory: true,
          inputValue: 'AABCC8412K',
          status: 'PENDING',
        },
        {
          id: 'VER-BANK',
          configId: 'VER-BANK',
          checkCode: 'BANK_PENNY_DROP',
          checkName: 'Bank Account Penny Drop',
          category: 'BANK_VERIFY',
          executionMode: 'API',
          providerName: 'NPCI IMPS Penny Drop',
          apiEndpoint: 'https://api.mybank.internal/payments/v1/penny-drop',
          httpMethod: 'POST',
          actionLabel: 'Verify Account',
          mandatory: false,
          inputValue: '50200048912044 / HDFC0000240',
          status: 'PENDING',
        },
      ],
      remarks: 'PAN & GST API validations passed; ITR validation and RCU initiation pending.',
    },
    legalConcurrence: {
      legalRefNo: '',
      legalCounselName: '',
      decision: 'PENDING',
      constitutionVetted: false,
      indemnityClauseVetted: false,
      rbiOutsourcingCompliant: false,
      stampDutyJurisdictionConfirmed: false,
      draftTemplateName: LEGAL_DRAFT_TEMPLATES[0],
      governingJurisdiction: 'Mumbai, Maharashtra',
      deviationNotes: '',
      remarks: '',
    },
    draftFinal: {
      draftVersion: 'v1.0-DRAFT',
      draftDocumentName: '',
      contractStartDate: '2026-12-01',
      contractExpiryDate: '2028-11-30',
      finalServiceGeoLimit: 'Within 30 KM radius from servicing branch municipal boundary',
      tariffs: [
        {
          id: 'WTRF-001',
          serviceTier: 'Residential',
          serviceType: 'New',
          charge: 7200,
          applicableFrom: '2026-12-01',
          trail: [],
        },
        {
          id: 'WTRF-002',
          serviceTier: 'Commercial',
          serviceType: 'New',
          charge: 12500,
          applicableFrom: '2026-12-01',
          trail: [],
        },
      ],
      extraCharges: [
        {
          id: 'WEXT-001',
          chargeType: 'OGL',
          charge: 25,
          applicableFrom: '2026-12-01',
          notes: 'Per KM beyond 30 KM geo limit',
          trail: [],
        },
      ],
      draftDocuments: buildDraftDocumentsFromMaster(INITIAL_DRAFT_DOC_CHECKLIST_MASTER, 'VALUER'),
      agencyDraftAccepted: false,
      bankDraftVerified: false,
    },
    executionDetails: {
      executionMode: 'E_STAMP_ESIGN',
      stampPaperNumber: '',
      stampDutyAmount: 500,
      executionDate: '',
      agencySignatoryName: 'Siddharth Deshmukh',
      agencySignedDate: '',
      bankSignatoryName: '',
      bankSignatoryDesignation: 'VP - Credit Administration',
      bankCounterSignedDate: '',
      executedDocumentName: '',
    },
    legalReview: {
      legalReviewRefNo: '',
      reviewerName: '',
      decision: 'PENDING',
      stampDutyVerified: false,
      signaturesVerified: false,
      annexuresAndTariffVerified: false,
      draftChecklistVerified: false,
      remarks: '',
    },
    stageHistory: [
      {
        id: 'STG-LOG-101',
        stage: 'REQUEST_GENERATION',
        action: 'Agreement Request & Basic KYC (POI/POA) Generated',
        actor: 'Rupesh Raipur',
        actorRole: 'BANK_ADMIN',
        timestamp: '2026-11-18 10:15',
        decision: 'CREATED',
        remarks: 'Initiated empanelment request for Colliers International with POI & POA KYC details.',
      },
      {
        id: 'STG-LOG-103',
        stage: 'CIBIL_INITIATION',
        action: 'CIBIL & Caution Screening Cleared',
        actor: 'Meera Krishnan',
        actorRole: 'CREDIT_RISK_MANAGER',
        timestamp: '2026-11-20 14:20',
        decision: 'ADVANCED',
        remarks: 'CMR-2 Commercial rank & 798 Principal score; RBI/IBA caution checks CLEAR.',
      },
      {
        id: 'STG-LOG-104',
        stage: 'NCM_APPROVAL',
        action: 'NCM Approval Granted (NCM-APR-2026-041) — Routed to Verification',
        actor: 'Priya Nair',
        actorRole: 'CREDIT_RISK_MANAGER',
        timestamp: '2026-11-22 16:40',
        decision: 'APPROVED',
        remarks: 'Sanctioned 2-year empanelment. Forwarded to Stage 4 Verification (PAN, GST, UDYAM, ITR, RCU).',
      },
    ],
    updatedAt: '2026-11-23T11:07:00.000Z',
  },
  {
    requestId: 'AGR-REQ-2026-002',
    currentStage: 'COMMITTEE_APPROVAL',
    workflowStatus: 'IN_PROGRESS',
    agencyType: 'FI',
    agencyTypeName: 'Field Investigation (FI)',
    agencyName: 'Veritas Field Intelligence & Risk Services Pvt Ltd',
    constitutionType: 'PRIVATE_LIMITED',
    registrationNo: 'PASARA/KA/2023/08914',
    agencyPrincipalName: 'Karthikeya Rao',
    mobileNo: '+91 99001 65432',
    emailId: 'onboarding@veritasfi.in',
    registeredAddress: '3rd Floor, Prestige Meridian II, MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    initiatingBranchCode: 'BLR-HSR',
    initiatingBranchName: 'Bangalore - HSR Layout Hub',
    serviceBranchCodes: ['BLR-HSR', 'BLR-WFD', 'BLR-ELC'],
    serviceBranchNames: [
      'Bangalore - HSR Layout Hub',
      'Bangalore - Whitefield Tech Zone',
      'Bangalore - Electronic City',
    ],
    serviceGeoLimit: 'Within 25 KM radius from Bengaluru servicing hubs',
    proposedStartDate: '2026-12-15',
    proposedExpiryDate: '2027-12-14',
    businessJustification:
      'Dedicated Field Investigation capacity for residence and business address verifications across South and East Bengaluru.',
    requestedBy: 'Anand Murthy',
    requestedAt: '2026-11-24 09:30',
    kycDetails: {
      entityPan: 'AADCV5129M',
      gstin: '29AADCV5129M1Z2',
      cinOrFirmRegNo: 'U74999KA2021PTC152218',
      udyamNumber: 'UDYAM-KR-03-0192844',
      principalPan: 'BGLPR8821D',
      poiDocType: 'Entity PAN Card',
      poiFileName: 'Veritas_PAN.pdf',
      poaDocType: 'GSTIN Registration Certificate',
      poaFileName: 'Veritas_GST.pdf',
      bankName: 'ICICI Bank Ltd',
      bankAccountNo: '000205039812',
      ifscCode: 'ICIC0000002',
      beneficiaryName: 'Veritas Field Intelligence & Risk Services Pvt Ltd',
      checklist: [
        {
          id: 'KYC-POI',
          docType: 'Proof of Identity (POI)',
          documentNumber: 'AADCV5129M',
          fileName: 'Veritas_PAN.pdf',
          status: 'COLLECTED',
          mandatory: true,
        },
        {
          id: 'KYC-POA',
          docType: 'Proof of Address (POA)',
          documentNumber: '29AADCV5129M1Z2',
          fileName: 'Veritas_GST.pdf',
          status: 'COLLECTED',
          mandatory: true,
        },
      ],
      kycCompletedBy: 'Anand Murthy',
      kycCompletedAt: '2026-11-24 09:30',
      kycRemarks: 'Basic POI & POA captured at Request Generation.',
    },
    cibilDetails: {
      cibilRefNumber: 'CIBIL-COM-2026-90341',
      initiatedAt: '2026-11-26 11:00',
      initiatedBy: 'Rupesh Raipur',
      commercialCmrRank: 'CMR-3',
      principalCibilScore: '774',
      rbiCautionListStatus: 'CLEAR',
      ibaCautionListStatus: 'CLEAR',
      bureauOutcome: 'FAVORABLE',
      reportFileName: 'CIBIL_Veritas_FI_2026.pdf',
      remarks: 'Clean commercial bureau record; recommended for Verification & Commercials.',
    },
    ncmRecommendation: {
      recommendedBy: 'Priya Nair (NCM)',
      recommendationStatus: 'RECOMMENDED',
      suggestedMaxFeeCap: 4500,
      remarks: 'Strong FI track record across Bengaluru hubs and clean CIBIL CMR-3; recommended for onboarding.',
      recommendedAt: '2026-11-26 11:30',
    },
    ncmApproval: {
      approvalRefNo: 'COM-APR-2026-048',
      approverName: '',
      approverDesignation: 'Empanelment Committee',
      decision: 'PENDING',
      approvedMaxFeeCap: 4500,
    },
    verificationDetails: {
      checks: [],
      rcuDetails: {
        rcuRefNumber: 'RCU-2026-8824',
        rcuAgencyName: 'MyBank Internal RCU Desk',
        initiatedAt: '2026-11-26 14:00',
        initiatedBy: 'Rupesh Raipur',
        reportStatus: 'POSITIVE',
        reportFileName: 'RCU_Positive_VeritasFI_2026.pdf',
        reportSavedAt: '2026-11-27 10:15',
        reportSavedBy: 'Rupesh Raipur',
        remarks: 'Office inspection, PASARA license and promoter credentials verified positive.',
      },
      completedBy: 'Rupesh Raipur',
      completedAt: '2026-11-27 11:30',
      remarks: 'PAN, GST, ITR & RCU verified; FI tariffs and mandatory docs ready for Committee Approval.',
    },
    committeeApproval: {
      committeeRefNo: 'COM-APR-2026-048',
      committeeName: 'Empanelment & Vendor Approval Committee',
      meetingDate: '2026-11-29',
      chairpersonName: '',
      committeeMembers: 'NCM, Head - Collateral Ops, Chief Credit Risk Approver',
      decision: 'PENDING',
      approvedMaxFeeCap: 4500,
      conditions: '',
      remarks: '',
    },
    legalConcurrence: {
      legalRefNo: '',
      legalCounselName: '',
      decision: 'PENDING',
      constitutionVetted: false,
      indemnityClauseVetted: false,
      rbiOutsourcingCompliant: false,
      stampDutyJurisdictionConfirmed: false,
      draftTemplateName: LEGAL_DRAFT_TEMPLATES[1],
      governingJurisdiction: 'Bengaluru, Karnataka',
    },
    draftFinal: {
      draftVersion: 'v1.0-DRAFT',
      draftDocumentName: '',
      contractStartDate: '2026-12-15',
      contractExpiryDate: '2027-12-14',
      finalServiceGeoLimit: 'Within 25 KM radius from Bengaluru servicing hubs',
      tariffs: [],
      extraCharges: [],
      draftDocuments: buildDraftDocumentsFromMaster(INITIAL_DRAFT_DOC_CHECKLIST_MASTER, 'FI'),
      agencyDraftAccepted: false,
      bankDraftVerified: false,
    },
    executionDetails: {
      executionMode: 'E_STAMP_ESIGN',
      stampPaperNumber: '',
      stampDutyAmount: 500,
      executionDate: '',
      agencySignatoryName: 'Karthikeya Rao',
      agencySignedDate: '',
      bankSignatoryName: '',
      bankSignatoryDesignation: 'VP - Credit Administration',
      bankCounterSignedDate: '',
      executedDocumentName: '',
    },
    legalReview: {
      legalReviewRefNo: '',
      reviewerName: '',
      decision: 'PENDING',
      stampDutyVerified: false,
      signaturesVerified: false,
      annexuresAndTariffVerified: false,
      draftChecklistVerified: false,
      remarks: '',
    },
    stageHistory: [
      {
        id: 'STG-LOG-201',
        stage: 'REQUEST_GENERATION',
        action: 'Agreement Request & Basic KYC Generated',
        actor: 'Anand Murthy',
        actorRole: 'BRANCH_OPS',
        timestamp: '2026-11-24 09:30',
        decision: 'CREATED',
        remarks: 'New FI agency onboarding request with basic POI/POA KYC submitted directly to CIBIL.',
      },
      {
        id: 'STG-LOG-203',
        stage: 'CIBIL_INITIATION',
        action: 'CIBIL Check Cleared (CMR-3 / Score 774)',
        actor: 'Rupesh Raipur',
        actorRole: 'BANK_ADMIN',
        timestamp: '2026-11-26 11:00',
        decision: 'ADVANCED',
        remarks: 'Bureau screening passed; routed to NCM for role-gated commercial approval.',
      },
    ],
    updatedAt: '2026-11-26T11:00:00.000Z',
  },
  {
    requestId: 'AGR-REQ-2026-003',
    currentStage: 'LEGAL_REVIEW',
    workflowStatus: 'IN_PROGRESS',
    agencyType: 'VALUER',
    agencyTypeName: 'Valuer',
    agencyName: 'Savills Property Services India LLP',
    constitutionType: 'LLP',
    registrationNo: 'IBBI/RV-E/02/2022/589',
    agencyPrincipalName: 'Nandini Malhotra',
    mobileNo: '+91 98112 44098',
    emailId: 'legal.valuations@savills-india.in',
    registeredAddress: 'Tower B, DLF Cyber Park, Sector 20',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110001',
    initiatingBranchCode: 'DEL-CP',
    initiatingBranchName: 'New Delhi - Connaught Place Branch',
    serviceBranchCodes: ['DEL-CP', 'MUM-BKC'],
    serviceBranchNames: [
      'New Delhi - Connaught Place Branch',
      'Mumbai - BKC Corporate Branch',
    ],
    serviceGeoLimit: 'Within 30 KM radius from NCR and Mumbai servicing offices',
    proposedStartDate: '2026-12-01',
    proposedExpiryDate: '2028-11-30',
    businessJustification:
      'Tier-1 valuation agency empanelment for NCR & Mumbai prime residential and Grade-A commercial collaterals.',
    requestedBy: 'Rupesh Raipur',
    requestedAt: '2026-11-10 11:00',
    kycDetails: {
      entityPan: 'ACEFS9041L',
      gstin: '07ACEFS9041L1Z8',
      cinOrFirmRegNo: 'AAO-9421',
      udyamNumber: 'UDYAM-DL-02-0041908',
      principalPan: 'AHGPM3302Q',
      poiDocType: 'Entity PAN Card',
      poiFileName: 'Savills_LLP_PAN.pdf',
      poaDocType: 'GSTIN Registration Certificate',
      poaFileName: 'Savills_GST_DL.pdf',
      bankName: 'Axis Bank Ltd',
      bankAccountNo: '921020048192011',
      ifscCode: 'UTIB0000007',
      beneficiaryName: 'Savills Property Services India LLP',
      checklist: [
        {
          id: 'KYC-POI',
          docType: 'Proof of Identity (POI)',
          documentNumber: 'ACEFS9041L',
          fileName: 'Savills_LLP_PAN.pdf',
          status: 'VERIFIED',
          mandatory: true,
          verifiedBy: 'Rupesh Raipur',
          verifiedAt: '2026-11-10 11:00',
        },
        {
          id: 'KYC-POA',
          docType: 'Proof of Address (POA)',
          documentNumber: '07ACEFS9041L1Z8',
          fileName: 'Savills_GST_DL.pdf',
          status: 'VERIFIED',
          mandatory: true,
          verifiedBy: 'Rupesh Raipur',
          verifiedAt: '2026-11-10 11:00',
        },
      ],
      kycCompletedBy: 'Rupesh Raipur',
      kycCompletedAt: '2026-11-10 11:00',
      kycRemarks: 'Basic LLP POI & POA captured at Request Generation.',
    },
    cibilDetails: {
      cibilRefNumber: 'CIBIL-COM-2026-79104',
      initiatedAt: '2026-11-12 13:10',
      initiatedBy: 'Meera Krishnan',
      commercialCmrRank: 'CMR-1',
      principalCibilScore: '812',
      rbiCautionListStatus: 'CLEAR',
      ibaCautionListStatus: 'CLEAR',
      bureauOutcome: 'FAVORABLE',
      reportFileName: 'CIBIL_Savills_LLP_2026.pdf',
      remarks: 'Top-tier CMR-1 rating with clean regulatory record.',
    },
    ncmApproval: {
      approvalRefNo: 'NCM-APR-2026-038',
      approverName: 'Priya Nair',
      approverDesignation: 'Chief Credit Risk Approver (NCM)',
      decision: 'APPROVED',
      approvedMaxFeeCap: 16500,
      conditions: 'Annual performance review at 12 months.',
      remarks: 'Approved for verification and legal vetting.',
      decidedAt: '2026-11-14 17:00',
    },
    verificationDetails: {
      checks: INITIAL_VERIFICATION_CHECK_CONFIGS.map((cfg) => ({
        id: cfg.id,
        configId: cfg.id,
        checkCode: cfg.checkCode,
        checkName: cfg.checkName,
        category: cfg.category,
        executionMode: cfg.executionMode,
        providerName: cfg.providerName,
        apiEndpoint: cfg.apiEndpoint,
        httpMethod: cfg.httpMethod,
        actionLabel: cfg.actionLabel,
        mandatory: cfg.mandatory,
        inputValue:
          cfg.payloadSourceField === 'gstin'
            ? '07ACEFS9041L1Z8'
            : cfg.payloadSourceField === 'udyamNumber'
            ? 'UDYAM-DL-02-0041908'
            : cfg.payloadSourceField === 'bankAccountNo'
            ? '921020048192011 / UTIB0000007'
            : 'ACEFS9041L',
        status: 'VERIFIED' as const,
        apiRefId: `${cfg.checkCode}-2026-8812`,
        httpStatusCode: 200,
        responseSummary: `VERIFIED via ${cfg.providerName} — Match confirmed`,
        verifiedBy: 'Anand Murthy',
        verifiedAt: '2026-11-15 16:20',
      })),
      completedBy: 'Anand Murthy',
      completedAt: '2026-11-15 16:30',
      remarks: 'PAN, GST, UDYAM, ITR, and RCU screening verified clean.',
    },
    legalConcurrence: {
      legalRefNo: 'LGL-CON-2026-029',
      legalCounselName: 'Deepak Saxena',
      decision: 'CONCURRED',
      constitutionVetted: true,
      indemnityClauseVetted: true,
      rbiOutsourcingCompliant: true,
      stampDutyJurisdictionConfirmed: true,
      draftTemplateName: LEGAL_DRAFT_TEMPLATES[0],
      governingJurisdiction: 'New Delhi & Mumbai',
      generatedDraftRefNo: 'DFT-2026-029',
      generatedDraftCopyName: 'MyBank_Savills_MSA_Draft_DFT-2026-029.pdf',
      generatedDraftAt: '2026-11-17 15:30',
      generatedDraftBy: 'Deepak Saxena',
      generatedDraftSummary:
        'Execution-ready Valuer Empanelment MSA v4.2 generated for Savills Property Services India LLP (Delhi NCR & Maharashtra jurisdiction).',
      deviationNotes: 'None — standard MyBank Valuer MSA v4.2 accepted without deviation.',
      remarks: 'Legal concurrence granted and execution draft copy generated.',
      concurredAt: '2026-11-17 15:45',
    },
    draftFinal: {
      draftVersion: 'v1.0-FINAL',
      draftDocumentName: 'MyBank_Savills_MSA_Draft_DFT-2026-029.pdf',
      contractStartDate: '2026-12-01',
      contractExpiryDate: '2028-11-30',
      finalServiceGeoLimit: 'Within 30 KM radius from NCR and Mumbai servicing offices',
      tariffs: [
        {
          id: 'STRF-001',
          serviceTier: 'Residential',
          serviceType: 'New',
          charge: 7000,
          applicableFrom: '2026-12-01',
          trail: [],
        },
        {
          id: 'STRF-002',
          serviceTier: 'Residential',
          serviceType: 'Subsequent',
          charge: 3800,
          applicableFrom: '2026-12-01',
          trail: [],
        },
        {
          id: 'STRF-003',
          serviceTier: 'Commercial',
          serviceType: 'New',
          charge: 11800,
          applicableFrom: '2026-12-01',
          trail: [],
        },
      ],
      extraCharges: [
        {
          id: 'SEXT-001',
          chargeType: 'OGL',
          charge: 25,
          applicableFrom: '2026-12-01',
          notes: 'Per KM beyond 30 KM branch geo limit',
          trail: [],
        },
      ],
      draftDocuments: INITIAL_DRAFT_DOC_CHECKLIST_MASTER.map((item) => ({
        id: item.id,
        masterItemId: item.id,
        docName: item.docName,
        category: item.category,
        mandatory: item.mandatory,
        documentNumber: `SAV-${item.id.slice(-3)}`,
        fileName: `Savills_${item.id}.pdf`,
        status: 'VERIFIED' as const,
        collectedBy: 'Rupesh Raipur',
        collectedAt: '2026-11-21 12:00',
      })),
      agencyDraftAccepted: true,
      bankDraftVerified: true,
      finalizedBy: 'Rupesh Raipur',
      finalizedAt: '2026-11-21 12:15',
      remarks: 'Final tariff schedule, branches, draft checklist & Legal-generated MSA confirmed.',
    },
    executionDetails: {
      executionMode: 'E_STAMP_ESIGN',
      sourceDraftRefNo: 'DFT-2026-029',
      sourceDraftDocumentName: 'MyBank_Savills_MSA_Draft_DFT-2026-029.pdf',
      stampPaperNumber: 'IN-DL48291044812098W',
      stampDutyAmount: 500,
      executionDate: '2026-11-27',
      agencySignatoryName: 'Nandini Malhotra',
      agencySignedDate: '2026-11-27',
      bankSignatoryName: 'Rupesh Raipur',
      bankSignatoryDesignation: 'VP - Collateral Operations',
      bankCounterSignedDate: '2026-11-28',
      executedDocumentName: 'Savills_Executed_MSA_Signed_2026.pdf',
      executedBy: 'Rupesh Raipur',
      executedAt: '2026-11-28 09:10',
      remarks: 'Executed against Legal Draft DFT-2026-029; routed to Legal Team for post-execution Legal Review.',
    },
    legalReview: {
      legalReviewRefNo: 'LGL-REV-2026-014',
      reviewerName: '',
      decision: 'PENDING',
      stampDutyVerified: false,
      signaturesVerified: false,
      annexuresAndTariffVerified: false,
      draftChecklistVerified: false,
      remarks: '',
    },
    stageHistory: [
      {
        id: 'STG-LOG-301',
        stage: 'REQUEST_GENERATION',
        action: 'Agreement Request & Basic KYC Generated',
        actor: 'Rupesh Raipur',
        actorRole: 'BANK_ADMIN',
        timestamp: '2026-11-10 11:00',
        decision: 'CREATED',
        remarks: 'Initiated Savills India LLP empanelment request with POI & POA.',
      },
      {
        id: 'STG-LOG-303',
        stage: 'CIBIL_INITIATION',
        action: 'CIBIL & Caution Screening Cleared',
        actor: 'Meera Krishnan',
        actorRole: 'CREDIT_RISK_MANAGER',
        timestamp: '2026-11-12 13:10',
        decision: 'ADVANCED',
        remarks: 'CMR-1 Commercial Rank & 812 Principal Score.',
      },
      {
        id: 'STG-LOG-304',
        stage: 'NCM_APPROVAL',
        action: 'NCM Approval Granted (NCM-APR-2026-038)',
        actor: 'Priya Nair',
        actorRole: 'CREDIT_RISK_MANAGER',
        timestamp: '2026-11-14 17:00',
        decision: 'APPROVED',
        remarks: 'Approved by NCM with max fee cap ₹16,500.',
      },
      {
        id: 'STG-LOG-304B',
        stage: 'VERIFICATION',
        action: 'KYC API & RCU Verification Completed (6/6 Checks Verified)',
        actor: 'Anand Murthy',
        actorRole: 'BRANCH_OPS',
        timestamp: '2026-11-15 16:30',
        decision: 'ADVANCED',
        remarks: 'PAN, GST, UDYAM, ITR, Bank Penny Drop & RCU verified via configured APIs.',
      },
      {
        id: 'STG-LOG-305',
        stage: 'LEGAL_CONCURRENCE',
        action: 'Legal Concurrence Granted (LGL-CON-2026-029) & Execution Draft DFT-2026-029 Generated',
        actor: 'Deepak Saxena',
        actorRole: 'LEGAL_TECHNICAL_OFFICER',
        timestamp: '2026-11-17 15:45',
        decision: 'APPROVED',
        remarks: 'Standard MSA v4.2 concurred and Draft Copy DFT-2026-029 generated for execution.',
      },
      {
        id: 'STG-LOG-306',
        stage: 'DRAFT_FINAL',
        action: 'Final Draft, Service Branches & Document Checklist Locked',
        actor: 'Rupesh Raipur',
        actorRole: 'BANK_ADMIN',
        timestamp: '2026-11-21 12:15',
        decision: 'ADVANCED',
        remarks: 'Tariff schedule, branches, extra charges & mandatory draft checklist verified; forwarded for Execution.',
      },
      {
        id: 'STG-LOG-307',
        stage: 'EXECUTION',
        action: 'Executed Agreement Uploaded & Sent to Legal Review',
        actor: 'Rupesh Raipur',
        actorRole: 'BANK_ADMIN',
        timestamp: '2026-11-28 09:10',
        decision: 'ADVANCED',
        remarks: 'E-stamp IN-DL48291044812098W counter-signed against DFT-2026-029; pending post-execution Legal Review.',
      },
    ],
    updatedAt: '2026-11-28T09:10:00.000Z',
  },
];

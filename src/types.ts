export type WorkflowStage =
  | 'VENDOR_ASSIGNMENT_PENDING'
  | 'ASSIGNED_TO_VENDOR'
  | 'REPORT_SUBMITTED'
  | 'ACCEPTED'
  | 'COLLATERAL_INITIATION'
  | 'VENDOR_ASSIGNED'
  | 'VENDOR_ACKNOWLEDGED'
  | 'VALUATION_IN_PROGRESS'
  | 'BANK_REVIEW'
  | 'FINAL_ACCEPTANCE'
  | 'BILLING_GENERATED'
  | 'COMPLETED'
  | 'REVOKED';

export type ApplicationStatus =
  | 'VENDOR_ASSIGNMENT_PENDING'
  | 'ASSIGNED_TO_VENDOR'
  | 'REPORT_SUBMITTED'
  | 'ACCEPTED';

export type SLAStatus = 'WITHIN_SLA' | 'APPROACHING_SLA' | 'SLA_BREACHED';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type UserType = 'BANK_USER' | 'VENDOR_USER';

export type UserRole =
  | 'BANK_ADMIN'             // Full Bank Admin with User Access Management & Empanelment
  | 'BRANCH_OPS'             // Branch Loan Sourcing Officer - initiates requests to mapped vendors
  | 'CREDIT_RISK_MANAGER'    // Bank Credit Approver / Valuation Reviewer
  | 'LEGAL_TECHNICAL_OFFICER'// Legal & Technical Verification Desk
  | 'AUDIT_COMPLIANCE'       // Bank Internal Audit & Quality Assurance
  | 'VIEW_ONLY'              // Sales User / Read-Only Tracker
  | 'VENDOR_PARENT_ADMIN'    // Master Vendor Agency Admin (sees all branch tasks for parent ID)
  | 'VENDOR_FIELD_VALUER';   // Field Valuer assigned to specific branch child access ID

export interface FeaturePermissions {
  dashboard: boolean;
  valuationProcess: boolean;
  createRequest: boolean;
  approveValuation: boolean;
  documentCentre: boolean;
  queryWorkspace: boolean;
  exceptionWorkspace: boolean;
  auditTrail: boolean;
  vendorUamManagement: boolean;
  employeeUamManagement: boolean;
  mastersConfiguration: boolean;
  agencyAgreementManagement?: boolean;
  fiProcess?: boolean;
  createFiRequest?: boolean;
  approveFiReport?: boolean;
}

export interface BankEmployee {
  employeeId: string;           // e.g. EMP-BNK-1001
  name: string;
  email: string;
  mobile: string;
  role: UserRole;
  designation: string;
  department: 'Branch Banking' | 'Credit Risk & Underwriting' | 'Operations & Administration' | 'Audit & Compliance' | 'Retail Sales & Sourcing';
  branchScope: 'ALL' | 'SINGLE' | 'MULTI';
  assignedBranchCodes: string[];
  permissions: FeaturePermissions;
  status: 'ACTIVE' | 'SUSPENDED' | 'REVOKED' | 'INACTIVE';
  mfaEnabled: boolean;
  mfaMethod: 'SMS_OTP' | 'AUTH_APP' | 'RSA_TOKEN';
  lastLoginAt: string;
  effectiveFrom: string;
  createdDate: string;
}

export interface UserProfile {
  id: string;
  employeeId?: string;
  name: string;
  email: string;
  role: UserRole;
  userType: UserType;
  designation: string;
  department?: string;
  branchCode?: string;
  branchName?: string;
  assignedBranchCodes?: string[];
  parentVendorId?: string;
  vendorChildId?: string;
  agencyName?: string;
  avatar?: string;
  avatarInitials?: string;
  phone?: string;
  permissions?: FeaturePermissions;
  mfaVerified?: boolean;
  agreementId?: string;
  agreementStatus?: string;
}

export interface StateMaster {
  id: string;              // e.g. ST-KA
  stateCode: string;       // e.g. 'KA'
  stateName: string;       // e.g. 'Karnataka'
  country: string;         // 'India'
  defaultRegionCode?: string;
  status: 'ACTIVE' | 'INACTIVE';
  totalCitiesCount?: number;
  totalBranchesCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface RegionMaster {
  id: string;              // e.g. REG-SZ-01
  regionCode: string;      // e.g. 'REG-SZ'
  regionName: string;      // e.g. 'South Zone'
  headOfficeCity?: string; // e.g. 'Bengaluru'
  zoneHead?: string;
  mappedStateCodes: string[]; // e.g. ['KA', 'TN', 'TS', 'KL']
  description?: string;
  status: 'ACTIVE' | 'INACTIVE';
  totalBranchesCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CityMaster {
  id: string;              // e.g. CT-BLR
  cityCode: string;        // e.g. 'BLR'
  cityName: string;        // e.g. 'Bengaluru'
  stateCode: string;       // e.g. 'KA'
  stateName: string;       // e.g. 'Karnataka'
  regionCode: string;      // e.g. 'REG-SZ'
  regionName: string;      // e.g. 'South Zone'
  tier: 'Tier 1' | 'Tier 2' | 'Tier 3';
  stdCode?: string;        // e.g. '080'
  status: 'ACTIVE' | 'INACTIVE';
  totalBranchesCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BankBranch {
  branchCode: string;
  branchName: string;
  city: string;
  state: string;
  region: string;
  cityCode?: string;
  stateCode?: string;
  regionCode?: string;
  branchManager?: string;
  contactNumber?: string;
  email?: string;
  activeVendorsCount: number;
  status?: 'ACTIVE' | 'INACTIVE';
  addressLine?: string;
  pincode?: string;
}

export interface VendorChildAccount {
  childId: string;           // e.g. CH-CBRE-HSR-01
  parentVendorId: string;    // e.g. PVEN-CBRE-01
  valuerName: string;
  designation: string;
  email: string;
  phone: string;
  mappedBranchCode: string;  // Primary branch mapped to this child ID
  mappedBranchName: string;
  mappedBranchCodes?: string[]; // Multiple branch assignments within agreement jurisdiction
  mappedBranchNames?: string[]; // Multiple branch names within agreement jurisdiction
  ibbiRegNo: string;
  qualification: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  assignedDate: string;
  activeAssignments: number;
  completedValuations: number;
  agreementId?: string;
  agreementStatus?: string;
}

export type ProjectCategoryClassification = 'APF' | 'NON_APF';

export interface VendorServiceChargeRate {
  id: string;
  projectCategory?: ProjectCategoryClassification; // 'APF' (Approved Project Financial) or 'NON_APF' (Non-APF / Standalone)
  propertyType: PropertyType | string;
  propertyClassification?: string; // e.g. "APF - Builder Approved High-Rise Flat", "NON-APF - Independent Villa"
  agreedBaseFee: number;
  outstationTravelAllowance?: number;
  outstationAllowancePerKm?: number;
  fastTrackSurcharge?: number;
  urgentFastTrackFee?: number;
  effectiveFrom?: string;
  notes?: string;
  description?: string;
}

export interface BillingInvoiceExtraCharge {
  id: string;
  heading: string;
  amount: number;
  description?: string;
}

export interface BillingInvoiceItem {
  id: string;
  appId: string;
  collateralId: string;
  customerName: string;
  propertyType: PropertyType | string;
  branchName: string;
  branchCode: string;
  serviceBranchCode?: string;
  serviceBranchName?: string;
  originBranchCode?: string;
  originBranchName?: string;
  isCrossBranchBilling?: boolean;
  completionDate?: string;
  fairMarketValue?: number;
  baseFee: number;
  rateCardApplied: string;
  extraCharges?: BillingInvoiceExtraCharge[];
  discount?: number;
  itemSubTotal: number;
  initiationPurpose?: string;
  requestType?: string;
  trancheNumber?: string;
  requestId?: string;
  initiationCode?: string;
  requestSetRefNumber?: string;
}

export interface BillingBatchItem {
  id?: string;
  appId: string;
  collateralId: string;
  customerName: string;
  propertyType: PropertyType | string;
  branchName: string;
  branchCode: string;
  branchCity?: string;
  collateralNumber?: string;
  serviceBranchCode?: string;
  serviceBranchName?: string;
  serviceBranchCity?: string;
  originBranchCode?: string;
  originBranchName?: string;
  isCrossBranchBilling?: boolean;
  completionDate?: string;
  fairMarketValue?: number;
  valuationAmount?: number;
  baseFee?: number;
  agreedBaseFee: number;
  rateCardApplied?: string;
  rateCardHeading?: string;
  serviceCategory?: string; // e.g. 'APF', 'NON_APF', 'COMMERCIAL', etc.
  serviceTierCode?: string; // e.g. 'TIER_1_APF', 'TIER_2_NON_APF', etc.
  serviceTierName?: string; // e.g. 'Tier 1: APF Builder Pre-Approved'
  propertyAddress?: string;
  subTotal?: number;
  gstAmount?: number;
  reportSubmissionDate?: string;
  extraCharges?: BillingInvoiceExtraCharge[];
  extraChargesAmount?: number;
  extraChargesRemarks?: string;
  actualDistanceKm?: number;
  actualPropertyDistanceKm?: number;
  serviceGeoLimitKm?: number;
  isOutstation?: boolean;
  outstationFee?: number;
  discount?: number;
  discountRemarks?: string;
  itemSubTotal?: number;
  itemTotal?: number;
  totalAmount?: number;
  initiationPurpose?: string;
  requestType?: string;
  trancheNumber?: string;
  requestId?: string;
  assignmentId?: string;
  initiationCode?: string;
  initiationCodeName?: string;
  requestSetRefNumber?: string;
}

export interface BillingInvoice {
  invoiceId: string;
  invoiceNumber: string;
  invoiceType?: 'BATCH_MONTHLY' | 'SINGLE' | 'SINGLE_APP';
  billingCycle?: string; // e.g., "August 2026", "July 2026", "01 Aug 2026 - 31 Aug 2026"
  billingCycleMonth?: string;
  billingPeriod?: string;
  billingPeriodRange?: string;
  includedAppIds?: string[];
  includedAppCount?: number;
  batchItems?: BillingBatchItem[];
  dateRangeFrom?: string;
  dateRangeTo?: string;
  items?: BillingInvoiceItem[]; // Multiple applications bunch
  appId?: string;
  collateralId?: string;
  parentVendorId: string;
  vendorName: string;
  agencyName: string;
  valuerName?: string;
  propertyType?: PropertyType | string;
  customerName?: string;
  branchName?: string;
  branchCode?: string;
  branchCity?: string;
  assignedBranchCity?: string;
  // Service Category & Tier applied at billing
  serviceCategory?: string;
  serviceTierCode?: string;
  serviceTierName?: string;
  // Service Branch Billing management
  serviceBranchCode?: string;
  serviceBranchName?: string;
  originBranchCode?: string;
  originBranchName?: string;
  isCrossBranchBilling?: boolean;
  billingBranchLevel?: 'SERVICE_BRANCH' | 'APPLICATION_BRANCH';
  billingBranchCode?: string;
  billingBranchName?: string;
  cgstPercent?: number;
  sgstPercent?: number;
  vendorRemarks?: string;
  baseFee: number;
  rateCardApplied?: string;
  extraCharges: BillingInvoiceExtraCharge[];
  discount?: number;
  subTotal: number;
  gstRatePercent: number;
  gstAmount: number;
  totalAmount: number;
  status: 'DRAFT_GENERATED' | 'SUBMITTED_BY_VENDOR' | 'BANK_VALIDATED' | 'PAYMENT_PROCESSED' | 'SETTLED' | 'DISPUTED' | string;
  generatedDate: string;
  submittedDate?: string;
  validatedBy?: string;
  validatedAt?: string;
  bankValidationRemarks?: string;
  paymentReference?: string;
  dueDate?: string;
  accountDetails?: {
    bankName: string;
    accountNumber: string;
    ifscCode: string;
    panNumber: string;
    gstin: string;
  };
  // Initiation & Reconciliation metadata
  initiationPurpose?: string; // 'Initial Valuation', 'Subsequent Tranche Disbursement', 'Credit Review / Annual Review', etc.
  requestType?: 'INITIAL' | 'FRESH' | 'SUBSEQUENT' | 'REWORK' | 'NPA' | string;
  trancheNumber?: string;
  requestId?: string;
  initiationCode?: string;
  requestSetRefNumber?: string;
  queries?: {
    id: string;
    senderName: string;
    senderRole: string;
    timestamp: string;
    category: string;
    message: string;
    resolved?: boolean;
    reply?: {
      senderName: string;
      timestamp: string;
      message: string;
    };
  }[];
}

export interface ParentVendor {
  parentVendorId: string;       // e.g. PVEN-CBRE-01
  agencyName: string;
  corporateCin: string;
  ibbiFirmRegistration: string;
  empanelmentDate: string;
  contractExpiryDate: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'PROBATION';
  primaryEmail: string;
  primaryPhone: string;
  contactPerson: string;
  mappedBranchCodes: string[];  // Multiple branches mapped as part of empanelment
  childAccounts: VendorChildAccount[];
  agencyType?: 'VALUER' | 'LEGAL' | 'TECHNICAL' | 'RCU' | 'FI' | string; // e.g. Valuer, Legal, FI
  agencyTypeName?: string; // Display label e.g. 'Valuer', 'Legal', 'Field Investigation (FI)'
  barCouncilRegNo?: string; // Applicable for Legal agencies
  serviceChargeRates?: VendorServiceChargeRate[]; // Agreed rate card per property type
  assignedServiceTiers?: string[]; // Single or multiple service tier category codes assigned to agency (e.g. ['TIER_1_STANDARD', 'TIER_2_RESALE'])
  assignedServiceTierRates?: AgencyServiceTierRate[]; // Agency-level customized rate matrix for each assigned service tier
  slaHours: number;
  baseFee: number;
  performanceRating: number;
  totalValuationsCompleted: number;
  activeRequestsCount: number;
  address: string;
  city: string;
  agreementId?: string;
  agreementStatus?: string;
  userId?: string;
  role?: UserRole | string;
  serviceGeoLimitKm?: number;
  outstationRatePerKm?: number;
  outstationBaseAllowance?: number;
}

export type PropertyType =
  | 'Residential Apartment'
  | 'Independent Villa'
  | 'Commercial Office'
  | 'Commercial Retail/Shop'
  | 'Commercial Office / Retail'
  | 'Industrial Plot / Warehouse'
  | 'Residential Plot / Land'
  | 'Agricultural Land';

export type LoanProduct =
  | 'Home Loan - Retail'
  | 'Loan Against Property (LAP)'
  | 'Loan Against Property - Commercial'
  | 'Commercial Real Estate Loan'
  | 'Corporate Term Loan'
  | 'Builder Construction Finance'
  | 'SME Secured Term Loan';

export interface CustomerDetail {
  id: string;
  name: string;
  customerType: 'Individual' | 'Corporate' | 'Proprietorship' | 'Partnership';
  mobile: string;
  email: string;
  panNumber?: string;
  aadhaarMasked?: string;
  address: string;
  city: string;
  coBorrowers?: string[];
  employmentType: 'Salaried' | 'Self-Employed' | 'Business Owner';
  annualIncome?: number;
  cibilScore?: number;
}

export interface LoanDetail {
  loanAppNo: string;
  caseReferenceNumber?: string;
  loanProduct: LoanProduct;
  requestedAmount: number;
  sanctionedAmount: number;
  tenureMonths: number;
  interestRate: number;
  proposedEmi: number;
  sourcingOfficer: string;
  sourcingOfficerContact: string;
  branchName: string;
  branchCode: string;
  branchCity: string;
  branchManager: string;
}

export interface CollateralFinancials {
  fairMarketValue: number;
  realizableValue: number;
  distressValue: number;
  governmentGuidanceValue: number;
  ratePerSqFt: number;
  demolitionValue?: number;
  marketability: 'High' | 'Good' | 'Fair' | 'Poor';
}

export interface CollateralDetail {
  collateralId: string;
  collateralNumber?: string;
  propertyType: PropertyType;
  serviceTierCode?: string; // Linked with ServiceTierMaster.tierCode
  serviceTierName?: string; // Linked with ServiceTierMaster.tierName
  propertyAddress: string;
  flatHouseNo?: string;
  addressLine1?: string;
  addressLine2?: string;
  landmark: string;
  city: string;
  state: string;
  pinCode: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  plotAreaSqFt: number;
  builtUpAreaSqFt: number;
  carpetAreaSqFt: number;
  undividedShareSqFt?: number;
  constructionQuality: 'Class A (Premium)' | 'Class B (Standard)' | 'Class C (Average)';
  ageOfBuildingYears: number;
  numberOfFloors: number;
  propertyUsage: 'Self-Occupied' | 'Rented' | 'Vacant' | 'Under Construction';
  boundaries?: {
    north?: string;
    south?: string;
    east?: string;
    west?: string;
  };
  financials: CollateralFinancials;
  photos: {
    id: string;
    title: string;
    url: string;
    caption: string;
    uploadedAt: string;
  }[];
  isValuationAccepted?: boolean;
  isReportAccepted?: boolean;
  lastApprovedSetRef?: string;
}

export interface ValuationReportAssessment {
  fairMarketValue: number;
  realizableValue: number;
  distressValue: number;
  governmentGuidanceValue: number;
  ratePerSqFt: number;
  assessedCarpetAreaSqFt: number;
  landValue: number;
  constructionValue: number;
  depreciationAmount: number;
  residualAgeYears: number;
  marketability: 'High' | 'Good' | 'Fair' | 'Poor';
  boundariesMatchDeed: boolean;
  boundaries?: {
    north?: string;
    south?: string;
    east?: string;
    west?: string;
  };
  coordinates?: {
    lat: number;
    lng: number;
  };
  violationsNoted: boolean;
  violationDetails?: string;
  valuerRecommendation: string;
  reportDocumentId?: string;
  pdfReportUrl?: string;
  pdfReportFileName?: string;
  submittedAt: string;
  revisionNotes?: string;
  isRevision?: boolean;
  remarks?: string;
  builtUpAreaSqFt?: number;
  carpetAreaSqFt?: number;
  ageOfBuildingYears?: number;
  residualLifeYears?: number;
  boundariesCheck?: string;
  physicalInspectionRemarks?: string;
  deviationRemarks?: string;
  actualPropertyDistanceKm?: number;
  actualDistanceKm?: number;
  serviceGeoLimitKm?: number;
  isOutstation?: boolean;
  excessDistanceKm?: number;
  outstationChargesCalculated?: number;
  landRatePerSqYd?: number;
  constructionCostPerSqFt?: number;
  depreciatedBuildingValue?: number;
  totalPlotAreaSqFt?: number;
  propertyAgeYears?: number;
  propertyCondition?: string;
  occupancyStatus?: string;
  stageOfConstruction?: string;
  landAreaSqFt?: number;
  constructionStage?: string;
  siteVisitDate?: string;
  assignedValuerName?: string;
  assignedValuerMobile?: string;
  riskOfDemolition?: string;
  setbackViolation?: string;
  demolitionValue?: number;
  demolitionRemarks?: string;
  photos?: Array<string | { url: string; caption?: string; tag?: string }>;
}

export interface RequestJourneyMilestone {
  stage:
    | 'INITIATED'
    | 'ACKNOWLEDGED'
    | 'INSPECTION_SCHEDULED'
    | 'INSPECTION_COMPLETED'
    | 'REPORT_SUBMITTED'
    | 'QUERY_RAISED'
    | 'QUERY_REVERTED'
    | 'QUERY_RESOLVED'
    | 'BANK_APPROVED'
    | 'INVOICE_GENERATED'
    | 'CANCELLED';
  title: string;
  description: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING' | 'REVERTED' | 'CANCELLED';
  metadata?: Record<string, any>;
}

export interface VendorAssignment {
  assignmentId: string;         // e.g. ASG-100039-01
  requestId?: string;           // Unique Request ID for this specific agency task, e.g. VAL-100039-C01-01
  collateralId?: string;        // Optional Security / Collateral mapping (e.g. COL-001)
  parentVendorId: string;       // PVEN-CBRE-01
  vendorId?: string;            // Convenience identifier
  vendorChildId?: string;       // CH-CBRE-HSR-01
  vendorName: string;
  agencyName: string;
  valuerName: string;
  valuerContact: string;
  valuerEmail?: string;
  assignedValuerName?: string;
  assignedValuerMobile?: string;
  assignedDate: string;
  slaTargetHours: number;
  slaDeadline?: string;
  acknowledgedDate?: string;
  inspectionDate?: string;
  siteVisitDate?: string;
  inspectionTimeSlot?: string;
  reportSubmittedDate?: string;
  vendorStatus:
    | 'Assigned'
    | 'Acknowledged'
    | 'Site Inspection Scheduled'
    | 'In Progress'
    | 'Report Submitted'
    | 'Reopened'
    | 'Report Resubmitted'
    | 'Final Acceptance'
    | 'Accepted'
    | 'Valuation Accepted'
    | 'Revision Requested'
    | 'Cancelled'
    | 'Query Raised'
    | 'Query Reverted'
    | 'Query Resolved';
  isAccepted?: boolean;
  isValuationAccepted?: boolean;
  acceptedAt?: string;
  acceptedBy?: string;
  isReopened?: boolean;
  reopenedAt?: string;
  reopenedBy?: string;
  revisionStatus?: 'Reopened' | 'Revision Requested' | string;
  revisionCount?: number;
  reopenDetails?: {
    reopenedAt: string;
    reopenedBy: string;
    reasonCategory: string;
    remarks: string;
  };
  revisionReasonCategory?: string;
  revisionRemarks?: string;
  revisionRequestedAt?: string;
  revisionRequested?: boolean;
  reopenResolved?: boolean;
  reopenResolvedAt?: string;
  cycleNumber?: number; // Active processing cycle number (1, 2, 3...)
  currentReportVersion?: string; // Latest report version label ('V1', 'V2', 'V3'...)
  isPermanentlyClosed?: boolean; // Final Acceptance permanently locked
  vendorFee?: number;
  fairMarketValue?: number;
  realizableValue?: number;
  // Service Tier Category selected at assignment time
  serviceCategory?: 'APF' | 'NON_APF' | 'COMMERCIAL' | 'SPECIALIZED' | 'EXPRESS' | string;
  serviceTierCode?: string; // e.g. 'TIER_1_APF', 'TIER_2_NON_APF'
  serviceTierName?: string; // e.g. 'Tier 1: APF Builder Pre-Approved'
  initiationCode?: string; // e.g. 'NEW_APF', 'NEW_NON_APF', 'DESKTOP_VAL', 'SUBSEQUENT_REVISIT'
  requestSetRefNumber?: string;
  notes?: string;
  remarks?: string;
  scheduleNotes?: string;
  requestType?: 'INITIAL' | 'FRESH' | 'SUBSEQUENT' | 'REWORK' | 'NPA' | string;
  initiationPurpose?: string;
  reappraisalReason?: string;
  valuationAssessment?: ValuationReportAssessment;
  sitePhotos?: {
    id: string;
    title: string;
    url: string;
    caption: string;
    uploadedAt: string;
  }[];
  journeyMilestones?: RequestJourneyMilestone[];
  isCancelled?: boolean;
  cancelledAt?: string;
  cancelledBy?: string;
  cancellationReason?: string;
  serviceGeoLimitKm?: number;
  actualPropertyDistanceKm?: number;
  actualDistanceKm?: number;
  billingExtraCharges?: {
    id: string;
    code?: string;
    name: string;
    amount: number;
    remarks?: string;
  }[];
  billingExtraChargesAmount?: number;
  billingExtraChargesRemarks?: string;
  billingDiscountAmount?: number;
  billingDiscountRemarks?: string;
  billingChargesUpdatedAt?: string;
  billingChargesUpdatedBy?: string;
}

export type DocumentCategory =
  | 'Title & Legal'
  | 'Technical & Approvals'
  | 'Valuation Report'
  | 'Site Photos'
  | 'KYC & Loan'
  | string;

export interface ApplicationDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  fileName: string;
  fileSize: string;
  fileType: 'PDF' | 'JPG' | 'PNG' | 'DWG' | 'DOCX' | string;
  uploadedBy: string;
  uploadedRole: string;
  uploadedAt: string;
  verificationStatus: 'Verified' | 'Pending Verification' | 'Pending' | 'Rejected' | 'Requires Re-upload';
  isMandatory?: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  notes?: string;
  sharedWithVendors?: boolean;
  isSharedWithVendor?: boolean;
  downloadUrl?: string;
  
  // Collateral-wise association
  collateralId?: string; // 'ALL' or 'COL-001', 'COL-002', etc.
  collateralName?: string;
  
  // Specific vendor tagging / visibility
  targetVendorIds?: string[]; // e.g. ['ALL'] or ['PVEN-CBRE-01', 'PVEN-KF-02']
  targetVendorNames?: string[]; // e.g. ['CBRE South Asia']

  // Post-submission sharing metadata
  sharedPostSubmission?: boolean;
  sharedPostSubmissionDate?: string;
  additionalRequirementNotes?: string;
  requestedByVendorId?: string;
  requestedByVendorName?: string;
}

export interface QueryThread {
  id: string;
  queryNo: string;
  requestId?: string;
  appId?: string;
  subject: string;
  category: 'Rate Discrepancy' | 'Boundary Verification' | 'Document Missing' | 'Area Mismatch' | 'Site Access / Contact Issue' | 'General' | string;
  raisedBy: string;
  raisedByRole: string;
  raisedTo?: string;
  raisedToRole?: string;
  targetVendorId?: string; // 'ALL' or specific vendor ID like 'PVEN-CBRE-01'
  targetVendorName?: string;
  collateralId?: string;
  collateralName?: string;
  isBroadcast?: boolean;
  createdAt: string;
  status: 'Open' | 'Responded' | 'Resolved' | 'Closed' | 'Query Raised' | 'Query Reverted' | 'Query Resolved';
  priority: Priority;
  raisingVendorId?: string;
  vendorId?: string;
  vendorName?: string;
  revertedBy?: string;
  revertedAt?: string;
  revertMessage?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  messages: {
    id: string;
    sender: string;
    senderRole: string;
    timestamp: string;
    message: string;
    attachments?: { name: string; size: string }[];
  }[];
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  performedBy?: string;
  action: string;
  stageFrom?: WorkflowStage;
  stageTo?: WorkflowStage;
  details: string;
  ipAddress?: string;
  collateralId?: string;
}

export interface OperationalException {
  exceptionId: string;
  appId: string;
  collateralId: string;
  exceptionType: 'SLA_BREACH' | 'DATA_MISMATCH' | 'VENDOR_UNRESPONSIVE' | 'DOCUMENT_DEFICIENCY' | 'VALUATION_VARIANCE_HIGH' | 'COLLATERAL_DELETION_LOS';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  raisedBy: string;
  raisedRole: string;
  raisedAt: string;
  slaDueTime?: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'WAIVED';
  description: string;
  evidenceNotes?: string;
  resolutionAction?: 'EXTEND_SLA' | 'REALLOCATE_VENDOR' | 'OVERRIDE_APPROVE' | 'REJECT_APPLICATION' | 'CLOSE_EXCEPTION';
  reasonCode?: string;
  resolutionNotes?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface SlaMasterRule {
  ruleId: string;
  propertyType: PropertyType | string;
  loanTier?: 'UP_TO_50L' | '50L_TO_2CR' | '2CR_TO_10CR' | 'ABOVE_10CR' | string;
  loanAmountMin?: number;
  loanAmountMax?: number;
  standardSlaHours?: number;
  completionSlaHours?: number;
  acknowledgementSlaHours?: number;
  ackSlaHours?: number;
  criticalWarningHours: number;
  dualValuationMandatory: boolean;
  maxAllowedVariancePercent?: number;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface ReasonCodeMaster {
  codeId?: string;
  code?: string;
  category: 'SLA_EXTENSION' | 'VENDOR_REALLOCATION' | 'VALUATION_REWORK' | 'EXCEPTION_WAIVER' | 'HOLD_REASON' | string;
  title?: string;
  description: string;
  requiresSupervisorApproval?: boolean;
  requiresApproverAuth?: boolean;
  active?: boolean;
  status?: string;
}

export interface SourceLosSystem {
  id?: string;
  systemId?: string;
  systemCode?: string;
  name?: string;
  systemName?: string;
  type?: string;
  description?: string;
  protocol?: string;
  syncInterval?: string;
  lastSyncTimestamp?: string;
  latencyMs?: number;
  activeSyncCount?: number;
  status: 'ONLINE' | 'STANDBY' | 'MAINTENANCE' | string;
}

export interface UamAuditLog {
  id?: string;
  logId?: string;
  timestamp: string;
  adminActor?: string;
  performedBy?: string;
  targetUser: string;
  targetType?: 'BANK_EMPLOYEE' | 'VENDOR_PARENT' | 'VENDOR_CHILD' | string;
  action: 'USER_CREATED' | 'ROLE_MODIFIED' | 'BRANCH_SCOPE_UPDATED' | 'STATUS_CHANGED' | 'MFA_RESET' | 'PERMISSION_REVOKED' | string;
  details: string;
  ipAddress?: string;
}

export type ServiceCategoryType =
  | 'STANDARD'
  | 'RESIDENTIAL'
  | 'COMMERCIAL'
  | 'SPECIALIZED'
  | 'EXPRESS'
  | 'APF'
  | 'NON_APF'
  | string;

export interface AgencyTypeMaster {
  id: string; // e.g. 'ATM-001'
  typeCode: string; // 'VALUER', 'LEGAL', 'TECHNICAL', 'RCU'
  typeName: string; // 'Valuer', 'Legal', 'Technical Inspection', 'RCU'
  category: string; // 'Valuation & Technical Appraisal', 'Title Search & Legal Scrutiny'
  description: string;
  registrationAuthority: string; // e.g. 'IBBI / IOV' or 'Bar Council of India / State Bar'
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceTierMaster {
  id: string; // e.g. 'STM-001'
  tierCode: string; // e.g. 'TIER_1_STANDARD', 'TIER_2_RESALE', 'TIER_3_COMMERCIAL'
  tierName: string; // e.g. 'Tier 1: Standard Residential Units'
  initiationCode?: string; // e.g. 'NEW_APF', 'NEW_NON_APF', 'DESKTOP_VAL', 'SUBSEQUENT_REVISIT'
  serviceCategory: ServiceCategoryType;
  agencyTypeCode?: string; // e.g. 'VALUER', 'LEGAL', 'TECHNICAL', 'RCU'
  agencyTypeName?: string; // e.g. 'Valuer', 'Legal', 'Technical', 'RCU'
  description: string;
  standardBaseFee: number;
  additionalVerificationFee?: number;
  standardSlaHours: number;
  outstationAllowance?: number;
  fastTrackSurcharge?: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AgencyServiceTierRate {
  tierCode: string;
  tierName?: string;
  serviceCategory?: ServiceCategoryType | string;
  agreedBaseFee: number;
  agreedSlaHours: number;
  outstationAllowance?: number;
  fastTrackSurcharge?: number;
  effectiveFrom?: string;
  notes?: string;
  serviceGeoLimitKm?: number;
  outstationAllowancePerKm?: number;
}

export interface PropertyTypeMaster {
  id: string; // e.g. 'PTM-001'
  propertyType: PropertyType | string;
  category: ProjectCategoryClassification; // 'APF' | 'NON_APF'
  description: string;
  isActive: boolean;
  standardRiskTier?: 'LOW' | 'MEDIUM' | 'HIGH';
  applicableMarginPercent?: number;
  updatedAt?: string;
}

export interface CollateralEntry {
  collateralId: string;
  collateralNumber?: string;
  serviceTierCode?: string; // Linked with ServiceTierMaster.tierCode
  serviceTierName?: string; // Linked with ServiceTierMaster.tierName
  projectCategory?: ProjectCategoryClassification; // 'APF' | 'NON_APF'
  propertyType: PropertyType;
  propertyAddress: string;
  flatHouseNo?: string;
  addressLine1?: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state?: string;
  pinCode?: string;
  builtUpAreaSqFt?: number;
  plotAreaSqFt?: number;
  carpetAreaSqFt?: number;
  estimatedFmv?: number;
  propertyUsage?: 'Self-Occupied' | 'Rented' | 'Vacant' | 'Under Construction' | string;
  boundaries?: {
    north?: string;
    south?: string;
    east?: string;
    west?: string;
  };
  financials?: CollateralFinancials;
  assignmentType?: 'SINGLE' | 'DUAL' | 'PENDING_ASSIGNMENT' | string;
  valuationStatus?: string;
  assignedVendors: VendorAssignment[];
  assignedVendorIds?: string[];
  status?: string;
  isCancelled?: boolean;
  cancelledAt?: string;
  cancelledBy?: string;
  cancellationReason?: string;
  cancellationRemarks?: string;
  isWaivedOff?: boolean;
  waivedOffAt?: string;
  waivedOffBy?: string;
  waiveOffReason?: string;
  waiveOffRemarks?: string;
  serviceBranchCode?: string;
  serviceBranchName?: string;
  isCrossBranchService?: boolean;
  serviceBranchRoutingReason?: string;
  serviceBranchAssignedAt?: string;
  serviceBranchAssignedBy?: string;
  isValuationAccepted?: boolean;
  isReportAccepted?: boolean;
  lastApprovedSetRef?: string;
}

export type LosApplicationStatus = 'WIP' | 'Approved' | 'Disbursed';

export interface PreviousInitiationVendorSummary {
  assignmentId?: string;
  requestId?: string;           // Unique Request ID for agency mandate, e.g. VAL-100039-C01-01
  parentVendorId: string;
  agencyName: string;
  vendorName?: string;
  valuerName?: string;
  valuerContact?: string;
  valuerEmail?: string;
  status: string;
  fairMarketValue?: number;
  realizableValue?: number;
  submissionDate?: string;
  inspectionDate?: string;
  slaTargetHours?: number;
  vendorFee?: number;
  reportRefNumber?: string;
  reportDocUrl?: string;
  remarks?: string;
  valuationAssessment?: ValuationReportAssessment;
  sitePhotos?: {
    id: string;
    title: string;
    url: string;
    caption: string;
    uploadedAt: string;
  }[];
  journeyMilestones?: RequestJourneyMilestone[];
  isCancelled?: boolean;
  cancelledAt?: string;
  cancelledBy?: string;
  cancellationReason?: string;
}

export interface PreviousInitiationRecord {
  id: string; // The previous app id, e.g. APP-100012
  requestSetRefNumber?: string; // Unique Reference Number assigned by Valuation Trail, e.g. SET-VTR-100039-C001-01
  caseReferenceNumber?: string;
  sourceLosAppId?: string;
  requestType: 'INITIAL' | 'FRESH' | 'SUBSEQUENT' | 'REWORK' | 'NPA' | string;
  initiationPurpose: string; // e.g. "Initial Valuation for Loan Sanction", "Subsequent Tranche Disbursement", "Credit Review / Annual Review"
  trancheNumber?: string;
  initiatedDate: string;
  completedDate?: string;
  stage: WorkflowStage;
  losStatus?: LosApplicationStatus;
  benchmarkValue?: number;
  fairMarketValue?: number;
  realizableValue?: number;
  governmentGuidanceValue?: number;
  distressValue?: number;
  ratePerSqFt?: number;
  builtUpAreaSqFt?: number;
  carpetAreaSqFt?: number;
  collateralId?: string;
  propertyType?: string;
  propertyAddress?: string;
  trancheDisbursementAmount?: number;
  tatHoursElapsed?: number;
  constructionMilestone?: string;
  assignedVendors?: (PreviousInitiationVendorSummary | VendorAssignment)[];
  documents?: ApplicationDocument[];
  queries?: QueryThread[];
  auditLogs?: AuditLogItem[];
  invoices?: {
    invoiceId: string;
    invoiceNumber: string;
    vendorName: string;
    baseFee: number;
    totalAmount: number;
    status: string;
    initiationPurpose?: string;
  }[];
  bankReviewRemarks?: string;
  bankReviewer?: string;
  approvalDate?: string;
  approvedBy?: string;
}

export interface ValuationApplication {
  id: string; // APP-100012
  caseReferenceNumber?: string;
  branchCode?: string; // Originating / Application Branch code (e.g. BLR-HSR)
  branchName?: string; // Originating / Application Branch name
  
  // Cross-Location Service Branch Mapping
  serviceBranchCode?: string; // Servicing Branch code where property is situated & agency is assigned (e.g. MUM-BKC)
  serviceBranchName?: string; // Servicing Branch name (e.g. Mumbai - BKC Corporate Branch)
  isCrossBranchService?: boolean; // True when property location branch differs from application sourcing branch
  serviceBranchRoutingReason?: string; // e.g. "Property located in Mumbai jurisdiction (Sourced at Bangalore Branch)"
  serviceBranchAssignedAt?: string;
  serviceBranchAssignedBy?: string;
  serviceBranchStatus?: 'PENDING_AGENCY_ALLOCATION' | 'AGENCY_ALLOCATED' | 'INSPECTION_UNDERWAY' | 'VALUATION_COMPLETED' | 'BILLING_SETTLED' | string;
  
  collateralId: string; // COL-001
  collateralNumber?: string;
  sourceLosSystem?: 'FinnOne Neo Retail' | 'LOS-Prime Commercial' | 'Oracle Financials CMA';
  sourceLosAppId?: string;
  losStatus?: LosApplicationStatus; // Current Loan Application Status synced from LOS ('WIP' | 'Approved' | 'Disbursed')
  requestVersion?: 'R1' | 'R2' | 'R3';
  requestType?: 'INITIAL' | 'FRESH' | 'SUBSEQUENT' | 'REWORK' | 'NPA' | string;
  previousAcceptedRequestId?: string;
  previousAcceptedValue?: number;
  reappraisalReason?: string;
  initiationPurpose?: string; // 'Initial Valuation for Loan Sanction', 'Subsequent Tranche Disbursement', 'Credit Review / Annual Review', etc.
  previousInitiations?: PreviousInitiationRecord[]; // Fully visible previous initiation history
  subsequentInitiationIds?: string[]; // IDs of any reappraisals/cycles initiated from this application
  trancheNumber?: string;
  trancheDisbursementAmount?: number;
  constructionMilestone?: string;
  customer: CustomerDetail;
  loan: LoanDetail;
  collateral: CollateralDetail;
  
  // Multiple Collateral Support
  collateralsList?: CollateralEntry[];
  collaterals?: CollateralEntry[];

  // Single or Multi-Vendor Assignment
  assignmentType: 'SINGLE' | 'DUAL' | 'MULTI';
  assignedVendors: VendorAssignment[];
  initiationCode?: string;
  initiationCodeName?: string;
  
  // Service Category & Tier selected at assignment time, used for billing grid
  serviceCategory?: ServiceCategoryType | string;
  serviceTierCode?: string;
  serviceTierName?: string;

  // Primary/legacy vendor convenience reference
  vendor: VendorAssignment;

  currentStage: WorkflowStage;
  status?: string;
  stage?: string;
  slaStatus: SLAStatus;
  tatHoursElapsed: number;
  tatMaxAllowedHours: number;
  priority: Priority;
  createdAt: string;
  lastUpdatedAt: string;
  hasException: boolean;
  exceptionReason?: string;
  exceptionsList?: OperationalException[];
  documents: ApplicationDocument[];
  queries: QueryThread[];
  auditLogs: AuditLogItem[];
  bankReviewRemarks?: string;
  bankReviewer?: string;
  bankReviewDate?: string;
  finalApprovalStatus?: 'Pending' | 'Approved' | 'Rejected' | 'Approved with Condition';
  dualValuationVariancePercent?: number;

  // Online Billing & Invoicing
  billingInvoices?: BillingInvoice[];

  // Final Financial Settlement Locking
  isSettled?: boolean;
  settledInvoiceId?: string;
  settledInvoiceNumber?: string;
  settledAt?: string;
  settledBy?: string;

  // Request Revocation Metadata (Prior to Vendor Acknowledgement)
  isRevoked?: boolean;
  revokedDate?: string;
  revokedReason?: string;
  revokedBy?: string;
  isValuationAccepted?: boolean;
  isReportAccepted?: boolean;
  lastApprovedSetRef?: string;

  // Cycle Management, Versioning & Reopening Revamp
  cycleNumber?: number; // Active processing cycle: 1, 2, 3...
  currentReportVersion?: string; // Latest report version: 'V1', 'V2', 'V3'...
  isPermanentlyClosed?: boolean; // Final Acceptance permanently locked
  reopenHistory?: RequestReopenHistory[]; // Table: Request_Reopen_History
  reportVersions?: ReportVersion[]; // Table: Report_Version
  slaEvents?: SlaEventHistory[]; // Table: SLA_Event_History
}

// --------------------------------------------------------------------------------
// REVAMPED REQUEST REOPENING & VERSIONING DATABASE STRUCTURES (4 SEPARATE TABLES)
// --------------------------------------------------------------------------------

/**
 * Table: Service_Request status enum
 * Initiated → Assigned → Accepted → In Progress → Report Submitted → Reopened → In Progress → Report Resubmitted → Final Acceptance
 */
export type ServiceRequestLifecycleStatus =
  | 'Initiated'
  | 'Assigned'
  | 'Accepted'
  | 'In Progress'
  | 'Report Submitted'
  | 'Reopened'
  | 'Report Resubmitted'
  | 'Final Acceptance';

/**
 * Table: Request_Reopen_History
 * Stores every reopening event, reason, remarks, user and timestamp.
 */
export interface RequestReopenHistory {
  id: string;                    // Document ID / Unique Reopen ID, e.g. REOPEN-100040-CYC2-9182
  reopenId: string;              // Standardized Reopen ID
  requestId: string;             // Associated Request ID (e.g. VAL-100040-C01-01 or FIV-100012-U01-01)
  applicationId: string;         // Application ID
  collateralId?: string;         // Targeted collateral security (e.g. COL-001)
  collateralName?: string;
  cycleNumber: number;           // Cycle number initiated by this reopen (e.g. 2 for 1st reopen, 3 for 2nd)
  reasonCategory: string;        // Selected Reopening Reason (e.g. 'General Technical Reconsideration', 'Area Variance')
  remarks: string;               // Reviewer remarks & instructions to valuer
  reopenedByUserId: string;
  reopenedByName: string;
  reopenedByRole: string;
  reopenedAt: string;            // Timestamp
  previousReportVersion: string; // e.g. 'V1'
  previousFmv?: number;          // Valuation FMV before this reopen
  targetAgencyId?: string;
  targetAgencyName?: string;
  createdAt?: string;
}

/**
 * Table: Report_Version
 * Stores original and revised reports separately. Never overwrites previously submitted reports!
 * Status: 'Superseded' | 'Under Review' | 'Accepted'
 */
export interface ReportVersion {
  id: string;                    // Document ID, e.g. REP-VER-100040-V1
  versionId: string;             // Standard Version ID
  requestId: string;             // Request ID
  applicationId: string;         // Application ID
  collateralId: string;          // Collateral ID
  cycleNumber: number;           // Processing cycle (1, 2, 3...)
  versionNumber: number;         // 1, 2, 3...
  versionLabel: string;          // 'V1', 'V2', 'V3'...
  status: 'Superseded' | 'Under Review' | 'Accepted';
  fairMarketValue: number;
  realizableValue: number;
  distressValue?: number;
  ratePerSqFt?: number;
  carpetAreaSqFt?: number;
  builtUpAreaSqFt?: number;
  actualDistanceKm?: number;
  actualPropertyDistanceKm?: number;
  reportDocumentId?: string;
  reportFileName?: string;
  valuationAssessment?: Partial<ValuationReportAssessment>;
  submittedBy: string;
  submittedRole: string;
  submittedAt: string;           // Timestamp
  agencyId?: string;
  agencyName?: string;
  reopenId?: string;             // Linked Reopen ID from Request_Reopen_History if this is a revision (e.g. V2)
  reviewRemarks?: string;
  acceptedAt?: string;
  acceptedBy?: string;
  supersededAt?: string;
  supersededByVersion?: string;
}

/**
 * Table: SLA_Event_History
 * Tracks SLA start, stop, pause and resume events with duration calculations.
 */
export interface SlaEventHistory {
  id: string;                    // Document ID, e.g. SLA-EVT-100040-01
  eventId: string;
  requestId: string;             // Request ID
  applicationId: string;         // Application ID
  cycleNumber: number;           // Cycle number when event occurred
  eventType: 'START' | 'PAUSE' | 'RESUME' | 'STOP';
  timestamp: string;             // ISO or formatted timestamp
  actorName: string;
  actorRole: string;
  remarks: string;               // e.g. "SLA paused due to Bank Reopen for technical clarification"
  durationMinutesElapsed?: number;
  remainingTargetHours?: number;
}

export interface VendorPerformanceMetric {
  vendorId: string;
  vendorName: string;
  activeRequests: number;
  avgTatHours: number;
  slaCompliancePercent: number;
  openIssues: number;
  completedThisMonth: number;
  rating: number;
}

export interface BranchPerformanceMetric {
  branchId: string;
  branchName: string;
  activeRequests: number;
  completed: number;
  slaPercent: number;
  exceptions: number;
  region: string;
}

export interface RecentActivityItem {
  id: string;
  type: 'report_submitted' | 'query_raised' | 'request_acknowledged' | 'vendor_assigned' | 'sla_alert' | 'approved';
  description: string;
  appId: string;
  collateralId: string;
  timeString: string;
  timestamp: string;
}

// ----------------------------------------------------
// AGENCY AGREEMENT MANAGEMENT (Div 1 through Div 6)
// ----------------------------------------------------

export type AgreementStatus =
  | 'Active'
  | 'Inactive'
  | 'Expired'
  | 'Pending Effective'
  | 'Expiring Soon'
  | 'Draft'
  | 'ACTIVE'
  | 'INACTIVE'
  | 'EXPIRED'
  | 'PENDING'
  | 'EXPIRING_SOON'
  | string;

export type AgreementServiceTier = 'Residential' | 'Commercial' | 'Industrial' | 'APF Project' | string;
export type AgreementServiceType = 'New' | 'Subsequent' | 'Desktop' | string;
export type AgreementExtraChargeType = 'OGL' | 'Other' | string;

export interface AgreementTariffTrailItem {
  id: string;
  previousCharge: number;
  newCharge: number;
  effectiveFrom: string;
  changedAt: string;
  changedBy: string;
  reason?: string;
}

export interface AgreementTariffItem {
  id: string;
  serviceTier: AgreementServiceTier;
  serviceType: AgreementServiceType;
  charge: number;
  additionalVerificationFee?: number;
  applicableFrom: string; // YYYY-MM-DD
  status?: 'Active' | 'Inactive';
  isActive?: boolean;
  versionNumber?: number;
  versionLabel?: string;
  trail?: AgreementTariffTrailItem[];
}

export interface AgreementExtraChargeTrailItem {
  id: string;
  previousCharge: number;
  newCharge: number;
  effectiveFrom: string;
  changedAt: string;
  changedBy: string;
  reason?: string;
}

export interface AgreementExtraChargeItem {
  id: string;
  chargeType: AgreementExtraChargeType; // 'OGL' | 'Other'
  charge: number;
  applicableFrom: string; // YYYY-MM-DD
  notes?: string;
  status?: 'Active' | 'Inactive';
  isActive?: boolean;
  versionNumber?: number;
  versionLabel?: string;
  trail?: AgreementExtraChargeTrailItem[];
}

export interface ExtraChargeMaster {
  id: string;                    // e.g. 'EXC-001'
  chargeCode: string;            // e.g. 'OGL'
  chargeName: string;            // e.g. 'Out of Geo Limit (OGL) Travel Allowance'
  defaultAmount: number;         // e.g. 25
  unit: 'PER_KM' | 'FIXED' | 'PERCENT';
  description?: string;
  category?: 'TRAVEL' | 'URGENCY' | 'INSPECTION' | 'GOVERNMENT' | 'OTHER';
  mappedAgencyTypeCodes?: string[]; // e.g. ['VALUER', 'LEGAL']
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BillingRbacPermission {
  viewInvoices: boolean;         // View billing invoices & financial slips
  generateInvoice: boolean;      // Generate and submit invoices to bank
  downloadInvoicePdf: boolean;   // Download GST invoice PDFs and reports
  applyExtraCharges: boolean;    // Add or edit OGL and miscellaneous charges
  queryInvoice: boolean;         // Raise dispute or query billing items
  viewSettlementLedger: boolean; // Access bank payment settlement history
}

export interface InitiationCodeMaster {
  id: string;                    // e.g. 'INIT-001'
  code: string;                  // 'NEW', 'SUBSEQUENT', 'DESKTOP'
  name: string;                  // 'New Valuation', 'Subsequent Revisit', 'Desktop Valuation'
  codeName?: string;             // Display name alias
  agencyTypeCode?: string;       // e.g. 'VALUER', 'LEGAL', 'TECHNICAL', 'RCU'
  agencyTypeName?: string;       // Display label e.g. 'Valuer', 'Legal'
  serviceType?: string;          // Legacy/fallback: 'New' | 'Subsequent' | 'Desktop'
  description: string;
  tatHoursAdjustment?: number;   // Optional Hours delta
  feeMultiplier?: number;        // Optional Multiplier
  status: 'ACTIVE' | 'INACTIVE';
  isActive?: boolean;            // Boolean status flag
  createdAt?: string;
  updatedAt?: string;
}

export type AgreementLifecycleRequestType = 'NEW' | 'RENEWAL' | 'AMENDMENT';

export interface AgreementChargeMatrixVersion {
  versionNumber: number;
  versionLabel: string; // e.g., 'v1.0', 'v2.0'
  changeType: AgreementLifecycleRequestType;
  status: 'ACTIVE' | 'SUPERSEDED';
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo?: string; // YYYY-MM-DD
  contractStartDate: string;
  contractExpiryDate: string;
  serviceGeoLimit?: string | number;
  serviceBranchCodes?: string[];
  serviceBranchNames?: string[];
  tariffs: AgreementTariffItem[];
  extraCharges: AgreementExtraChargeItem[];
  workflowRequestId?: string;
  approvedBy?: string;
  approvedAt: string;
  remarks?: string;
}

export interface AgencyAgreement {
  // Div 1: Agency information
  agreementId: string;           // Auto Generated (e.g. AGR-2026-001)
  agreementTitle?: string;
  agencyType?: string;            // Agency Type Master (e.g. 'VALUER', 'LEGAL', 'TECHNICAL', 'RCU')
  agencyTypeName?: string;        // Display label
  registrationNo?: string;        // Input (Firm / IBBI / Bar Council / GST No)
  agencyName: string;             // Input
  agencyPrincipalName?: string;   // Input
  mobileNo?: string;              // Input
  emailId?: string;               // Input
  linkedVendorId?: string;        // Reference to ParentVendor if empanelled
  parentVendorId?: string;
  corporateCin?: string;
  ibbiFirmRegistration?: string;

  // Div 2: Agreement Validity
  contractStartDate: string;      // Date input (YYYY-MM-DD)
  contractExpiryDate: string;     // Date input (YYYY-MM-DD)
  status: AgreementStatus;        // Auto Derive based on Expiry Date or Inactive flag
  isActive?: boolean;

  // Div 3: Service Branch
  serviceBranchCodes?: string[];  // Multiple selection grid from Branch Master
  serviceBranchNames?: string[];

  // Div 4: Charges And Tariff (Always synced to the ACTIVE chargeMatrixVersion)
  tariffs?: AgreementTariffItem[];

  // Div 5: Service Geo limit
  serviceGeoLimit?: string | number;   // Input (e.g. 25 or "Within 25 KM from Branch Office")

  // Div 6: Extra Charges (Always synced to the ACTIVE chargeMatrixVersion)
  extraCharges?: AgreementExtraChargeItem[];

  // Version Control & Renewal / Amendment History
  currentVersion?: number;
  currentVersionLabel?: string;
  lastChangeType?: AgreementLifecycleRequestType;
  chargeMatrixVersions?: AgreementChargeMatrixVersion[];

  // Audit and metadata
  createdAt?: string;
  createdBy?: string;
  updatedAt?: string;
  updatedBy?: string;
  remarks?: string;
  [key: string]: any;
}

export type VendorAgreement = AgencyAgreement;

// --------------------------------------------------------------------------------
// FIELD INVESTIGATION (FI) PROCESS DOMAIN STRUCTURES
// --------------------------------------------------------------------------------

export type FiBorrowerRole =
  | 'PRIMARY_APPLICANT'
  | 'CO_APPLICANT'
  | 'GUARANTOR'
  | 'DIRECTOR_PARTNER'
  | 'TENANT'
  | 'SELLER_LESSOR';

export type FiAddressType =
  | 'RESIDENCE'
  | 'PERMANENT'
  | 'BUSINESS'
  | 'OFFICE'
  | 'FACTORY'
  | 'OTHER';

export type FiVerificationOutcome = 'POSITIVE' | 'NEGATIVE' | 'REFER_TO_CREDIT';

export type FiOccupancyStatus =
  | 'SELF_OWNED'
  | 'RENTED'
  | 'PARENTAL'
  | 'COMPANY_PROVIDED'
  | 'COMMERCIAL_OWNED'
  | 'COMMERCIAL_LEASED'
  | 'CO_WORKING'
  | 'LOCKED_PREMISES';

export type FiAssignmentStatus =
  | 'Initiated'
  | 'Assigned'
  | 'Acknowledged'
  | 'Visit Scheduled'
  | 'Report Submitted'
  | 'Query Raised'
  | 'Reopened'
  | 'Report Resubmitted'
  | 'Accepted'
  | 'Cancelled';

export type FiIntakeSource = 'LOS_API' | 'MANUAL';

export type FiAddressLinkingStatus = 'PENDING_LINKING' | 'CONFIRMED';

export type FiWorkflowStage =
  | 'PENDING_LINKING'
  | 'FI_INITIATED'
  | 'AGENCY_ASSIGNED'
  | 'FIELD_VISIT_IN_PROGRESS'
  | 'QUERY_RAISED'
  | 'REPORT_SUBMITTED'
  | 'REOPENED'
  | 'COMPLETED'
  | 'REVOKED';

export interface FiNeighborCheckEntry {
  id: string;
  neighborName: string;
  relationOrShop: string;
  status: 'CONFIRMED' | 'UNKNOWN' | 'ADVERSE';
  remarks?: string;
}

export interface FiGeoPhoto {
  id: string;
  title: string;
  category: 'ENTRANCE' | 'EXTERIOR' | 'SIGNAGE_NAMEPLATE' | 'STREET_VIEW' | 'INTERIOR';
  url: string;
  caption?: string;
  latitude?: number;
  longitude?: number;
  capturedAt: string;
}

export interface FiLinkedBorrowerRef {
  borrowerId: string;
  borrowerName: string;
  borrowerRole: FiBorrowerRole;
  phone?: string;
  addressId: string;
  addressType: FiAddressType;
}

export interface FiBorrowerVerificationCheck {
  borrowerId: string;
  borrowerName: string;
  borrowerRole: FiBorrowerRole;
  addressType: FiAddressType;
  verified: boolean;
  personMet?: string;
  remarks?: string;
}

export type FiReportSubmissionType = 'VERIFICATION' | 'LINKED';

export interface FiUploadedReportFile {
  fileName: string;
  fileSize?: string;
  fileType?: string;
  fileUrl?: string;
  uploadedAt: string;
}

export interface FiReportAssessment {
  submissionType?: FiReportSubmissionType;
  linkedToRequestId?: string;
  linkedToUnitId?: string;
  linkedToBorrowerName?: string;
  isLinkedZeroCharge?: boolean;
  outcome: FiVerificationOutcome;
  verificationMode: 'PHYSICAL_VISIT' | 'PHYSICAL_AND_TELE';
  addressConfirmed: boolean;
  personMet: string;
  relationshipToBorrower: string;
  contactVerified: boolean;
  verifiedPhone?: string;
  occupancyStatus: FiOccupancyStatus;
  yearsAtAddress: number;
  premiseObservation: string;
  businessActivitySeen?: string;
  nameplateVisible: boolean;
  actualDistanceKm: number;
  coordinates?: {
    lat: number;
    lng: number;
  };
  geoPhotos: FiGeoPhoto[];
  neighborChecks: FiNeighborCheckEntry[];
  borrowerVerifications?: FiBorrowerVerificationCheck[];
  uploadedReport?: FiUploadedReportFile;
  investigatorRemarks: string;
  submittedAt: string;
  submittedBy: string;
  isRevision?: boolean;
  revisionNotes?: string;
}

export interface FiReopenRecord {
  id: string;
  reopenId: string;
  requestId: string;
  applicationId: string;
  borrowerId: string;
  addressId: string;
  verificationUnitId?: string;
  cycleNumber: number;
  reasonCategory: string;
  remarks: string;
  reopenedByName: string;
  reopenedByRole: string;
  reopenedAt: string;
  previousOutcome?: FiVerificationOutcome;
  previousVersionLabel: string;
  targetAgencyId?: string;
  targetAgencyName?: string;
}

export interface FiReportVersion {
  id: string;
  versionId: string;
  requestId: string;
  applicationId: string;
  borrowerId: string;
  addressId: string;
  verificationUnitId?: string;
  cycleNumber: number;
  versionNumber: number;
  versionLabel: string;
  status: 'Superseded' | 'Under Review' | 'Accepted';
  submissionType?: FiReportSubmissionType;
  linkedToRequestId?: string;
  isLinkedZeroCharge?: boolean;
  outcome: FiVerificationOutcome;
  occupancyStatus: FiOccupancyStatus;
  yearsAtAddress: number;
  actualDistanceKm?: number;
  assessment: FiReportAssessment;
  submittedBy: string;
  submittedRole: string;
  submittedAt: string;
  agencyId?: string;
  agencyName?: string;
  reopenId?: string;
  reviewRemarks?: string;
  acceptedAt?: string;
  acceptedBy?: string;
}

export interface FiAssignment {
  assignmentId: string;
  requestId: string; // e.g. FIV-100012-U01-01
  verificationUnitId?: string;
  borrowerId: string;
  addressId: string;
  linkedBorrowers?: FiLinkedBorrowerRef[];
  verificationCount?: number;
  baseVisitFee?: number;
  perAdditionalVerificationFee?: number;
  extraVerificationFeeTotal?: number;
  originalAgreedFee?: number;
  submissionType?: FiReportSubmissionType;
  linkedToRequestId?: string;
  linkedToUnitId?: string;
  linkedToBorrowerName?: string;
  isLinkedZeroCharge?: boolean;
  parentVendorId: string;
  agencyName: string;
  vendorChildId?: string;
  investigatorName?: string;
  investigatorContact?: string;
  investigatorEmail?: string;
  requestType: 'INITIAL' | 'SUBSEQUENT' | 'REWORK';
  initiationCode?: string;
  serviceTierCode: string;
  serviceTierName: string;
  assignedAt: string;
  assignedBy?: string;
  acknowledgedAt?: string;
  visitScheduledAt?: string;
  reportSubmittedAt?: string;
  acceptedAt?: string;
  acceptedBy?: string;
  slaTargetHours: number;
  slaDeadline?: string;
  slaPausedMs?: number;
  status: FiAssignmentStatus;
  isAccepted?: boolean;
  isCancelled?: boolean;
  cancelledAt?: string;
  cancelledBy?: string;
  cancellationReason?: string;
  vendorFee: number;
  serviceGeoLimitKm?: number;
  actualDistanceKm?: number;
  billingExtraCharges?: {
    id: string;
    code?: string;
    name: string;
    amount: number;
    remarks?: string;
  }[];
  billingExtraChargesAmount?: number;
  billingExtraChargesRemarks?: string;
  billingDiscountAmount?: number;
  billingDiscountRemarks?: string;
  billingChargesUpdatedAt?: string;
  billingChargesUpdatedBy?: string;
  assessment?: FiReportAssessment;
  journeyMilestones?: RequestJourneyMilestone[];
  cycleNumber?: number;
  currentReportVersion?: string;
  reportVersions?: FiReportVersion[];
  reopenHistory?: FiReopenRecord[];
}

export interface FiBorrowerAddress {
  addressId: string; // e.g. ADDR-001
  verificationUnitId?: string; // Canonical physical verification unit ID (e.g. UNIT-001)
  intakeSource?: FiIntakeSource; // 'LOS_API' | 'MANUAL'
  losSyncedAt?: string;
  linkingStatus?: FiAddressLinkingStatus; // 'PENDING_LINKING' | 'CONFIRMED'
  linkedTargetAddressKey?: string; // 'STANDALONE' | 'UNIT::UNIT-001' | 'ADDR::BOR-001::ADDR-001'
  isMergedAddress?: boolean; // True when borrower reuses another borrower's physical address
  mergedIntoAddressId?: string; // Target canonical borrower addressId
  mergedIntoBorrowerId?: string; // Target primary borrowerId
  mergedFromBorrowerName?: string; // Display reference e.g. 'Dr. Vikrant Kulkarni'
  addressType: FiAddressType;
  serviceTierCode: string; // e.g. FI_RESIDENCE, FI_BUSINESS
  serviceTierName: string;
  addressLine: string;
  landmark?: string;
  city: string;
  state: string;
  pinCode: string;
  serviceBranchCode: string;
  serviceBranchName: string;
  contactPersonAtSite?: string;
  contactPhoneAtSite?: string;
  isCancelled?: boolean;
  cancelledAt?: string;
  cancellationReason?: string;
  isReportAccepted?: boolean;
  isWaivedOff?: boolean;
  waivedOffAt?: string;
  waivedOffBy?: string;
  requestId?: string;
  assignedAgencyName?: string;
  assignments: FiAssignment[];
}

export interface FiVerificationUnit {
  unitId: string; // e.g. UNIT-001
  addressType: FiAddressType;
  serviceTierCode: string;
  serviceTierName: string;
  addressLine: string;
  landmark?: string;
  city: string;
  state: string;
  pinCode: string;
  serviceBranchCode: string;
  serviceBranchName: string;
  linkedBorrowers: FiLinkedBorrowerRef[];
  verificationCount: number;
  isCancelled?: boolean;
  cancelledAt?: string;
  cancellationReason?: string;
  isReportAccepted?: boolean;
  isWaivedOff?: boolean;
  waivedOffAt?: string;
  waivedOffBy?: string;
  clonedFromUnitId?: string;
  assignments: FiAssignment[];
}

export interface FiBorrower {
  borrowerId: string; // e.g. BOR-001
  name: string;
  role: FiBorrowerRole;
  phone: string;
  email?: string;
  panOrId?: string;
  employerOrBusinessName?: string;
  addresses: FiBorrowerAddress[];
}

export interface FiQueryThread {
  id: string;
  requestId?: string;
  borrowerId?: string;
  addressId?: string;
  verificationUnitId?: string;
  senderName: string;
  senderRole: string;
  recipientVendorId?: string;
  timestamp: string;
  category: 'Address Mismatch' | 'Occupancy Doubt' | 'Neighbor Verification' | 'Photo / GPS Clarity' | 'General Clarification';
  message: string;
  status: 'OPEN' | 'ANSWERED' | 'RESOLVED';
  repliedBy?: string;
  replyMessage?: string;
  repliedAt?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface FiApplication {
  id: string; // Matches Valuation Application ID, e.g. APP-100012
  applicationId?: string; // Canonical alias equal to id
  caseReferenceNumber: string;
  loanAppNo: string;
  loanProduct: LoanProduct | string;
  loanAmount: number;
  branchCode: string;
  branchName: string;
  branchCity: string;
  serviceBranchCode?: string;
  serviceBranchName?: string;
  isCrossBranchService?: boolean;
  serviceBranchRoutingReason?: string;
  serviceBranchAssignedAt?: string;
  serviceBranchAssignedBy?: string;
  sourcingOfficer: string;
  sourcingOfficerContact?: string;
  losStatus: LosApplicationStatus;
  intakeSource?: FiIntakeSource;
  sourceLosSystem?: string;
  losSyncedAt?: string;
  priority: Priority;
  createdAt: string;
  lastUpdatedAt: string;
  currentStage: FiWorkflowStage;
  slaStatus: SLAStatus;
  borrowers: FiBorrower[];
  verificationUnits?: FiVerificationUnit[];
  documents: ApplicationDocument[];
  queries: FiQueryThread[];
  auditLogs: AuditLogItem[];
  isRevoked?: boolean;
  revokedReason?: string;
  revokedBy?: string;
  revokedAt?: string;
  updatedAt?: string;
}

// --------------------------------------------------------------------------------
// AGENCY AGREEMENT EXECUTION WORKFLOW DOMAIN STRUCTURES
// --------------------------------------------------------------------------------

export type AgencyAgreementWorkflowStage =
  | 'REQUEST_GENERATION'
  | 'KYC_COLLECTION'
  | 'CIBIL_INITIATION'
  | 'NCM_APPROVAL'
  | 'VERIFICATION'
  | 'COMMITTEE_APPROVAL'
  | 'LEGAL_CONCURRENCE'
  | 'DRAFT_FINAL'
  | 'EXECUTION'
  | 'LEGAL_REVIEW'
  | 'AGREEMENT_CREATED';

export type AgencyWorkflowStatus = 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED' | 'ON_HOLD';

export interface AgreementVerificationCheckConfig {
  id: string;
  checkCode: string; // e.g., PAN, GST, UDYAM, ITR, RCU, BANK_PENNY_DROP, or custom
  checkName: string;
  category: 'KYC_API' | 'TAX_COMPLIANCE' | 'RISK_RCU' | 'BANK_VERIFY' | 'CUSTOM';
  executionMode: 'API' | 'WORKFLOW_API' | 'MANUAL';
  providerName: string;
  apiEndpoint: string;
  httpMethod: 'POST' | 'GET';
  authType: 'API_KEY' | 'BEARER_TOKEN' | 'OAUTH2' | 'HMAC_SIGNATURE' | 'NONE';
  timeoutMs: number;
  payloadSourceField?: 'entityPan' | 'gstin' | 'udyamNumber' | 'cinOrFirmRegNo' | 'bankAccountNo' | 'custom';
  actionLabel?: string; // e.g., "Validate PAN", "Initiate RCU"
  applicableAgencyTypes: string[]; // ['ALL'] or specific agency codes
  mandatory: boolean;
  isActive: boolean;
  description?: string;
}

export interface AgreementWorkflowVerificationItem {
  id: string;
  configId: string;
  checkCode: string;
  checkName: string;
  category: AgreementVerificationCheckConfig['category'];
  executionMode: AgreementVerificationCheckConfig['executionMode'];
  providerName: string;
  apiEndpoint: string;
  httpMethod: 'POST' | 'GET';
  actionLabel?: string;
  mandatory: boolean;
  inputValue: string;
  status: 'PENDING' | 'INITIATED' | 'VERIFIED' | 'FAILED' | 'WAIVED';
  apiRefId?: string;
  httpStatusCode?: number;
  responseSummary?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  remarks?: string;
}

export interface AgreementDraftChecklistMasterItem {
  id: string;
  docName: string;
  category: 'LEGAL_MSA' | 'COMMERCIAL_TARIFF' | 'COMPLIANCE' | 'SIGNATORY' | 'OTHER';
  mandatory: boolean;
  applicableAgencyTypes: string[]; // empty or ['ALL'] means all agency types
  description?: string;
  isActive: boolean;
}

export interface AgreementTemplateMaster {
  id: string;
  templateCode: string;
  templateName: string;
  version: string;
  requestTypes: Array<'ALL' | AgreementLifecycleRequestType>;
  applicableAgencyTypes: string[]; // ['ALL'] or specific agency type codes
  bodyTemplate: string;
  description?: string;
  isActive: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface AgreementWorkflowDraftDoc {
  id: string;
  masterItemId?: string;
  docName: string;
  category: 'LEGAL_MSA' | 'COMMERCIAL_TARIFF' | 'COMPLIANCE' | 'SIGNATORY' | 'OTHER';
  mandatory: boolean;
  documentNumber?: string;
  fileName?: string;
  uploadDate?: string;
  isAdditional?: boolean;
  status: 'PENDING' | 'COLLECTED' | 'VERIFIED';
  collectedBy?: string;
  collectedAt?: string;
  remarks?: string;
}

export interface AgreementWorkflowRcuDetails {
  rcuRefNumber?: string;
  rcuAgencyName?: string;
  initiatedAt?: string;
  initiatedBy?: string;
  reportStatus: 'PENDING' | 'INITIATED' | 'POSITIVE' | 'REFER' | 'NEGATIVE' | 'WAIVED';
  reportFileName?: string;
  reportSavedAt?: string;
  reportSavedBy?: string;
  remarks?: string;
}

export interface AgreementWorkflowKycDoc {
  id: string;
  docType: string;
  documentNumber?: string;
  fileName?: string;
  status: 'PENDING' | 'COLLECTED' | 'VERIFIED' | 'DISCREPANCY';
  mandatory: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  remarks?: string;
}

export interface AgreementWorkflowStageLog {
  id: string;
  stage: AgencyAgreementWorkflowStage;
  action: string;
  actor: string;
  actorRole: string;
  timestamp: string;
  remarks?: string;
  decision?: 'ADVANCED' | 'APPROVED' | 'SENT_BACK' | 'REJECTED' | 'SAVED' | 'CREATED';
}

export interface AgencyIdentificationItem {
  id: string;
  purpose: 'POI' | 'POA' | 'TAX' | 'REGISTRATION' | 'OTHER';
  docType: string;
  idNumber: string;
  fileName?: string;
  mandatory?: boolean;
}

export interface AgencyAgreementWorkflowRequest {
  requestId: string; // e.g., AGR-REQ-2026-001
  requestType?: AgreementLifecycleRequestType; // 'NEW' | 'RENEWAL' | 'AMENDMENT'
  parentAgreementId?: string; // Canonical Agreement ID when renewing or amending an executed agreement
  baseVersionNumber?: number; // Prior active version number before renewal/amendment
  targetVersionNumber?: number; // Version number to be activated upon execution (e.g., 2 -> v2.0)
  amendmentReason?: string; // Summary of renewal / amendment purpose
  currentStage: AgencyAgreementWorkflowStage;
  workflowStatus: AgencyWorkflowStatus;

  // Stage 1: Request Generation, Identification (POI/POA) & CIBIL Check
  agencyType: string;
  agencyTypeName: string;
  agencyName: string;
  constitutionType: 'PRIVATE_LIMITED' | 'PUBLIC_LIMITED' | 'LLP' | 'PARTNERSHIP' | 'PROPRIETORSHIP';
  registrationNo: string;
  agencyPrincipalName: string;
  mobileNo: string;
  emailId: string;
  registeredAddress: string;
  city: string;
  state: string;
  pincode: string;
  initiatingBranchCode: string;
  initiatingBranchName: string;
  serviceBranchCodes: string[];
  serviceBranchNames: string[];
  serviceGeoLimit: string;
  proposedStartDate: string;
  proposedExpiryDate: string;
  businessJustification: string;
  requestedBy: string;
  requestedAt: string;

  // Basic Agency Identification & KYC (POI & POA — row-wise grid inside Stage 1 Request Generation)
  kycDetails: {
    entityPan: string;
    gstin: string;
    cinOrFirmRegNo: string;
    udyamNumber?: string;
    principalPan: string;
    poiDocType?: string;
    poiFileName?: string;
    poaDocType?: string;
    poaFileName?: string;
    identifications?: AgencyIdentificationItem[];
    bankName: string;
    bankAccountNo: string;
    ifscCode: string;
    beneficiaryName: string;
    checklist: AgreementWorkflowKycDoc[];
    kycCompletedBy?: string;
    kycCompletedAt?: string;
    kycRemarks?: string;
  };

  // Stage 2: CIBIL Initiation
  cibilDetails: {
    cibilRefNumber: string;
    initiatedAt?: string;
    initiatedBy?: string;
    commercialCmrRank: string; // e.g. 'CMR-2'
    principalCibilScore: string; // e.g. '785'
    rbiCautionListStatus: 'PENDING' | 'CLEAR' | 'ADVERSE_FLAG';
    ibaCautionListStatus: 'PENDING' | 'CLEAR' | 'ADVERSE_FLAG';
    bureauOutcome: 'PENDING' | 'FAVORABLE' | 'CONDITIONAL' | 'ADVERSE';
    reportFileName?: string;
    remarks?: string;
  };

  // Stage 1: Recommendation on Request & CIBIL Review (Maker-Checker inside Stage 1 — authorized NCM role only)
  ncmRecommendation?: {
    submittedForRecommendation?: boolean;
    submittedForRecommendationAt?: string;
    submittedForRecommendationBy?: string;
    recommendedBy: string;
    recommendationStatus: 'PENDING' | 'RECOMMENDED' | 'CONDITIONAL' | 'NOT_RECOMMENDED';
    suggestedMaxFeeCap?: number;
    remarks?: string;
    recommendedAt?: string;
  };

  // Legacy / Synced Approval reference (kept for backwards compatibility)
  ncmApproval: {
    approvalRefNo: string;
    approverName: string;
    approverDesignation: string;
    decision: 'PENDING' | 'APPROVED' | 'SENT_BACK' | 'REJECTED';
    approvedMaxFeeCap?: number;
    conditions?: string;
    remarks?: string;
    decidedAt?: string;
  };

  // Stage 2: Verification & Commercials (PAN, GST, UDYAM, ITR, Additional IDs, Separate RCU, Charges & Checklist)
  verificationDetails?: {
    checks: AgreementWorkflowVerificationItem[];
    rcuDetails?: AgreementWorkflowRcuDetails;
    completedBy?: string;
    completedAt?: string;
    remarks?: string;
    overallRemarks?: string;
  };

  // Stage 3: Committee Approval (Post-Verification sign-off required to proceed to Legal Drafting)
  committeeApproval?: {
    committeeRefNo: string;
    committeeName: string;
    meetingDate: string;
    chairpersonName: string;
    committeeMembers?: string;
    decision: 'PENDING' | 'APPROVED' | 'SENT_BACK' | 'REJECTED';
    approvedMaxFeeCap?: number;
    conditions?: string;
    remarks?: string;
    decidedAt?: string;
  };

  // Stage 3: Legal Drafting & Concurrence (Maker: Initiator Draft Prep -> Checker: Legal Team Authorization)
  legalConcurrence: {
    submittedForLegalAuth?: boolean;
    submittedForLegalAuthAt?: string;
    submittedForLegalAuthBy?: string;
    legalRefNo: string;
    legalCounselName: string;
    decision: 'PENDING' | 'CONCURRED' | 'CLARIFICATION_REQUIRED' | 'REJECTED';
    constitutionVetted: boolean;
    indemnityClauseVetted: boolean;
    rbiOutsourcingCompliant: boolean;
    stampDutyJurisdictionConfirmed: boolean;
    draftTemplateId?: string;
    draftTemplateName?: string;
    draftVersionNumber?: number;
    governingJurisdiction?: string;
    generatedDraftRefNo?: string;
    generatedDraftCopyName?: string;
    generatedDraftAt?: string;
    generatedDraftBy?: string;
    generatedDraftSummary?: string;
    standardMergedContent?: string;
    vettedDraftContent?: string;
    hasClauseDeviation?: boolean;
    draftLocked?: boolean;
    draftLockedAt?: string;
    draftLockedBy?: string;
    deviationNotes?: string;
    remarks?: string;
    concurredAt?: string;
  };

  // Stage 6: Draft Final
  draftFinal: {
    draftVersion: string;
    draftDocumentName: string;
    contractStartDate: string;
    contractExpiryDate: string;
    finalServiceGeoLimit: string;
    tariffs: AgreementTariffItem[];
    extraCharges: AgreementExtraChargeItem[];
    draftDocuments?: AgreementWorkflowDraftDoc[];
    agencyDraftAccepted: boolean;
    bankDraftVerified: boolean;
    finalizedBy?: string;
    finalizedAt?: string;
    remarks?: string;
  };

  // Stage 7: Execution
  executionDetails: {
    executionMode: 'E_STAMP_ESIGN' | 'PHYSICAL_STAMP_PAPER' | 'FRANKING';
    sourceDraftRefNo?: string;
    sourceDraftDocumentName?: string;
    stampPaperNumber: string;
    stampDutyAmount: number;
    executionDate: string;
    agencySignatoryName: string;
    agencySignedDate: string;
    bankSignatoryName: string;
    bankSignatoryDesignation: string;
    bankCounterSignedDate: string;
    executedDocumentName: string;
    executedBy?: string;
    executedAt?: string;
    remarks?: string;
  };

  // Stage 8: Post-Execution Legal Review
  legalReview?: {
    legalReviewRefNo: string;
    reviewerName: string;
    decision: 'PENDING' | 'APPROVED' | 'SENT_BACK' | 'REJECTED';
    stampDutyVerified: boolean;
    signaturesVerified: boolean;
    annexuresAndTariffVerified: boolean;
    draftChecklistVerified: boolean;
    remarks?: string;
    reviewedAt?: string;
  };

  // Stage 9: Agreement ID Created
  generatedAgreementId?: string;
  agreementCreatedAt?: string;
  agreementCreatedBy?: string;

  // Chronological audit trail
  stageHistory: AgreementWorkflowStageLog[];
  updatedAt?: string;
}




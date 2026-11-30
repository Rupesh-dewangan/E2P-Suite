import {
  ParentVendor,
  VendorServiceChargeRate,
  ValuationApplication,
  PropertyTypeMaster,
  ProjectCategoryClassification,
  ServiceTierMaster,
  ServiceCategoryType,
  AgencyAgreement,
  AgreementChargeMatrixVersion,
  AgreementExtraChargeItem,
  AgreementLifecycleRequestType,
  InitiationCodeMaster,
  AgreementTariffItem,
  VendorAssignment,
} from '../types';
import { INITIAL_AGENCY_AGREEMENTS } from '../data/agreementData';
import { INITIAL_INITIATION_CODE_MASTERS } from '../data/mockData';

/**
 * Service Tier Category Master Registry.
 * Governs agency assignment eligibility, service category validation, and billing grid rate cards.
 */
export const INITIAL_SERVICE_TIER_MASTERS: ServiceTierMaster[] = [
  {
    id: 'STM-001',
    tierCode: 'NEW_APF',
    tierName: 'New APF: Builder Pre-Approved Project',
    initiationCode: 'NEW_APF',
    serviceCategory: 'APF',
    agencyTypeCode: 'VALUER',
    agencyTypeName: 'Valuer',
    description: 'Fresh initial valuation for units in Approved Project Financial (APF) builder towers with pre-approved master plans.',
    standardBaseFee: 6500,
    standardSlaHours: 24,
    outstationAllowance: 600,
    fastTrackSurcharge: 1500,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-002',
    tierCode: 'NEW_NON_APF',
    tierName: 'New Non-APF: Standalone Property / Resale',
    initiationCode: 'NEW_NON_APF',
    serviceCategory: 'NON_APF',
    agencyTypeCode: 'VALUER',
    agencyTypeName: 'Valuer',
    description: 'Fresh initial valuation for standalone houses, independent villas, resale units, and non-APF plots requiring full physical survey.',
    standardBaseFee: 8500,
    standardSlaHours: 48,
    outstationAllowance: 1200,
    fastTrackSurcharge: 2500,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-003',
    tierCode: 'DESKTOP_VAL',
    tierName: 'Desktop Valuation: Remote Market Appraisal',
    initiationCode: 'DESKTOP_VAL',
    serviceCategory: 'EXPRESS',
    agencyTypeCode: 'VALUER',
    agencyTypeName: 'Valuer',
    description: 'Fast-track remote desktop evaluation based on registry circle rates, cluster comparables, and digital LOS documents without interior entry.',
    standardBaseFee: 3500,
    standardSlaHours: 12,
    outstationAllowance: 0,
    fastTrackSurcharge: 0,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-004',
    tierCode: 'SUBSEQUENT_REVISIT',
    tierName: 'Subsequent Revisit: Tranche / Reappraisal',
    initiationCode: 'SUBSEQUENT_REVISIT',
    serviceCategory: 'STANDARD',
    agencyTypeCode: 'VALUER',
    agencyTypeName: 'Valuer',
    description: 'Subsequent tranche disbursement inspection, construction milestone progress verification, or annual credit review revisit.',
    standardBaseFee: 4500,
    standardSlaHours: 24,
    outstationAllowance: 500,
    fastTrackSurcharge: 1000,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-005',
    tierCode: 'COMMERCIAL_VAL',
    tierName: 'Commercial: Office, Retail & Industrial Asset',
    initiationCode: 'COMMERCIAL_VAL',
    serviceCategory: 'COMMERCIAL',
    agencyTypeCode: 'VALUER',
    agencyTypeName: 'Valuer',
    description: 'Commercial corporate office buildings, retail shops, logistics warehouses, and industrial units with rental yield analysis.',
    standardBaseFee: 14500,
    standardSlaHours: 72,
    outstationAllowance: 1800,
    fastTrackSurcharge: 3500,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-006',
    tierCode: 'SPECIALIZED_VAL',
    tierName: 'Specialized / Prime High-Value (> 5 Cr)',
    initiationCode: 'SPECIALIZED_VAL',
    serviceCategory: 'SPECIALIZED',
    agencyTypeCode: 'VALUER',
    agencyTypeName: 'Valuer',
    description: 'High-ticket loan security (> ₹5 Cr), prime luxury estates, and complex multi-structure properties requiring dual valuer signoff.',
    standardBaseFee: 19000,
    standardSlaHours: 48,
    outstationAllowance: 2500,
    fastTrackSurcharge: 4000,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-007',
    tierCode: 'TIER_1_STANDARD',
    tierName: 'Tier 1: Standard Residential Units',
    initiationCode: 'NEW_APF',
    serviceCategory: 'RESIDENTIAL',
    agencyTypeCode: 'VALUER',
    agencyTypeName: 'Valuer',
    description: 'Standard residential apartments, builder floor units, and residential layout plots with standard survey requirements.',
    standardBaseFee: 6500,
    standardSlaHours: 24,
    outstationAllowance: 600,
    fastTrackSurcharge: 1500,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-008',
    tierCode: 'TIER_2_RESALE',
    tierName: 'Tier 2: Resale & Independent Houses',
    initiationCode: 'NEW_NON_APF',
    serviceCategory: 'RESIDENTIAL',
    agencyTypeCode: 'VALUER',
    agencyTypeName: 'Valuer',
    description: 'Independent houses, standalone villas, resale residential units, and non-standard plots requiring complete technical survey.',
    standardBaseFee: 9500,
    standardSlaHours: 48,
    outstationAllowance: 1200,
    fastTrackSurcharge: 2500,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-009',
    tierCode: 'TIER_3_COMMERCIAL',
    tierName: 'Tier 3: Commercial Real Estate & Industrial',
    initiationCode: 'COMMERCIAL_VAL',
    serviceCategory: 'COMMERCIAL',
    agencyTypeCode: 'VALUER',
    agencyTypeName: 'Valuer',
    description: 'Commercial corporate office buildings, retail malls, logistics warehouses, and industrial units with rental yield analysis.',
    standardBaseFee: 14500,
    standardSlaHours: 72,
    outstationAllowance: 1800,
    fastTrackSurcharge: 3500,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-010',
    tierCode: 'LEGAL_TSR_30YR',
    tierName: 'Legal: 30-Year Title Search & TSR',
    initiationCode: 'LEGAL_TSR',
    serviceCategory: 'LEGAL',
    agencyTypeCode: 'LEGAL',
    agencyTypeName: 'Legal',
    description: 'Comprehensive 30-year sub-registrar record search, non-encumbrance certificate vetting, and chain title report.',
    standardBaseFee: 4500,
    standardSlaHours: 48,
    outstationAllowance: 500,
    fastTrackSurcharge: 1000,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-011',
    tierCode: 'LEGAL_VETTING',
    tierName: 'Legal: Title Document Scrutiny & Vetting',
    initiationCode: 'LEGAL_VET',
    serviceCategory: 'LEGAL',
    agencyTypeCode: 'LEGAL',
    agencyTypeName: 'Legal',
    description: 'Detailed scrutiny of parent sale deeds, revenue khatas, conversion orders, and mutation records.',
    standardBaseFee: 3500,
    standardSlaHours: 24,
    outstationAllowance: 0,
    fastTrackSurcharge: 1000,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-012',
    tierCode: 'LEGAL_LITIGATION',
    tierName: 'Legal: Court Record & Litigation Search',
    initiationCode: 'LEGAL_LIT',
    serviceCategory: 'LEGAL',
    agencyTypeCode: 'LEGAL',
    agencyTypeName: 'Legal',
    description: 'High Court and District Court pending litigation search, lis pendens verification, and DRT record search.',
    standardBaseFee: 5500,
    standardSlaHours: 72,
    outstationAllowance: 600,
    fastTrackSurcharge: 1500,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-013',
    tierCode: 'TECH_STAGE_MONITORING',
    tierName: 'Technical: Project Construction Monitoring',
    initiationCode: 'TECH_STAGE',
    serviceCategory: 'TECHNICAL',
    agencyTypeCode: 'TECHNICAL',
    agencyTypeName: 'Technical',
    description: 'Stage-wise construction milestone verification, architectural plan alignment, and civil progress audit.',
    standardBaseFee: 7500,
    standardSlaHours: 36,
    outstationAllowance: 800,
    fastTrackSurcharge: 1500,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-014',
    tierCode: 'TECH_SAFETY_AUDIT',
    tierName: 'Technical: Structural Stability & Safety Audit',
    initiationCode: 'TECH_COMPLETION',
    serviceCategory: 'TECHNICAL',
    agencyTypeCode: 'TECHNICAL',
    agencyTypeName: 'Technical',
    description: 'Chartered structural stability inspection, material strength assessment, and seismic resilience verification.',
    standardBaseFee: 8500,
    standardSlaHours: 48,
    outstationAllowance: 1000,
    fastTrackSurcharge: 2000,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-015',
    tierCode: 'TECH_COST_ESTIMATION',
    tierName: 'Technical: Cost-to-Complete Estimation',
    initiationCode: 'TECH_STAGE',
    serviceCategory: 'TECHNICAL',
    agencyTypeCode: 'TECHNICAL',
    agencyTypeName: 'Technical',
    description: 'Quantity surveyor estimation of pending civil works, finishing costs, and developer balance fund requirements.',
    standardBaseFee: 6500,
    standardSlaHours: 24,
    outstationAllowance: 600,
    fastTrackSurcharge: 1200,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-016',
    tierCode: 'RCU_FIELD_VERIFICATION',
    tierName: 'RCU: Profile & Address Sampling Check',
    initiationCode: 'RCU_PROFILE',
    serviceCategory: 'RCU',
    agencyTypeCode: 'RCU',
    agencyTypeName: 'RCU',
    description: 'Field mystery visit, borrower and employer address verification, neighborhood cross-checks, and risk profiling.',
    standardBaseFee: 2500,
    standardSlaHours: 24,
    outstationAllowance: 400,
    fastTrackSurcharge: 800,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-017',
    tierCode: 'RCU_FRAUD_AUDIT',
    tierName: 'RCU: Document Authenticity & Fraud Audit',
    initiationCode: 'RCU_FRAUD',
    serviceCategory: 'RCU',
    agencyTypeCode: 'RCU',
    agencyTypeName: 'RCU',
    description: 'Forensic inspection of high-risk KYC, salary certificates, municipal approvals, and counterfeit detection.',
    standardBaseFee: 4000,
    standardSlaHours: 48,
    outstationAllowance: 600,
    fastTrackSurcharge: 1200,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
  {
    id: 'STM-018',
    tierCode: 'FIV',
    tierName: 'Field Investigation',
    initiationCode: 'FI_NEW',
    serviceCategory: 'FI',
    agencyTypeCode: 'FI',
    agencyTypeName: 'Field Investigation (FI)',
    description: 'Single unified Field Investigation charge for physical verification.',
    standardBaseFee: 1200,
    additionalVerificationFee: 0,
    standardSlaHours: 24,
    outstationAllowance: 0,
    fastTrackSurcharge: 0,
    isActive: true,
    createdAt: '2026-04-01',
    updatedAt: '2026-04-01',
  },
];

/**
 * Checks if an agency is empanelled/assigned to a specific service tier.
 */
export function isVendorEmpanelledForTier(
  vendor?: ParentVendor | null,
  tierCode?: string
): boolean {
  if (!vendor || !tierCode) return false;
  // If vendor has explicit assignedServiceTiers, validate against it
  if (Array.isArray(vendor.assignedServiceTiers) && vendor.assignedServiceTiers.length > 0) {
    if (vendor.assignedServiceTiers.includes(tierCode)) return true;
    // Cross-compatible alias checks
    const upper = tierCode.toUpperCase();
    if (
      (upper.includes('TIER_1') || upper.includes('TIER-RES') || upper.includes('STANDARD') || upper.includes('APF') || upper.includes('NEW_APF') || upper.includes('DESKTOP') || upper.includes('SUBSEQUENT')) &&
      vendor.assignedServiceTiers.some((t) => t.includes('TIER_1') || t.includes('APF') || t.includes('STANDARD') || t.includes('TIER-RES'))
    ) {
      return true;
    }
    if (
      (upper.includes('TIER_2') || upper.includes('RESALE') || upper.includes('NON_APF') || upper.includes('NEW_NON_APF')) &&
      vendor.assignedServiceTiers.some((t) => t.includes('TIER_2') || t.includes('RESALE') || t.includes('NON_APF'))
    ) {
      return true;
    }
    if (
      upper.includes('TIER_3') || upper.includes('COMMERCIAL')
    ) {
      if (vendor.assignedServiceTiers.some((t) => t.includes('TIER_3') || t.includes('COMMERCIAL'))) return true;
    }
    if (
      upper === 'FIV' ||
      upper.includes('FI_INVESTIGATION') ||
      upper.includes('FIELD INVESTIGATION') ||
      upper.includes('INVESTIGATION')
    ) {
      if (
        vendor.assignedServiceTiers.some((t) => {
          const tu = (t || '').toUpperCase();
          return tu === 'FIV' || tu.includes('FI') || tu.includes('INVESTIGATION');
        })
      ) {
        return true;
      }
    }
  }
  // Default legacy fallback: All active valuer vendors support base residential tiers, desktop, subsequent
  const norm = (tierCode || '').toUpperCase();
  if (
    norm.includes('TIER_1') ||
    norm.includes('TIER_2') ||
    norm.includes('TIER-RES') ||
    norm.includes('STANDARD') ||
    norm.includes('APF') ||
    norm.includes('NEW_APF') ||
    norm.includes('NEW_NON_APF') ||
    norm.includes('DESKTOP') ||
    norm.includes('SUBSEQUENT') ||
    norm.includes('RESIDENTIAL')
  ) {
    return true;
  }
  return false;
}

/**
 * Retrieves a service tier by tierCode or category.
 */
export function getServiceTierByCode(
  tierCode?: string,
  customMasters?: ServiceTierMaster[]
): ServiceTierMaster | undefined {
  if (!tierCode) return undefined;
  const pool = customMasters && customMasters.length > 0 ? customMasters : INITIAL_SERVICE_TIER_MASTERS;
  return pool.find((st) => st.tierCode === tierCode || st.id === tierCode);
}

/**
 * Master Registry of Property Types mapped to APF vs NON-APF Category.
 * Drives billing matrix rate application, valuation fees, and risk tiers.
 */
export const INITIAL_PROPERTY_TYPE_MASTERS: PropertyTypeMaster[] = [
  {
    id: 'PTM-001',
    propertyType: 'Residential Apartment',
    category: 'APF',
    description: 'Builder-approved high-rise or low-rise multi-family residential apartments and condominium flats with verified APF approval code.',
    isActive: true,
    standardRiskTier: 'LOW',
    applicableMarginPercent: 20,
    updatedAt: '2026-04-01',
  },
  {
    id: 'PTM-002',
    propertyType: 'Independent Villa',
    category: 'NON_APF',
    description: 'Standalone detached or semi-detached residential houses/villas on individual deeded plots requiring detailed physical boundary and structural survey.',
    isActive: true,
    standardRiskTier: 'MEDIUM',
    applicableMarginPercent: 25,
    updatedAt: '2026-04-01',
  },
  {
    id: 'PTM-003',
    propertyType: 'Commercial Office',
    category: 'NON_APF',
    description: 'Commercial corporate office buildings, tech park suites, and business centers subject to commercial rate cards and tenancy assessment.',
    isActive: true,
    standardRiskTier: 'MEDIUM',
    applicableMarginPercent: 30,
    updatedAt: '2026-04-01',
  },
  {
    id: 'PTM-004',
    propertyType: 'Commercial Retail/Shop',
    category: 'NON_APF',
    description: 'Retail stores, mall units, high-street shopping spaces requiring footfall and commercial front assessment.',
    isActive: true,
    standardRiskTier: 'MEDIUM',
    applicableMarginPercent: 30,
    updatedAt: '2026-04-01',
  },
  {
    id: 'PTM-005',
    propertyType: 'Commercial Office / Retail',
    category: 'NON_APF',
    description: 'Mixed-use commercial spaces containing both retail and office floor areas.',
    isActive: true,
    standardRiskTier: 'MEDIUM',
    applicableMarginPercent: 30,
    updatedAt: '2026-04-01',
  },
  {
    id: 'PTM-006',
    propertyType: 'Industrial Plot / Warehouse',
    category: 'NON_APF',
    description: 'Industrial manufacturing sheds, logistics warehouses, and industrial estate plots requiring industrial zoning clearance check.',
    isActive: true,
    standardRiskTier: 'HIGH',
    applicableMarginPercent: 35,
    updatedAt: '2026-04-01',
  },
  {
    id: 'PTM-007',
    propertyType: 'Residential Plot / Land',
    category: 'NON_APF',
    description: 'Vacant freehold or leasehold residential plots requiring layout approval verification and boundary demarcation verification.',
    isActive: true,
    standardRiskTier: 'HIGH',
    applicableMarginPercent: 30,
    updatedAt: '2026-04-01',
  },
  {
    id: 'PTM-008',
    propertyType: 'Agricultural Land',
    category: 'NON_APF',
    description: 'Agricultural farmland or plantation acreage outside municipal limits subject to conversion regulations.',
    isActive: true,
    standardRiskTier: 'HIGH',
    applicableMarginPercent: 40,
    updatedAt: '2026-04-01',
  },
  {
    id: 'PTM-009',
    propertyType: 'Builder Approved Project Flat (APF)',
    category: 'APF',
    description: 'Primary sale flat/unit in approved builder residential project under tripartite bank APF framework.',
    isActive: true,
    standardRiskTier: 'LOW',
    applicableMarginPercent: 20,
    updatedAt: '2026-04-01',
  },
  {
    id: 'PTM-010',
    propertyType: 'Standalone Residential House',
    category: 'NON_APF',
    description: 'Independently constructed residential home on freehold site.',
    isActive: true,
    standardRiskTier: 'MEDIUM',
    applicableMarginPercent: 25,
    updatedAt: '2026-04-01',
  },
];

/**
 * Returns whether a given property type string maps to APF or NON_APF according to Property Type Master.
 */
export function getPropertyTypeCategory(
  propertyType?: string | null,
  customMasters?: PropertyTypeMaster[]
): ProjectCategoryClassification {
  if (!propertyType) return 'NON_APF';
  const cleanType = propertyType.trim();
  const pool = customMasters && customMasters.length > 0 ? customMasters : INITIAL_PROPERTY_TYPE_MASTERS;
  
  const match = pool.find(
    (m) => m.propertyType.toLowerCase() === cleanType.toLowerCase()
  );
  if (match) {
    return match.category;
  }

  // Fallback heuristics:
  const upper = cleanType.toUpperCase();
  if (upper.includes('NON-APF') || upper.includes('NON_APF')) {
    return 'NON_APF';
  }
  if (upper.includes('APF')) {
    return 'APF';
  }
  if (cleanType.toLowerCase().includes('apartment') || cleanType.toLowerCase().includes('builder')) {
    return 'APF';
  }

  return 'NON_APF';
}

/**
 * Determines whether an application/collateral falls under APF or NON-APF service category.
 */
export function isApplicationApf(
  app?: Partial<ValuationApplication> | null,
  masters?: PropertyTypeMaster[]
): boolean {
  if (!app) return false;
  const collateral = (app as any).collateral;
  if (collateral?.projectCategory === 'APF') return true;
  if (collateral?.projectCategory === 'NON_APF' || collateral?.projectCategory === 'NON-APF') return false;
  if (collateral?.isApfApproved === true) return true;
  if (collateral?.builderName && collateral.builderName.trim().length > 0) return true;
  if (collateral?.apfNumber || collateral?.apfCode) return true;

  const propType = (collateral?.propertyType || '').toString();
  return getPropertyTypeCategory(propType, masters) === 'APF';
}

/**
 * Matches a vendor's agreed tariff rate card for an application, collateral, or service tier.
 * Basis of service category of application grid is applicable at the time of billing.
 */
export function matchVendorTariffRate(
  vendor?: ParentVendor | null,
  app?: Partial<ValuationApplication> | null,
  masters?: PropertyTypeMaster[],
  serviceTiers?: ServiceTierMaster[]
): {
  rate: VendorServiceChargeRate;
  category: 'APF' | 'NON_APF' | 'COMMERCIAL' | 'SPECIALIZED' | 'EXPRESS' | string;
  isMatch: boolean;
  tierName?: string;
  tierCode?: string;
} {
  const pool = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;

  // 1. Basis of Service Category from Application Grid:
  const appTierCode = app?.serviceTierCode;
  const appCategory = app?.serviceCategory;

  let matchedTier: ServiceTierMaster | undefined;
  if (appTierCode) {
    matchedTier = pool.find((st) => st.tierCode === appTierCode || st.id === appTierCode);
  }
  if (!matchedTier && appCategory) {
    matchedTier = pool.find((st) => st.serviceCategory === appCategory);
  }

  // Fallback to property type heuristics if no explicit tier set
  const isApf = isApplicationApf(app, masters);
  if (!matchedTier) {
    matchedTier = pool.find((st) => st.tierCode === 'TIER_1_STANDARD' || st.tierCode === 'TIER_1_APF') || pool[0];
  }

  const targetCategory = (matchedTier?.serviceCategory || appCategory || 'RESIDENTIAL') as string;
  const targetTierCode = matchedTier?.tierCode || 'TIER_1_STANDARD';
  const targetTierName = app?.serviceTierName || matchedTier?.tierName || 'Tier 1: Standard Residential Units';

  // 1. Search vendor's agency-level assigned service tier rate matrix first
  const agencyTierRates = vendor?.assignedServiceTierRates || [];
  const matchedAgencyTierRate = agencyTierRates.find((r) => r.tierCode === targetTierCode);
  if (matchedAgencyTierRate) {
    const rateCard: VendorServiceChargeRate = {
      id: `STR-${vendor?.parentVendorId || 'DEF'}-${matchedAgencyTierRate.tierCode}`,
      projectCategory: (matchedAgencyTierRate.serviceCategory === 'APF' ? 'APF' : 'NON_APF') as any,
      propertyType: matchedAgencyTierRate.tierName || targetTierName,
      propertyClassification: `Agency agreed rate card for ${matchedAgencyTierRate.tierCode}`,
      agreedBaseFee: matchedAgencyTierRate.agreedBaseFee,
      outstationTravelAllowance: matchedAgencyTierRate.outstationAllowance ?? 800,
      fastTrackSurcharge: matchedAgencyTierRate.fastTrackSurcharge ?? 1500,
      effectiveFrom: matchedAgencyTierRate.effectiveFrom || '2026-04-01',
      notes: matchedAgencyTierRate.notes || `Agency specific rate matrix for ${targetTierName}`,
    };
    return {
      rate: rateCard,
      category: targetCategory,
      isMatch: true,
      tierName: matchedAgencyTierRate.tierName || targetTierName,
      tierCode: targetTierCode,
    };
  }

  // 2. Search vendor's custom agreed rate cards
  const rates = vendor?.serviceChargeRates || [];
  const found = rates.find((r) => {
    if ((r as any).tierCode === targetTierCode) return true;
    if (r.projectCategory === targetCategory) return true;
    const pType = (r.propertyType || '').toUpperCase();
    if (targetCategory === 'APF' && pType.includes('APF') && !pType.includes('NON')) return true;
    if (targetCategory === 'NON_APF' && (pType.includes('NON') || !pType.includes('APF'))) return true;
    if (targetCategory === 'COMMERCIAL' && pType.includes('COMMERCIAL')) return true;
    return false;
  });

  if (found) {
    return {
      rate: found,
      category: targetCategory,
      isMatch: true,
      tierName: targetTierName,
      tierCode: targetTierCode,
    };
  }

  // Standard fallback rate card derived strictly from the Service Tier Master
  const baseFee = matchedTier?.standardBaseFee || (targetCategory === 'APF' ? 6500 : 9500);
  const defaultTierRate: VendorServiceChargeRate = {
    id: `SCR-${vendor?.parentVendorId || 'DEF'}-${targetCategory}`,
    projectCategory: (targetCategory === 'APF' ? 'APF' : 'NON_APF') as any,
    propertyType: targetTierName,
    propertyClassification: matchedTier?.description || 'Standard service tier rate card',
    agreedBaseFee: baseFee,
    outstationTravelAllowance: matchedTier?.outstationAllowance || 800,
    fastTrackSurcharge: matchedTier?.fastTrackSurcharge || 1500,
    effectiveFrom: '2026-04-01',
    notes: `Billed on basis of application service category: ${targetTierName}`,
  };

  return {
    rate: defaultTierRate,
    category: targetCategory,
    isMatch: false,
    tierName: targetTierName,
    tierCode: targetTierCode,
  };
}

export interface OutstationCalculationResult {
  isOutstation: boolean;
  actualDistanceKm: number;
  serviceGeoLimitKm: number;
  excessDistanceKm: number;
  ratePerKm: number;
  baseAllowance: number;
  calculatedOutstationCharge: number;
  breakdownDescription: string;
}

/**
 * Calculates outstation charges based on agency's Service Geo Limit and actual property distance reported by vendor.
 * If actualDistanceKm > serviceGeoLimitKm:
 *   excessDistance = actualDistanceKm - serviceGeoLimitKm
 *   outstationCharge = baseAllowance + excessDistance * ratePerKm
 */
export function calculateOutstationCharge(
  vendor?: ParentVendor | null,
  actualDistanceKm: number = 0,
  tierCode?: string
): OutstationCalculationResult {
  const matchedTierRate = vendor?.assignedServiceTierRates?.find((r) => r.tierCode === tierCode);
  const matchedServiceRate = vendor?.serviceChargeRates?.[0];

  const serviceGeoLimitKm =
    matchedTierRate?.serviceGeoLimitKm ??
    vendor?.serviceGeoLimitKm ??
    25; // default 25 km standard jurisdiction radius

  const ratePerKm =
    matchedTierRate?.outstationAllowancePerKm ??
    matchedServiceRate?.outstationAllowancePerKm ??
    vendor?.outstationRatePerKm ??
    20; // default ₹20 per km

  const baseAllowance =
    matchedTierRate?.outstationAllowance ??
    matchedServiceRate?.outstationTravelAllowance ??
    vendor?.outstationBaseAllowance ??
    0;

  const dist = Number(actualDistanceKm) || 0;
  const excessDistanceKm = Math.max(0, dist - serviceGeoLimitKm);
  const isOutstation = excessDistanceKm > 0;

  const calculatedOutstationCharge = isOutstation
    ? baseAllowance + excessDistanceKm * ratePerKm
    : 0;

  const breakdownDescription = isOutstation
    ? `Actual Property Distance (${dist} km) exceeds Service Geo Limit (${serviceGeoLimitKm} km) by ${excessDistanceKm} km @ ₹${ratePerKm}/km${baseAllowance > 0 ? ` + ₹${baseAllowance} base allowance` : ''} = ₹${calculatedOutstationCharge.toLocaleString('en-IN')}`
    : `Within Service Geo Limit of ${serviceGeoLimitKm} km (${dist} km reported). No outstation charges applicable.`;

  return {
    isOutstation,
    actualDistanceKm: dist,
    serviceGeoLimitKm,
    excessDistanceKm,
    ratePerKm,
    baseAllowance,
    calculatedOutstationCharge,
    breakdownDescription,
  };
}

/**
 * Returns all charge matrix versions for an agreement (newest first).
 * Synthesizes v1.0 seamlessly for legacy agreements created before versioning was enabled.
 */
export function getAgreementChargeMatrixVersions(
  agreement?: AgencyAgreement | null
): AgreementChargeMatrixVersion[] {
  if (!agreement) return [];
  if (agreement.chargeMatrixVersions && agreement.chargeMatrixVersions.length > 0) {
    return [...agreement.chargeMatrixVersions].sort((a, b) => b.versionNumber - a.versionNumber);
  }
  const versionNumber = agreement.currentVersion || 1;
  const versionLabel = agreement.currentVersionLabel || `v${versionNumber}.0`;
  return [
    {
      versionNumber,
      versionLabel,
      changeType: agreement.lastChangeType || 'NEW',
      status: 'ACTIVE',
      effectiveFrom: agreement.contractStartDate || agreement.createdAt || new Date().toISOString().split('T')[0],
      effectiveTo: agreement.contractExpiryDate,
      contractStartDate: agreement.contractStartDate || '',
      contractExpiryDate: agreement.contractExpiryDate || '',
      serviceGeoLimit: agreement.serviceGeoLimit,
      serviceBranchCodes: [...(agreement.serviceBranchCodes || [])],
      serviceBranchNames: [...(agreement.serviceBranchNames || [])],
      tariffs: (agreement.tariffs || []).map((t) => ({
        ...t,
        versionNumber: t.versionNumber || versionNumber,
        versionLabel: t.versionLabel || versionLabel,
      })),
      extraCharges: (agreement.extraCharges || []).map((e) => ({
        ...e,
        versionNumber: e.versionNumber || versionNumber,
        versionLabel: e.versionLabel || versionLabel,
      })),
      workflowRequestId: agreement.workflowRequestId,
      approvedBy: agreement.updatedBy || agreement.createdBy || 'System Registry',
      approvedAt: agreement.updatedAt || agreement.createdAt || new Date().toISOString().split('T')[0],
      remarks: agreement.remarks || 'Initial executed agreement charge matrix',
    },
  ];
}

/**
 * Returns the currently ACTIVE charge matrix version governing live assignments & billing.
 */
export function getActiveChargeMatrixVersion(
  agreement?: AgencyAgreement | null
): AgreementChargeMatrixVersion | null {
  const versions = getAgreementChargeMatrixVersions(agreement);
  if (versions.length === 0) return null;
  return versions.find((v) => v.status === 'ACTIVE') || versions[0];
}

/**
 * Resolves the governing tariffs strictly from the ACTIVE charge matrix version of the agreement.
 */
export function getActiveAgreementTariffs(agreement?: AgencyAgreement | null): AgreementTariffItem[] {
  if (!agreement) return [];
  const activeVer = getActiveChargeMatrixVersion(agreement);
  if (activeVer && Array.isArray(activeVer.tariffs) && activeVer.tariffs.length > 0) {
    return activeVer.tariffs;
  }
  return agreement.tariffs || [];
}

/**
 * Resolves the governing extra charges strictly from the ACTIVE charge matrix version of the agreement.
 */
export function getActiveAgreementExtraCharges(
  agreement?: AgencyAgreement | null
): AgreementExtraChargeItem[] {
  if (!agreement) return [];
  const activeVer = getActiveChargeMatrixVersion(agreement);
  if (activeVer && Array.isArray(activeVer.extraCharges)) {
    return activeVer.extraCharges;
  }
  return agreement.extraCharges || [];
}

/**
 * Creates a new ACTIVE version-controlled charge matrix snapshot, superseding all prior versions.
 */
export function buildNextChargeMatrixVersion(params: {
  existingAgreement?: AgencyAgreement | null;
  changeType: AgreementLifecycleRequestType;
  contractStartDate: string;
  contractExpiryDate: string;
  serviceGeoLimit?: string | number;
  serviceBranchCodes?: string[];
  serviceBranchNames?: string[];
  tariffs: AgreementTariffItem[];
  extraCharges: AgreementExtraChargeItem[];
  workflowRequestId?: string;
  approvedBy: string;
  remarks?: string;
  effectiveFrom?: string;
}): {
  versionNumber: number;
  versionLabel: string;
  chargeMatrixVersions: AgreementChargeMatrixVersion[];
  stampedTariffs: AgreementTariffItem[];
  stampedExtraCharges: AgreementExtraChargeItem[];
} {
  const today = new Date().toISOString().split('T')[0];
  const priorVersions = params.existingAgreement
    ? getAgreementChargeMatrixVersions(params.existingAgreement)
    : [];
  const maxPrior = priorVersions.reduce((acc, v) => Math.max(acc, v.versionNumber || 1), 0);
  const nextVersionNumber = maxPrior > 0 ? maxPrior + 1 : 1;
  const nextVersionLabel = `v${nextVersionNumber}.0`;
  const effectiveFrom = params.contractStartDate || params.effectiveFrom || today;

  const stampedTariffs: AgreementTariffItem[] = (params.tariffs || []).map((t) => ({
    ...t,
    applicableFrom: effectiveFrom,
    versionNumber: nextVersionNumber,
    versionLabel: nextVersionLabel,
  }));

  const stampedExtraCharges: AgreementExtraChargeItem[] = (params.extraCharges || []).map((e) => ({
    ...e,
    applicableFrom: effectiveFrom,
    versionNumber: nextVersionNumber,
    versionLabel: nextVersionLabel,
  }));

  const supersededPrior: AgreementChargeMatrixVersion[] = priorVersions.map((v) => ({
    ...v,
    status: 'SUPERSEDED',
    effectiveTo: v.status === 'ACTIVE' ? today : v.effectiveTo || today,
  }));

  const newActiveVersion: AgreementChargeMatrixVersion = {
    versionNumber: nextVersionNumber,
    versionLabel: nextVersionLabel,
    changeType: params.changeType,
    status: 'ACTIVE',
    effectiveFrom,
    effectiveTo: params.contractExpiryDate,
    contractStartDate: params.contractStartDate,
    contractExpiryDate: params.contractExpiryDate,
    serviceGeoLimit: params.serviceGeoLimit,
    serviceBranchCodes: [...(params.serviceBranchCodes || [])],
    serviceBranchNames: [...(params.serviceBranchNames || [])],
    tariffs: stampedTariffs,
    extraCharges: stampedExtraCharges,
    workflowRequestId: params.workflowRequestId,
    approvedBy: params.approvedBy,
    approvedAt: today,
    remarks: params.remarks,
  };

  return {
    versionNumber: nextVersionNumber,
    versionLabel: nextVersionLabel,
    chargeMatrixVersions: [newActiveVersion, ...supersededPrior],
    stampedTariffs,
    stampedExtraCharges,
  };
}

export interface VendorTariffEligibilityResult {
  isEligible: boolean;
  tariffAmount?: number;
  matchedTariff?: AgreementTariffItem;
  agreement?: AgencyAgreement;
  activeVersionNumber?: number;
  activeVersionLabel?: string;
  reason?: string;
  serviceTierName: string;
  serviceTierCode: string;
  initiationCode: string;
  serviceType: string;
  agencyName: string;
  agencyId: string;
  availableTariffsInAgreement?: AgreementTariffItem[];
}

/**
 * Resolves the canonical tariff serviceType key for an Initiation Code Master entry.
 * Prevents custom initiation codes (e.g., Vetting, Audit, Revaluation) from accidentally
 * matching "New" if their legacy serviceType field was defaulted to "New".
 */
export function resolveInitiationTariffKey(ic?: Partial<InitiationCodeMaster> | null): string {
  if (!ic) return '';
  const code = (ic.code || '').trim().toUpperCase();
  const name = (ic.name || ic.codeName || '').trim();
  const rawServiceType = (ic.serviceType || '').trim();

  const isGenuinelyNew =
    code === 'NEW' || code.startsWith('NEW_') || /^new\b/i.test(name);
  const isGenuinelySubsequent =
    code === 'SUBSEQUENT' || code.startsWith('SUB') || /\bsubsequent\b/i.test(name);
  const isGenuinelyDesktop =
    code === 'DESKTOP' || code.startsWith('DESK') || /\bdesktop\b/i.test(name);

  if (isGenuinelyNew) return rawServiceType || 'New';
  if (isGenuinelySubsequent) return rawServiceType || 'Subsequent';
  if (isGenuinelyDesktop) return rawServiceType || 'Desktop';

  if (rawServiceType && rawServiceType.toLowerCase() !== 'new') {
    return rawServiceType;
  }
  return name || code;
}

/**
 * Validates whether an empanelled vendor has an active agreed tariff matrix row in their Agency Agreement
 * matching both the collateral's Service Tier and the selected Initiation Code / Service Type.
 * If no applicable charge matrix is found, returns isEligible: false with descriptive reason and rate card details.
 */
export function checkVendorAgreementTariffEligibility(
  vendorId: string,
  serviceTierCode?: string,
  serviceTierName?: string,
  initiationCode?: string,
  agencyAgreements?: AgencyAgreement[],
  serviceTiers?: ServiceTierMaster[],
  initiationCodes?: InitiationCodeMaster[],
  empanelledVendors?: ParentVendor[]
): VendorTariffEligibilityResult {
  const allAgreements =
    agencyAgreements && agencyAgreements.length > 0 ? agencyAgreements : INITIAL_AGENCY_AGREEMENTS;
  const allVendors = empanelledVendors || [];
  const vendor = allVendors.find((v) => v.parentVendorId === vendorId);
  const agencyName = vendor?.agencyName || (vendor as any)?.name || 'Selected Agency';
  const hasRealVendorName = Boolean(vendor && (vendor.agencyName || (vendor as any).name));

  // 1. Resolve Service Tier info strictly (never silently fall back to TIER_1_STANDARD when unselected)
  const tierMasters = serviceTiers && serviceTiers.length > 0 ? serviceTiers : INITIAL_SERVICE_TIER_MASTERS;
  const rawTierCodeInput = (serviceTierCode || '').trim();
  const rawTierNameInput = (serviceTierName || '').trim();

  let resolvedTierMaster = rawTierCodeInput
    ? tierMasters.find(
        (t) =>
          t.tierCode?.trim().toLowerCase() === rawTierCodeInput.toLowerCase() ||
          t.id?.trim().toLowerCase() === rawTierCodeInput.toLowerCase()
      )
    : undefined;

  if (!resolvedTierMaster && rawTierNameInput) {
    resolvedTierMaster = tierMasters.find(
      (t) => t.tierName?.trim().toLowerCase() === rawTierNameInput.toLowerCase()
    );
  }

  const cleanTierCode = rawTierCodeInput || resolvedTierMaster?.tierCode || '';
  const cleanTierName = rawTierNameInput || resolvedTierMaster?.tierName || cleanTierCode;

  // 2. Resolve Initiation Code & Service Type strictly (match direct code/name/id first, serviceType last)
  const initMasters =
    initiationCodes && initiationCodes.length > 0 ? initiationCodes : INITIAL_INITIATION_CODE_MASTERS;
  const rawInit = (initiationCode || 'NEW').trim();
  const rawInitUpper = rawInit.toUpperCase();
  const rawInitLower = rawInit.toLowerCase();
  const matchedInit =
    initMasters.find(
      (i) =>
        i.code.trim().toUpperCase() === rawInitUpper ||
        i.name.trim().toLowerCase() === rawInitLower ||
        i.id.trim().toUpperCase() === rawInitUpper ||
        (i.codeName && i.codeName.trim().toLowerCase() === rawInitLower)
    ) ||
    initMasters.find(
      (i) => i.serviceType && i.serviceType.trim().toLowerCase() === rawInitLower
    );

  const targetInitCode = (matchedInit?.code || rawInitUpper).trim();
  const targetInitName = (matchedInit?.name || rawInit).trim();
  const targetCodeName = (matchedInit?.codeName || '').trim();
  const targetServiceType = matchedInit ? resolveInitiationTariffKey(matchedInit) : '';

  const isTargetNew =
    targetInitCode === 'NEW' ||
    targetInitCode.startsWith('NEW_') ||
    /^new\b/i.test(targetInitName) ||
    targetServiceType.toLowerCase() === 'new';
  const isTargetSubsequent =
    targetInitCode === 'SUBSEQUENT' ||
    targetInitCode.startsWith('SUB') ||
    targetInitName.toLowerCase().includes('subsequent') ||
    targetServiceType.toLowerCase() === 'subsequent';
  const isTargetDesktop =
    targetInitCode === 'DESKTOP' ||
    targetInitCode.startsWith('DESK') ||
    targetInitName.toLowerCase().includes('desktop') ||
    targetServiceType.toLowerCase() === 'desktop';
  const displayInitLabel =
    targetInitName && targetInitName.toUpperCase() !== targetInitCode.toUpperCase()
      ? `${targetInitName} (${targetInitCode})`
      : targetInitCode;
  const serviceType = targetInitName || targetServiceType || targetInitCode;

  if (!cleanTierCode && !cleanTierName) {
    return {
      isEligible: false,
      reason: 'Service Tier is not selected on this collateral. Please select a Collateral Service Tier before assigning an agency.',
      serviceTierName: 'Not Selected',
      serviceTierCode: '',
      initiationCode: targetInitCode,
      serviceType,
      agencyName,
      agencyId: vendorId,
      availableTariffsInAgreement: [],
    };
  }

  // 3. Locate Agency Agreement in strict priority order:
  //    (1) Active/Expiring agreement matching vendorId
  //    (2) Active/Expiring agreement matching exact agencyName
  //    (3) Inactive/Expired agreement matching vendorId (so status restriction fires cleanly)
  //    (4) Inactive/Expired agreement matching exact agencyName
  //    (5) Active/Any partial agencyName match (only if real vendor name known)
  const isActiveStatus = (agr: AgencyAgreement) => {
    const s = (agr.status || '').toUpperCase();
    return s !== 'EXPIRED' && s !== 'INACTIVE' && s !== 'SUSPENDED';
  };
  const matchesVendorId = (agr: AgencyAgreement) =>
    Boolean(
      vendorId &&
        ((agr.linkedVendorId && agr.linkedVendorId.trim() === vendorId.trim()) ||
          (agr.parentVendorId && agr.parentVendorId.trim() === vendorId.trim()))
    );
  const matchesExactAgencyName = (agr: AgencyAgreement) =>
    Boolean(
      hasRealVendorName &&
        agr.agencyName &&
        agr.agencyName.trim().toLowerCase() === agencyName.trim().toLowerCase()
    );
  const matchesPartialAgencyName = (agr: AgencyAgreement) => {
    if (!hasRealVendorName || !agr.agencyName) return false;
    const a1 = agr.agencyName.trim().toLowerCase();
    const a2 = agencyName.trim().toLowerCase();
    return a1.length >= 3 && a2.length >= 3 && (a1.includes(a2) || a2.includes(a1));
  };

  const agreement =
    allAgreements.find((a) => isActiveStatus(a) && matchesVendorId(a)) ||
    allAgreements.find((a) => isActiveStatus(a) && matchesExactAgencyName(a)) ||
    allAgreements.find((a) => matchesVendorId(a)) ||
    allAgreements.find((a) => matchesExactAgencyName(a)) ||
    allAgreements.find((a) => isActiveStatus(a) && matchesPartialAgencyName(a)) ||
    allAgreements.find((a) => matchesPartialAgencyName(a));

  if (!agreement) {
    return {
      isEligible: false,
      reason: `No master agency agreement found for "${agencyName}". Please execute an Agency Agreement with defined tariff matrix rows before assigning this vendor.`,
      serviceTierName: cleanTierName,
      serviceTierCode: cleanTierCode,
      initiationCode: targetInitCode,
      serviceType,
      agencyName,
      agencyId: vendorId,
      availableTariffsInAgreement: [],
    };
  }

  // 4. Resolve Active Charge Matrix Version & Validate Agreement Status
  const activeVersion = getActiveChargeMatrixVersion(agreement);
  const activeVersionNumber = activeVersion?.versionNumber || agreement.currentVersion || 1;
  const activeVersionLabel = activeVersion?.versionLabel || agreement.currentVersionLabel || `v${activeVersionNumber}.0`;
  const governingTariffs = getActiveAgreementTariffs(agreement);

  const statusUpper = (agreement.status || '').toUpperCase();
  if (statusUpper === 'EXPIRED' || statusUpper === 'INACTIVE' || statusUpper === 'SUSPENDED') {
    return {
      isEligible: false,
      reason: `Agency agreement for "${agencyName}" (${agreement.agreementId} · ${activeVersionLabel}) is ${agreement.status}. New valuation request allocation is restricted until the contract is renewed.`,
      agreement,
      activeVersionNumber,
      activeVersionLabel,
      serviceTierName: cleanTierName,
      serviceTierCode: cleanTierCode,
      initiationCode: targetInitCode,
      serviceType,
      agencyName,
      agencyId: vendorId,
      availableTariffsInAgreement: governingTariffs,
    };
  }

  // 5. Inspect Active Version Agreement Tariffs (Div 4)
  const activeTariffs = governingTariffs.filter(
    (t) => t.status !== 'Inactive' && (t as any).isActive !== false
  );

  if (activeTariffs.length === 0) {
    return {
      isEligible: false,
      reason: `Agency agreement for "${agencyName}" (ID: ${agreement.agreementId} · ${activeVersionLabel}) has no active tariff matrix rows configured.`,
      agreement,
      activeVersionNumber,
      activeVersionLabel,
      serviceTierName: cleanTierName,
      serviceTierCode: cleanTierCode,
      initiationCode: targetInitCode,
      serviceType,
      agencyName,
      agencyId: vendorId,
      availableTariffsInAgreement: [],
    };
  }

  // 6. Scoring-based match against Service Tier + Initiation Code (Service Type)
  //    Guarantees Non-APF NEVER matches APF, and exact matches always beat partial/family fallbacks.
  const norm = (s?: string) =>
    (s || '')
      .toLowerCase()
      .replace(/[_:/-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const isNonApfText = (s?: string) => /\bnon[\s_-]*apf\b/i.test(s || '');
  const isPureApfText = (s?: string) => /\bapf\b/i.test(s || '') && !isNonApfText(s);

  const tierCandidates = Array.from(
    new Set(
      [cleanTierName, cleanTierCode, resolvedTierMaster?.tierName, resolvedTierMaster?.tierCode]
        .map(norm)
        .filter(Boolean)
    )
  );
  const tierRawJoined = [cleanTierName, cleanTierCode, resolvedTierMaster?.tierName, resolvedTierMaster?.tierCode]
    .filter(Boolean)
    .join(' ');
  const targetIsNonApf =
    isNonApfText(tierRawJoined) || resolvedTierMaster?.serviceCategory === 'NON_APF';
  const targetIsPureApf =
    !targetIsNonApf &&
    (isPureApfText(tierRawJoined) || resolvedTierMaster?.serviceCategory === 'APF');
  const targetIsCommercial = /\bcommercial\b/i.test(tierRawJoined) || resolvedTierMaster?.serviceCategory === 'COMMERCIAL';
  const targetIsIndustrial = /\bindustrial\b/i.test(tierRawJoined);
  const targetIsDesktopTier = /\bdesktop\b/i.test(tierRawJoined);
  const targetIsSubsequentTier = /\bsubsequent\b/i.test(tierRawJoined);

  const scoreTier = (rowTierRaw?: string): number => {
    const tRaw = (rowTierRaw || '').trim();
    const tNorm = norm(tRaw);
    if (!tNorm) return 0;

    const rowIsNonApf = isNonApfText(tRaw);
    const rowIsPureApf = isPureApfText(tRaw);

    // Explicit mutual exclusion between Non-APF and Pure APF
    if (targetIsNonApf && rowIsPureApf) return 0;
    if (targetIsPureApf && rowIsNonApf) return 0;

    // Score 4: Exact normalized match against tierName or tierCode
    if (tierCandidates.includes(tNorm)) {
      return 4;
    }

    // Score 3: Explicit Non-APF <-> Non-APF or Pure APF <-> Pure APF, or whole-word containment
    if (targetIsNonApf && rowIsNonApf) return 3;
    if (targetIsPureApf && rowIsPureApf) return 3;

    const wordContainment = tierCandidates.some((c) => {
      const [shortStr, longStr] = c.length <= tNorm.length ? [c, tNorm] : [tNorm, c];
      if (shortStr.length < 3) return false;
      return new RegExp(`(^|\\s)${escapeRegex(shortStr)}(\\s|$)`).test(longStr);
    });
    if (wordContainment) {
      return 3;
    }

    const isRowFiAgreement =
      (agreement.agencyType || '').trim().toUpperCase() === 'FI' ||
      (agreement.agencyTypeName || '').toLowerCase().includes('field investigation');
    const isTargetFiTier =
      (resolvedTierMaster?.agencyTypeCode || '').trim().toUpperCase() === 'FI' ||
      resolvedTierMaster?.serviceCategory === 'FI' ||
      isRowFiAgreement ||
      targetInitCode.toUpperCase().startsWith('FI_') ||
      /\b(fi|fiv|field\s+investigation|investigation\s+fee|residence\s+verification|business\s*\/?\s*office|permanent\s+address|factory\s*\/?\s*plant)\b/i.test(
        tierRawJoined
      );
    const isRowFiTier =
      isRowFiAgreement &&
      /\b(field\s+investigation|investigation\s+fee|fiv|fi|verification)\b/i.test(tNorm);

    if (
      isTargetFiTier &&
      isRowFiAgreement &&
      /\b(field\s+investigation|investigation\s+fee|fiv|fi\s+investigation)\b/i.test(tNorm)
    ) {
      return 3;
    }

    if (isTargetFiTier && isRowFiTier) {
      return 2;
    }

    // Score 2: Canonical domain category match (word-boundary safe)
    if (targetIsCommercial && /\bcommercial\b/i.test(tNorm)) return 2;
    if (targetIsIndustrial && /\bindustrial\b/i.test(tNorm)) return 2;
    if (targetIsDesktopTier && /\bdesktop\b/i.test(tNorm)) return 2;
    if (targetIsSubsequentTier && /\bsubsequent\b/i.test(tNorm)) return 2;

    // Score 1: Generic Residential/Resale fallback ONLY for Non-APF / Standard Residential targets
    if (
      !targetIsPureApf &&
      !targetIsCommercial &&
      !targetIsIndustrial &&
      !targetIsDesktopTier &&
      !targetIsSubsequentTier &&
      /\b(residential|resale)\b/i.test(tNorm) &&
      !rowIsPureApf &&
      !/\b(commercial|industrial|desktop|subsequent)\b/i.test(tNorm) &&
      (targetIsNonApf ||
        /\b(residential|resale|standalone|villa|apartment|tier\s*1|tier\s*2)\b/i.test(tierRawJoined))
    ) {
      return 1;
    }

    return 0;
  };

  const typeCandidates = Array.from(
    new Set(
      [targetInitCode, targetInitName, targetCodeName, targetServiceType, rawInit]
        .map(norm)
        .filter(Boolean)
    )
  );

  const scoreType = (rowTypeRaw?: string): number => {
    const tType = (rowTypeRaw || '').trim();
    const tTypeUpper = tType.toUpperCase();
    const tTypeNorm = norm(tType);
    if (!tTypeNorm) return 0;

    // Score 4: Exact match against Code, Name, codeName, or serviceType
    if (typeCandidates.includes(tTypeNorm)) {
      return 4;
    }

    // Score 3: Explicit (CODE) tag or whole-phrase match on initiation name / serviceType
    if (
      tTypeUpper.includes(`(${targetInitCode.toUpperCase()})`) ||
      (targetInitName &&
        new RegExp(`(^|\\s)${escapeRegex(norm(targetInitName))}(\\s|$)`).test(tTypeNorm)) ||
      (targetServiceType &&
        new RegExp(`(^|\\s)${escapeRegex(norm(targetServiceType))}(\\s|$)`).test(tTypeNorm))
    ) {
      return 3;
    }

    // FI single initiation code family match ("New Field Investigation" / "New FI" / "FI_NEW")
    if (
      targetInitCode.toUpperCase().startsWith('FI_') &&
      /\b(new\s+fi|new\s+field\s+investigation|fi\s+new)\b/i.test(tTypeNorm)
    ) {
      return 3;
    }

    // Score 2: Canonical initiation family match (word-boundary safe)
    if (
      isTargetNew &&
      /\b(new|initial)\b/i.test(tTypeNorm) &&
      !/\b(subsequent|desktop)\b/i.test(tTypeNorm)
    ) {
      return 2;
    }
    if (isTargetSubsequent && /\b(subsequent|revisit|tranche)\b/i.test(tTypeNorm)) {
      return 2;
    }
    if (isTargetDesktop && /\b(desktop|remote)\b/i.test(tTypeNorm)) {
      return 2;
    }

    // Legacy FI row fallback only when agreement still retains legacy FI_REVISIT / Re-Verification FI row
    if (
      targetInitCode.toUpperCase().startsWith('FI_') &&
      /\b(re[\s-]*verification\s+fi|revisit)\b/i.test(tTypeNorm)
    ) {
      return 1;
    }

    return 0;
  };

  const scoredCandidates = activeTariffs
    .map((t) => {
      const chargeVal = Number(t.charge);
      if (isNaN(chargeVal) || chargeVal <= 0) return null;
      const tierScore = scoreTier(t.serviceTier);
      const typeScore = scoreType(t.serviceType);
      if (tierScore === 0 || typeScore === 0) return null;
      return { tariff: t, tierScore, typeScore };
    })
    .filter((item): item is { tariff: AgreementTariffItem; tierScore: number; typeScore: number } => item !== null)
    .sort((a, b) => {
      if (b.tierScore !== a.tierScore) return b.tierScore - a.tierScore;
      if (b.typeScore !== a.typeScore) return b.typeScore - a.typeScore;
      const dA = a.tariff.applicableFrom || '';
      const dB = b.tariff.applicableFrom || '';
      return dB.localeCompare(dA);
    });

  const matchedTariff = scoredCandidates[0]?.tariff;

  if (matchedTariff) {
    return {
      isEligible: true,
      tariffAmount: Number(matchedTariff.charge),
      matchedTariff,
      agreement,
      activeVersionNumber,
      activeVersionLabel,
      serviceTierName: cleanTierName,
      serviceTierCode: cleanTierCode,
      initiationCode: targetInitCode,
      serviceType,
      agencyName,
      agencyId: vendorId,
      availableTariffsInAgreement: activeTariffs,
    };
  }

  // Not eligible: No charge matrix found for this combination
  return {
    isEligible: false,
    reason: `No applicable agreed tariff matrix found in "${agencyName}" master agreement (${agreement.agreementId} · ${activeVersionLabel}) for Service Tier "${cleanTierName}" and Initiation Code "${displayInitLabel}". Valuation request assignment is prohibited until this rate card is configured.`,
    agreement,
    activeVersionNumber,
    activeVersionLabel,
    serviceTierName: cleanTierName,
    serviceTierCode: cleanTierCode,
    initiationCode: targetInitCode,
    serviceType,
    agencyName,
    agencyId: vendorId,
    availableTariffsInAgreement: activeTariffs,
  };
}

/**
 * Filters Service Tier Master entries to active tiers linked with the "Valuer" agency type.
 */
export function isValuerServiceTier(tier: ServiceTierMaster): boolean {
  if (!tier || tier.isActive === false) return false;
  const code = (tier.agencyTypeCode || '').trim().toUpperCase();
  const name = (tier.agencyTypeName || '').trim().toLowerCase();
  if (code) return code === 'VALUER';
  if (name) return name === 'valuer' || name.includes('valuer');
  return false;
}

/**
 * Filters Initiation Code Master entries to active codes mapped to the "Valuer" agency type.
 * Legacy Firestore records created before agencyTypeCode existed default to "Valuer"
 * (matching InitiationCodeMasterManagement), unless they match a non-Valuer seed entry.
 */
export function isValuerInitiationCode(item: InitiationCodeMaster): boolean {
  if (!item) return false;
  const isItemActive = item.status
    ? item.status.trim().toUpperCase() === 'ACTIVE'
    : item.isActive !== false;
  if (!isItemActive) return false;

  const code = (item.agencyTypeCode || (item as any).agencyType || '').trim().toUpperCase();
  const name = (item.agencyTypeName || '').trim().toLowerCase();

  if (code) {
    if (code === 'VALUER') return true;
    if (['LEGAL', 'TECHNICAL', 'RCU', 'FI'].includes(code)) return false;
    return name === 'valuer' || name.includes('valuer');
  }
  if (name) {
    return name === 'valuer' || name.includes('valuer');
  }

  // Legacy record without explicit agencyTypeCode / agencyTypeName
  const seedMatch = INITIAL_INITIATION_CODE_MASTERS.find(
    (m) =>
      (item.code && m.code.toUpperCase() === item.code.trim().toUpperCase()) ||
      (item.id && m.id === item.id)
  );
  if (seedMatch?.agencyTypeCode) {
    return seedMatch.agencyTypeCode.trim().toUpperCase() === 'VALUER';
  }
  return true;
}

/**
 * Filters Empanelled Agencies (ParentVendor) strictly to those mapped to the "Valuer" agency type.
 * Legacy Firestore vendor records without explicit agencyType default to "Valuer"
 * (matching VendorAccessManagement), after checking any linked AgencyAgreement.
 */
export function isValuerAgency(
  vendor: ParentVendor,
  agencyAgreements?: AgencyAgreement[]
): boolean {
  if (!vendor) return false;
  const code = (vendor.agencyType || (vendor as any).agencyTypeCode || '').trim().toUpperCase();
  const name = (vendor.agencyTypeName || '').trim().toLowerCase();
  if (code) {
    if (code === 'VALUER') return true;
    if (['LEGAL', 'TECHNICAL', 'RCU', 'FI'].includes(code)) return false;
    return name === 'valuer' || name.includes('valuer');
  }
  if (name) {
    return name === 'valuer' || name.includes('valuer');
  }
  if (agencyAgreements && agencyAgreements.length > 0) {
    const matchedAgreement = agencyAgreements.find(
      (a) =>
        (vendor.agreementId && a.agreementId === vendor.agreementId) ||
        (a.parentVendorId && a.parentVendorId === vendor.parentVendorId) ||
        (a.agencyName &&
          vendor.agencyName &&
          a.agencyName.trim().toLowerCase() === vendor.agencyName.trim().toLowerCase())
    );
    if (matchedAgreement) {
      const agrCode = (matchedAgreement.agencyType || '').trim().toUpperCase();
      const agrName = (matchedAgreement.agencyTypeName || '').trim().toLowerCase();
      if (agrCode) {
        if (agrCode === 'VALUER') return true;
        if (['LEGAL', 'TECHNICAL', 'RCU', 'FI'].includes(agrCode)) return false;
        return agrName === 'valuer' || agrName.includes('valuer');
      }
      if (agrName) return agrName === 'valuer' || agrName.includes('valuer');
    }
  }
  return true;
}

/**
 * Resolves the authoritative Service Branch codes mapped to an agency.
 * Prefers the linked AgencyAgreement's `serviceBranchCodes` (the canonical service-branch mapping),
 * falling back to `vendor.mappedBranchCodes` when no linked agreement defines service branches.
 */
export function getAgencyServiceBranchCodes(
  vendor: ParentVendor,
  agencyAgreements?: AgencyAgreement[]
): string[] {
  if (!vendor) return [];
  if (agencyAgreements && agencyAgreements.length > 0) {
    const matchesVendor = (a: AgencyAgreement) =>
      (vendor.agreementId && a.agreementId === vendor.agreementId) ||
      (a.parentVendorId && a.parentVendorId === vendor.parentVendorId) ||
      ((a as any).linkedVendorId && (a as any).linkedVendorId === vendor.parentVendorId) ||
      (a.agencyName &&
        vendor.agencyName &&
        a.agencyName.trim().toLowerCase() === vendor.agencyName.trim().toLowerCase());

    const activeMatch = agencyAgreements.find((a) => {
      if (!matchesVendor(a)) return false;
      const st = (a.status || '').trim().toUpperCase();
      return st !== 'EXPIRED' && st !== 'INACTIVE' && st !== 'SUSPENDED' && a.isActive !== false;
    });
    const matchedAgreement = activeMatch || agencyAgreements.find(matchesVendor);
    if (matchedAgreement && Array.isArray(matchedAgreement.serviceBranchCodes)) {
      return matchedAgreement.serviceBranchCodes
        .map((c) => (c || '').trim())
        .filter(Boolean);
    }
  }
  return Array.isArray(vendor.mappedBranchCodes)
    ? vendor.mappedBranchCodes.map((c) => (c || '').trim()).filter(Boolean)
    : [];
}

/**
 * Checks whether an agency is strictly mapped to the given Service Branch code (case-insensitive).
 */
export function isAgencyMappedToServiceBranch(
  vendor: ParentVendor,
  serviceBranchCode: string,
  agencyAgreements?: AgencyAgreement[]
): boolean {
  const target = (serviceBranchCode || '').trim().toUpperCase();
  if (!target || !vendor) return false;
  const codes = getAgencyServiceBranchCodes(vendor, agencyAgreements);
  return codes.some((c) => c.trim().toUpperCase() === target);
}

/**
 * Filters Service Tier Master entries to active tiers linked with the "FI" (Field Investigation) agency type.
 */
export function isFiServiceTier(tier: ServiceTierMaster): boolean {
  if (!tier || tier.isActive === false) return false;
  const code = (tier.agencyTypeCode || '').trim().toUpperCase();
  const name = (tier.agencyTypeName || '').trim().toLowerCase();
  if (code) return code === 'FI';
  if (name) return name.includes('field investigation') || name === 'fi';
  return false;
}

/**
 * Filters Initiation Code Master entries to active codes mapped to the "FI" (Field Investigation) agency type.
 */
export function isFiInitiationCode(item: InitiationCodeMaster): boolean {
  if (!item) return false;
  const isItemActive = item.status
    ? item.status.trim().toUpperCase() === 'ACTIVE'
    : item.isActive !== false;
  if (!isItemActive) return false;

  const code = (item.agencyTypeCode || (item as any).agencyType || '').trim().toUpperCase();
  const name = (item.agencyTypeName || '').trim().toLowerCase();
  const itemCode = (item.code || '').trim().toUpperCase();

  if (code) return code === 'FI';
  if (name) return name.includes('field investigation') || name === 'fi';
  return itemCode.startsWith('FI_');
}

/**
 * Returns the single canonical active FI Initiation Code ("FI_NEW" / "New Field Investigation")
 * applied across all FI request initiation flows without manual selection.
 */
export function getFiDefaultInitiationCode(
  customInitiationCodes?: InitiationCodeMaster[]
): { code: string; name: string; codeName: string; serviceType: string } {
  const pool = (
    customInitiationCodes && customInitiationCodes.length > 0
      ? customInitiationCodes
      : INITIAL_INITIATION_CODE_MASTERS
  ).filter(isFiInitiationCode);

  const nonRevisit = pool.filter((c) => (c.code || '').trim().toUpperCase() !== 'FI_REVISIT');
  const preferredPool = nonRevisit.length > 0 ? nonRevisit : pool;
  const matched =
    preferredPool.find(
      (c) =>
        c.code.trim().toUpperCase() === 'FI_NEW' ||
        c.name.trim().toLowerCase() === 'new field investigation'
    ) || preferredPool[0];

  const code = matched?.code || 'FI_NEW';
  const name = matched?.name || 'New Field Investigation';
  const codeName = matched?.codeName || name;
  const serviceType = matched ? resolveInitiationTariffKey(matched) || matched.serviceType || 'New FI' : 'New FI';

  return { code, name, codeName, serviceType };
}

/**
 * Returns the single unified FI Service Tier ("FIV" / "Field Investigation") for all FI requests.
 */
export function getFiDefaultTierForAddressType(
  _addressType: string,
  customTiers?: ServiceTierMaster[]
): { tierCode: string; tierName: string; standardFee: number; additionalVerificationFee: number } {
  const pool = (customTiers && customTiers.length > 0 ? customTiers : INITIAL_SERVICE_TIER_MASTERS).filter(isFiServiceTier);
  const matched =
    pool.find(
      (s) =>
        s.tierCode?.trim().toUpperCase() === 'FIV' ||
        s.tierName?.trim().toLowerCase() === 'field investigation'
    ) ||
    pool[0] ||
    INITIAL_SERVICE_TIER_MASTERS.find(isFiServiceTier);
  return {
    tierCode: matched?.tierCode || 'FIV',
    tierName: matched?.tierName || 'Field Investigation',
    standardFee: matched?.standardBaseFee || 1200,
    additionalVerificationFee: 0,
  };
}

/**
 * Calculates Field Investigation (FI) fee as a single flat Investigation Fee per mandate.
 */
export function calculateFiVerificationFee(
  baseVisitFee: number,
  verificationCount: number = 1,
  _perAdditionalVerificationFee: number = 0
): {
  baseVisitFee: number;
  verificationCount: number;
  perAdditionalVerificationFee: number;
  extraVerificationFeeTotal: number;
  totalFee: number;
} {
  const safeBase = Math.max(0, Number(baseVisitFee) || 0);
  const safeCount = Math.max(1, Math.floor(Number(verificationCount) || 1));
  return {
    baseVisitFee: safeBase,
    verificationCount: safeCount,
    perAdditionalVerificationFee: 0,
    extraVerificationFeeTotal: 0,
    totalFee: safeBase,
  };
}

/**
 * Returns active/ongoing agency assignments on a collateral (neither Cancelled nor Final Accepted).
 */
export function getOngoingAgencyAssignments(assignedVendors?: VendorAssignment[]): VendorAssignment[] {
  return (assignedVendors || []).filter((v) => {
    if (!v) return false;
    const st = (v.vendorStatus || '').trim().toUpperCase();
    const isCancelled = Boolean(v.isCancelled || st === 'CANCELLED');
    const isFinalAccepted = Boolean(
      v.isAccepted ||
        st === 'ACCEPTED' ||
        st === 'VALUATION ACCEPTED' ||
        st === 'FINAL ACCEPTED' ||
        st === 'FINAL ACCEPTANCE DONE'
    );
    return !isCancelled && !isFinalAccepted;
  });
}



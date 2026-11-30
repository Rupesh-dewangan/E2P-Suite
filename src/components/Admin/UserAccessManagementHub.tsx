import React, { useState, useEffect } from 'react';
import {
  Users,
  Building2,
  ShieldCheck,
  Sliders,
  FileCheck2,
  Layers,
  Landmark,
  HardHat,
  Lock,
  Clock,
  Sparkles,
  Radio,
  FileText,
} from 'lucide-react';
import {
  BankBranch,
  BankEmployee,
  ParentVendor,
  SlaMasterRule,
  ReasonCodeMaster,
  SourceLosSystem,
  UamAuditLog,
  UserProfile,
  StateMaster,
  RegionMaster,
  CityMaster,
  ValuationApplication,
  BillingInvoice,
  ServiceTierMaster,
  AgencyServiceTierRate,
  AgencyTypeMaster,
  AgencyAgreement,
  ExtraChargeMaster,
  InitiationCodeMaster,
  AgreementDraftChecklistMasterItem,
  AgreementTemplateMaster,
  AgreementVerificationCheckConfig,
} from '../../types';
import { EmployeeAccessManagement } from './EmployeeAccessManagement';
import { VendorAccessManagement } from './VendorAccessManagement';
import { BranchMasterManagement } from './BranchMasterManagement';
import { GeoMastersManagement } from './GeoMastersManagement';
import { RbacMatrixView } from './RbacMatrixView';
import { MastersConfigManagement } from './MastersConfigManagement';
import { ServiceTierMasterManagement } from './ServiceTierMasterManagement';
import { AgencyTypeMasterManagement } from './AgencyTypeMasterManagement';
import { ExtraChargeMasterManagement } from './ExtraChargeMasterManagement';
import { InitiationCodeMasterManagement } from './InitiationCodeMasterManagement';
import { AgreementMastersConfigView } from './AgreementMastersConfigView';
import { UamAuditTrailView } from './UamAuditTrailView';
import { AgencyRecordPurgeWindow } from './AgencyRecordPurgeWindow';
import { RbacMatrixState, hasOperationalPermission } from '../../utils/rbac';

export type UamSubmenuTab =
  | 'EMPLOYEE_UAM'
  | 'VENDOR_UAM'
  | 'BRANCH_MASTER'
  | 'REGION_MASTER'
  | 'STATE_MASTER'
  | 'CITY_MASTER'
  | 'GEO_MASTERS'
  | 'AGENCY_TYPE_MASTER'
  | 'SERVICE_TIER_MASTER'
  | 'EXTRA_CHARGE_MASTER'
  | 'INITIATION_CODE_MASTER'
  | 'AGREEMENT_VERIFICATION_APIS'
  | 'AGREEMENT_DOC_CHECKLIST'
  | 'AGREEMENT_TEMPLATES'
  | 'SLA_RULES'
  | 'REASON_CODES'
  | 'LOS_SYSTEMS'
  | 'RBAC_MATRIX'
  | 'AUDIT_LOGS'
  | 'AGENCY_RECORD_PURGE';

interface UserAccessManagementHubProps {
  currentUser: UserProfile;
  employees: BankEmployee[];
  vendors: ParentVendor[];
  branches: BankBranch[];
  applications?: ValuationApplication[];
  invoices?: BillingInvoice[];
  states?: StateMaster[];
  regions?: RegionMaster[];
  cities?: CityMaster[];
  serviceTiers?: ServiceTierMaster[];
  agencyTypes?: AgencyTypeMaster[];
  extraChargeMasters?: ExtraChargeMaster[];
  initiationCodes?: InitiationCodeMaster[];
  onAddInitiationCode?: (code: InitiationCodeMaster) => void;
  onUpdateInitiationCode?: (code: InitiationCodeMaster) => void;
  onToggleInitiationCodeStatus?: (idOrCode: string) => void;
  onDeleteInitiationCode?: (idOrCode: string) => void;
  agreements?: AgencyAgreement[];
  onSaveAgreement?: (agreement: AgencyAgreement) => void;
  onDeleteAgreement?: (agreementId: string) => void;
  onAddExtraChargeMaster?: (charge: ExtraChargeMaster) => void;
  onUpdateExtraChargeMaster?: (charge: ExtraChargeMaster) => void;
  onToggleExtraChargeMasterStatus?: (chargeId: string) => void;
  onDeleteExtraChargeMaster?: (chargeId: string) => void;
  slaRules: SlaMasterRule[];
  reasonCodes: ReasonCodeMaster[];
  losSystems: SourceLosSystem[];
  uamLogs: UamAuditLog[];
  onOpenOnboardEmployeeModal: () => void;
  onOpenOnboardVendorModal: () => void;
  onOpenAddChildModal: (parentVendorId: string) => void;
  onToggleEmployeeStatus: (employeeId: string) => void;
  onResetMfa: (employeeId: string) => void;
  onToggleVendorStatus: (parentVendorId: string) => void;
  onToggleChildStatus: (parentVendorId: string, childId: string, status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED') => void;
  onOpenEditBranchMapping: (parentVendor: ParentVendor) => void;
  onAddBranch: (newBranch: BankBranch) => void;
  onUpdateBranch: (updatedBranch: BankBranch) => void;
  onToggleBranchStatus?: (branchCode: string) => void;
  onDeleteBranch?: (branchCode: string) => void;
  onAddState?: (state: StateMaster) => void;
  onUpdateState?: (state: StateMaster) => void;
  onToggleStateStatus?: (stateCode: string) => void;
  onDeleteState?: (stateCode: string) => void;
  onAddRegion?: (region: RegionMaster) => void;
  onUpdateRegion?: (region: RegionMaster) => void;
  onToggleRegionStatus?: (regionCode: string) => void;
  onDeleteRegion?: (regionCode: string) => void;
  onAddCity?: (city: CityMaster) => void;
  onUpdateCity?: (city: CityMaster) => void;
  onToggleCityStatus?: (cityCode: string) => void;
  onDeleteCity?: (cityCode: string) => void;
  onAddAgencyType?: (type: AgencyTypeMaster) => void;
  onUpdateAgencyType?: (type: AgencyTypeMaster) => void;
  onToggleAgencyTypeStatus?: (typeCodeOrId: string) => void;
  onDeleteAgencyType?: (typeCodeOrId: string) => void;
  onUpdateAgencyTypeMapping?: (parentVendorId: string, agencyTypeCode: string) => void;
  onAddServiceTier?: (tier: ServiceTierMaster) => void;
  onUpdateServiceTier?: (tier: ServiceTierMaster) => void;
  onToggleServiceTierStatus?: (tierCodeOrId: string) => void;
  onDeleteServiceTier?: (tierCodeOrId: string) => void;
  onUpdateSlaRule?: (rule: SlaMasterRule) => void;
  onAddSlaRule?: (rule: SlaMasterRule) => void;
  onAddReasonCode?: (reason: ReasonCodeMaster) => void;
  onUpdateReasonCode?: (reason: ReasonCodeMaster) => void;
  onAddLosSystem?: (system: SourceLosSystem) => void;
  onUpdateLosSystem?: (system: SourceLosSystem) => void;
  onUpdateEmployee?: (employee: BankEmployee) => void;
  onDeleteEmployee?: (employeeId: string, reason: string, notes: string) => void;
  onDeleteApplicationRecord?: (appId: string, reason: string, notes: string) => void;
  onRemoveAgencyAssignment?: (appId: string, parentVendorId: string, reason: string, notes: string) => void;
  onDeleteChildAccount?: (parentVendorId: string, childId: string, reason: string, notes: string) => void;
  onDeleteAgency?: (parentVendorId: string, reason: string, notes: string, cascade: boolean) => void;
  onDeleteInvoiceRecord?: (invoiceId: string, reason: string, notes: string) => void;
  onUpdateVendorServiceTiers?: (parentVendorId: string, assignedTiers: string[], assignedServiceTierRates?: AgencyServiceTierRate[]) => void;
  onUpdateChildBranches?: (parentVendorId: string, childId: string, branchCodes: string[], branchNames: string[]) => void;
  onUpdateVendorEmail?: (parentVendorId: string, newEmail: string) => void;
  onUpdateVendor?: (vendor: ParentVendor) => void;
  initialTab?: UamSubmenuTab;
  initialAgencyIdForPurge?: string;
  rbacMatrix?: RbacMatrixState;
  onSavePermissions?: (matrix: Record<string, Record<string, boolean>>) => void;
  onSaveBillingPermissions?: (billingMatrix: Record<string, Record<string, boolean>>) => void;
  draftDocChecklistMaster?: AgreementDraftChecklistMasterItem[];
  onSaveDraftDocChecklistMaster?: (items: AgreementDraftChecklistMasterItem[]) => void;
  verificationCheckConfigs?: AgreementVerificationCheckConfig[];
  onSaveVerificationCheckConfigs?: (configs: AgreementVerificationCheckConfig[]) => void;
  agreementTemplates?: AgreementTemplateMaster[];
  onSaveAgreementTemplates?: (templates: AgreementTemplateMaster[]) => void;
  onNavigateToAgreementRequests?: () => void;
}

export const UserAccessManagementHub: React.FC<UserAccessManagementHubProps> = ({
  currentUser,
  employees,
  vendors,
  branches,
  applications = [],
  invoices = [],
  states,
  regions,
  cities,
  serviceTiers = [],
  agencyTypes = [],
  extraChargeMasters = [],
  initiationCodes = [],
  onAddInitiationCode = () => {},
  onUpdateInitiationCode = () => {},
  onToggleInitiationCodeStatus = () => {},
  onDeleteInitiationCode,
  onAddExtraChargeMaster = () => {},
  onUpdateExtraChargeMaster = () => {},
  onToggleExtraChargeMasterStatus = () => {},
  onDeleteExtraChargeMaster,
  slaRules,
  reasonCodes,
  losSystems,
  uamLogs,
  onOpenOnboardEmployeeModal,
  onOpenOnboardVendorModal,
  onOpenAddChildModal,
  onToggleEmployeeStatus,
  onResetMfa,
  onToggleVendorStatus,
  onToggleChildStatus,
  onOpenEditBranchMapping,
  onAddBranch,
  onUpdateBranch,
  onToggleBranchStatus,
  onDeleteBranch,
  onAddState,
  onUpdateState,
  onToggleStateStatus,
  onDeleteState,
  onAddRegion,
  onUpdateRegion,
  onToggleRegionStatus,
  onDeleteRegion,
  onAddCity,
  onUpdateCity,
  onToggleCityStatus,
  onDeleteCity,
  onAddAgencyType = () => {},
  onUpdateAgencyType = () => {},
  onToggleAgencyTypeStatus = () => {},
  onDeleteAgencyType,
  onUpdateAgencyTypeMapping,
  onAddServiceTier = () => {},
  onUpdateServiceTier = () => {},
  onToggleServiceTierStatus = () => {},
  onDeleteServiceTier,
  onUpdateSlaRule,
  onAddSlaRule,
  onAddReasonCode,
  onUpdateReasonCode,
  onAddLosSystem,
  onUpdateLosSystem,
  onUpdateEmployee,
  onDeleteEmployee,
  onDeleteApplicationRecord,
  onRemoveAgencyAssignment,
  onDeleteChildAccount,
  onDeleteAgency,
  onDeleteInvoiceRecord,
  onUpdateVendorServiceTiers,
  onUpdateChildBranches,
  onUpdateVendorEmail,
  onUpdateVendor,
  agreements = [],
  onSaveAgreement = () => {},
  onDeleteAgreement = () => {},
  initialTab = 'EMPLOYEE_UAM',
  initialAgencyIdForPurge,
  rbacMatrix,
  onSavePermissions,
  onSaveBillingPermissions,
  draftDocChecklistMaster = [],
  onSaveDraftDocChecklistMaster = () => {},
  verificationCheckConfigs = [],
  onSaveVerificationCheckConfigs = () => {},
  agreementTemplates = [],
  onSaveAgreementTemplates = () => {},
  onNavigateToAgreementRequests,
}) => {
  const [activeTab, setActiveTab] = useState<UamSubmenuTab>(initialTab);
  const [selectedPurgeAgencyId, setSelectedPurgeAgencyId] = useState<string | undefined>(
    initialAgencyIdForPurge
  );

  const canEmployeeUam = hasOperationalPermission(currentUser, 'employeeUam', rbacMatrix);
  const canVendorUam = hasOperationalPermission(currentUser, 'vendorUam', rbacMatrix);
  const canMastersConfig = hasOperationalPermission(currentUser, 'mastersConfig', rbacMatrix);

  const isTabAuthorized = (() => {
    if (activeTab === 'EMPLOYEE_UAM' || activeTab === 'RBAC_MATRIX') return canEmployeeUam;
    if (activeTab === 'VENDOR_UAM' || activeTab === 'AGENCY_RECORD_PURGE') return canVendorUam;
    return canMastersConfig;
  })();

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (initialAgencyIdForPurge) {
      setSelectedPurgeAgencyId(initialAgencyIdForPurge);
    }
  }, [initialAgencyIdForPurge]);

  if (!isTabAuthorized) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-xl mx-auto my-8 space-y-3">
        <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Access Restricted by RBAC Policy</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          Your current role (<strong>{currentUser.designation || currentUser.role}</strong>) does not have authorization to access this User Access Management or System Masters module.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tab Contents */}
      {activeTab === 'BRANCH_MASTER' && (
        <BranchMasterManagement
          branches={branches}
          vendors={vendors}
          employees={employees}
          states={states}
          regions={regions}
          cities={cities}
          onAddBranch={onAddBranch}
          onUpdateBranch={onUpdateBranch}
          onToggleBranchStatus={onToggleBranchStatus}
          onDeleteBranch={onDeleteBranch}
        />
      )}

      {(activeTab === 'REGION_MASTER' || activeTab === 'STATE_MASTER' || activeTab === 'CITY_MASTER' || activeTab === 'GEO_MASTERS') && (
        <GeoMastersManagement
          states={states || []}
          regions={regions || []}
          cities={cities || []}
          branches={branches}
          initialTab={
            activeTab === 'STATE_MASTER' ? 'STATES' : activeTab === 'CITY_MASTER' ? 'CITIES' : 'REGIONS'
          }
          onAddState={onAddState || (() => {})}
          onUpdateState={onUpdateState || (() => {})}
          onToggleStateStatus={onToggleStateStatus || (() => {})}
          onDeleteState={onDeleteState}
          onAddRegion={onAddRegion || (() => {})}
          onUpdateRegion={onUpdateRegion || (() => {})}
          onToggleRegionStatus={onToggleRegionStatus || (() => {})}
          onDeleteRegion={onDeleteRegion}
          onAddCity={onAddCity || (() => {})}
          onUpdateCity={onUpdateCity || (() => {})}
          onToggleCityStatus={onToggleCityStatus || (() => {})}
          onDeleteCity={onDeleteCity}
        />
      )}

      {activeTab === 'EMPLOYEE_UAM' && (
        <EmployeeAccessManagement
          currentUser={currentUser}
          employees={employees}
          branches={branches}
          onOpenOnboardModal={onOpenOnboardEmployeeModal}
          onToggleEmployeeStatus={onToggleEmployeeStatus}
          onResetMfa={onResetMfa}
          onUpdateEmployee={onUpdateEmployee}
          onDeleteEmployee={onDeleteEmployee}
        />
      )}

      {activeTab === 'VENDOR_UAM' && (
        <VendorAccessManagement
          vendors={vendors}
          branches={branches}
          serviceTiers={serviceTiers}
          agencyTypes={agencyTypes}
          agreements={agreements}
          onOpenOnboardModal={onOpenOnboardVendorModal}
          onOpenAddChildModal={onOpenAddChildModal}
          onToggleVendorStatus={onToggleVendorStatus}
          onToggleChildStatus={onToggleChildStatus}
          onOpenEditBranchMapping={onOpenEditBranchMapping}
          onUpdateVendorServiceTiers={onUpdateVendorServiceTiers}
          onUpdateAgencyType={onUpdateAgencyTypeMapping}
          onUpdateChildBranches={onUpdateChildBranches}
          onUpdateVendorEmail={onUpdateVendorEmail}
          onUpdateVendor={onUpdateVendor}
          onDeleteVendor={(parentVendorId) => {
            if (onDeleteAgency) {
              onDeleteAgency(parentVendorId, 'Admin Deleted', 'Deleted from Agency User ID Management grid', true);
            }
          }}
          onNavigateToRbacMatrix={() => setActiveTab('RBAC_MATRIX')}
          onOpenAgencyPurge={(agencyId) => {
            if (agencyId) setSelectedPurgeAgencyId(agencyId);
            setActiveTab('AGENCY_RECORD_PURGE');
          }}
        />
      )}

      {activeTab === 'AGENCY_RECORD_PURGE' && (
        <AgencyRecordPurgeWindow
          currentUser={currentUser}
          vendors={vendors}
          applications={applications}
          invoices={invoices}
          branches={branches}
          initialAgencyId={selectedPurgeAgencyId}
          onDeleteApplicationRecord={onDeleteApplicationRecord || (() => {})}
          onRemoveAgencyAssignment={onRemoveAgencyAssignment || (() => {})}
          onDeleteChildAccount={onDeleteChildAccount || (() => {})}
          onDeleteAgency={onDeleteAgency || (() => {})}
          onDeleteInvoiceRecord={onDeleteInvoiceRecord}
        />
      )}

      {activeTab === 'RBAC_MATRIX' && (
        <RbacMatrixView
          onSavePermissions={onSavePermissions}
          onSaveBillingPermissions={onSaveBillingPermissions}
        />
      )}

      {activeTab === 'AGENCY_TYPE_MASTER' && (
        <AgencyTypeMasterManagement
          agencyTypes={agencyTypes}
          vendors={vendors}
          onAddAgencyType={onAddAgencyType}
          onUpdateAgencyType={onUpdateAgencyType}
          onToggleAgencyTypeStatus={onToggleAgencyTypeStatus}
          onDeleteAgencyType={onDeleteAgencyType}
          onNavigateToVendorMaster={() => setActiveTab('VENDOR_UAM')}
        />
      )}

      {activeTab === 'SERVICE_TIER_MASTER' && (
        <ServiceTierMasterManagement
          serviceTiers={serviceTiers}
          agencyTypes={agencyTypes}
          vendors={vendors}
          onAddServiceTier={onAddServiceTier}
          onUpdateServiceTier={onUpdateServiceTier}
          onToggleServiceTierStatus={onToggleServiceTierStatus}
          onDeleteServiceTier={onDeleteServiceTier}
          onNavigateToVendorEmpanelment={() => setActiveTab('VENDOR_UAM')}
        />
      )}

      {activeTab === 'EXTRA_CHARGE_MASTER' && (
        <ExtraChargeMasterManagement
          extraCharges={extraChargeMasters}
          agencyTypes={agencyTypes}
          onAddExtraCharge={onAddExtraChargeMaster}
          onUpdateExtraCharge={onUpdateExtraChargeMaster}
          onToggleExtraChargeStatus={onToggleExtraChargeMasterStatus}
          onDeleteExtraCharge={onDeleteExtraChargeMaster}
          onNavigateToAgreements={() => {}}
        />
      )}

      {activeTab === 'INITIATION_CODE_MASTER' && (
        <InitiationCodeMasterManagement
          initiationCodes={initiationCodes}
          agencyTypes={agencyTypes}
          onAddInitiationCode={onAddInitiationCode}
          onUpdateInitiationCode={onUpdateInitiationCode}
          onToggleInitiationCodeStatus={onToggleInitiationCodeStatus}
          onDeleteInitiationCode={onDeleteInitiationCode}
          onNavigateToAgreements={() => {}}
        />
      )}

      {(activeTab === 'AGREEMENT_VERIFICATION_APIS' ||
        activeTab === 'AGREEMENT_DOC_CHECKLIST' ||
        activeTab === 'AGREEMENT_TEMPLATES') && (
        <AgreementMastersConfigView
          mode={
            activeTab === 'AGREEMENT_VERIFICATION_APIS'
              ? 'VERIFICATION_APIS'
              : activeTab === 'AGREEMENT_TEMPLATES'
              ? 'AGREEMENT_TEMPLATES'
              : 'DOC_CHECKLIST'
          }
          agencyTypes={agencyTypes}
          verificationCheckConfigs={verificationCheckConfigs}
          onSaveVerificationCheckConfigs={onSaveVerificationCheckConfigs}
          draftDocChecklistMaster={draftDocChecklistMaster}
          onSaveDraftDocChecklistMaster={onSaveDraftDocChecklistMaster}
          agreementTemplates={agreementTemplates}
          onSaveAgreementTemplates={onSaveAgreementTemplates}
          onNavigateToAgreementRequests={onNavigateToAgreementRequests}
        />
      )}

      {activeTab === 'SLA_RULES' && (
        <MastersConfigManagement
          slaRules={slaRules}
          reasonCodes={reasonCodes}
          losSystems={losSystems}
          defaultSection="sla_rules"
          onUpdateSlaRule={onUpdateSlaRule}
          onAddSlaRule={onAddSlaRule}
          onAddReasonCode={onAddReasonCode}
          onUpdateReasonCode={onUpdateReasonCode}
          onAddLosSystem={onAddLosSystem}
          onUpdateLosSystem={onUpdateLosSystem}
        />
      )}

      {activeTab === 'REASON_CODES' && (
        <MastersConfigManagement
          slaRules={slaRules}
          reasonCodes={reasonCodes}
          losSystems={losSystems}
          defaultSection="reason_codes"
          onUpdateSlaRule={onUpdateSlaRule}
          onAddSlaRule={onAddSlaRule}
          onAddReasonCode={onAddReasonCode}
          onUpdateReasonCode={onUpdateReasonCode}
          onAddLosSystem={onAddLosSystem}
          onUpdateLosSystem={onUpdateLosSystem}
        />
      )}

      {activeTab === 'LOS_SYSTEMS' && (
        <MastersConfigManagement
          slaRules={slaRules}
          reasonCodes={reasonCodes}
          losSystems={losSystems}
          defaultSection="los_adapters"
          onUpdateSlaRule={onUpdateSlaRule}
          onAddSlaRule={onAddSlaRule}
          onAddReasonCode={onAddReasonCode}
          onUpdateReasonCode={onUpdateReasonCode}
          onAddLosSystem={onAddLosSystem}
          onUpdateLosSystem={onUpdateLosSystem}
        />
      )}

      {activeTab === 'AUDIT_LOGS' && <UamAuditTrailView logs={uamLogs} />}
    </div>
  );
};


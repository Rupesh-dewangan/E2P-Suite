import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/Dashboard/DashboardView';
import { ValuationListView } from './components/ValuationProcess/ValuationListView';
import { ApplicationDetailView } from './components/ValuationProcess/ApplicationDetailView';
import { CreateValuationModal } from './components/Modals/CreateValuationModal';
import { RaiseQueryModal } from './components/Modals/RaiseQueryModal';
import { UploadDocModal } from './components/Modals/UploadDocModal';
import { ShareAdditionalDocModal } from './components/Modals/ShareAdditionalDocModal';
import { DocumentPreviewModal } from './components/Modals/DocumentPreviewModal';
import { LoginView } from './components/Auth/LoginView';
import { VendorPortalView } from './components/Vendor/VendorPortalView';
import { VendorActionModal } from './components/Vendor/VendorActionModal';
import { VendorCaseDetailModal } from './components/Vendor/VendorCaseDetailModal';
import { SubmitValuationPage } from './components/Vendor/SubmitValuationPage';
import { UserAccessManagementHub, UamSubmenuTab } from './components/Admin/UserAccessManagementHub';
import { AgencyAgreementManagement } from './components/Admin/AgencyAgreementManagement';
import { AgencyAgreementWorkflowView } from './components/Admin/AgencyAgreementWorkflowView';
import { BillingManagementHub, UnbilledChargeSaveEntry } from './components/Billing/BillingManagementHub';
import { OnboardVendorModal } from './components/Modals/OnboardVendorModal';
import { OnboardEmployeeModal } from './components/Modals/OnboardEmployeeModal';
import { AddChildValuerModal } from './components/Modals/AddChildValuerModal';
import { EditBranchMappingModal } from './components/Modals/EditBranchMappingModal';
import { EditValuationRecordModal } from './components/Modals/EditValuationRecordModal';
import { EditCollateralModal } from './components/Modals/EditCollateralModal';
import { AddAnotherCollateralModal } from './components/Modals/AddAnotherCollateralModal';
import { WorkflowManualModal } from './components/Modals/WorkflowManualModal';
import { QuickRequestTrackerModal } from './components/Modals/QuickRequestTrackerModal';
import { AgencyRequestJourneyModal } from './components/Modals/AgencyRequestJourneyModal';
import { INITIAL_AGENCY_AGREEMENTS, INITIAL_EXTRA_CHARGE_MASTERS, deriveAgreementStatus } from './data/agreementData';
import {
  INITIAL_AGREEMENT_TEMPLATES,
  INITIAL_AGREEMENT_WORKFLOWS,
  INITIAL_DRAFT_DOC_CHECKLIST_MASTER,
  INITIAL_VERIFICATION_CHECK_CONFIGS,
  createLifecycleWorkflowRequestFromAgreement,
} from './data/agreementWorkflowData';
import { buildNextChargeMatrixVersion } from './utils/tariffHelpers';
import {
  generateUniqueCaseReferenceNumber,
  generateUniqueCollateralNumber,
} from './utils/collateralHelpers';
import {
  INITIAL_APPLICATIONS,
  INITIAL_EMPANELLED_VENDORS,
  INITIAL_BANK_EMPLOYEES,
  INITIAL_SLA_MASTER_RULES,
  INITIAL_REASON_CODES,
  INITIAL_UAM_AUDIT_LOGS,
  INITIAL_BILLING_INVOICES,
  SOURCE_LOS_SYSTEMS,
  DEMO_USERS,
  BANK_BRANCHES,
  INITIAL_STATE_MASTERS,
  INITIAL_REGION_MASTERS,
  INITIAL_CITY_MASTERS,
  INITIAL_AGENCY_TYPE_MASTERS,
  INITIAL_INITIATION_CODE_MASTERS,
} from './data/mockData';
import {
  ValuationApplication,
  WorkflowStage,
  ApplicationDocument,
  Priority,
  UserProfile,
  ParentVendor,
  VendorAssignment,
  VendorChildAccount,
  ValuationReportAssessment,
  BankEmployee,
  BankBranch,
  BillingInvoice,
  BillingInvoiceExtraCharge,
  SlaMasterRule,
  ReasonCodeMaster,
  SourceLosSystem,
  UamAuditLog,
  QueryThread,
  StateMaster,
  RegionMaster,
  CityMaster,
  LosApplicationStatus,
  PreviousInitiationRecord,
  PreviousInitiationVendorSummary,
  CollateralEntry,
  AuditLogItem,
  ServiceTierMaster,
  AgencyServiceTierRate,
  AgencyTypeMaster,
  AgencyAgreement,
  AgencyAgreementWorkflowRequest,
  AgreementDraftChecklistMasterItem,
  AgreementTemplateMaster,
  AgreementVerificationCheckConfig,
  ExtraChargeMaster,
  InitiationCodeMaster,
  RequestReopenHistory,
  ReportVersion,
  SlaEventHistory,
} from './types';
import {
  INITIAL_REQUEST_REOPEN_HISTORY,
  INITIAL_REPORT_VERSIONS,
  INITIAL_SLA_EVENT_HISTORY,
  generateReopenId,
  getVersionLabelForCycle,
  generateReportVersionId,
  generateSlaEventId,
} from './data/reopenVersioningData';
import {
  initializeDatabaseIfEmpty,
  resetDatabase,
  subscribeApplications,
  subscribeInvoices,
  subscribeVendors,
  subscribeEmployees,
  subscribeBranches,
  subscribeAgreements,
  subscribeAgreementWorkflows,
  subscribeMasters,
  syncApplicationDoc,
  deleteApplicationDoc,
  syncInvoiceDoc,
  deleteInvoiceDoc,
  syncVendorDoc,
  deleteVendorDoc,
  syncAgreementDoc,
  deleteAgreementDoc,
  syncAgreementWorkflowDoc,
  deleteAgreementWorkflowDoc,
  ensureAgreementWorkflowsSeeded,
  syncEmployeeDoc,
  deleteEmployeeDoc,
  syncBranchDoc,
  deleteBranchDoc,
  syncMasterDoc,
} from './lib/firebase';
import {
  matchVendorTariffRate,
  INITIAL_SERVICE_TIER_MASTERS,
  checkVendorAgreementTariffEligibility,
  getFiDefaultTierForAddressType,
} from './utils/tariffHelpers';
import {
  isActionPermittedForServiceBranch,
  isActionPermittedForFiServiceBranch,
} from './utils/branchAccess';
import { Lock, X, FileText } from 'lucide-react';
import {
  isAgencyRequestClosed,
  deduplicateVendorAssignments,
  isAssignmentCancelled,
  isAssignmentClosed,
  isAssignmentWip,
  isAssignmentFinalAccepted,
  getAssignmentRequestId,
  normalizeValuationRequestId,
  normalizeValuationApplicationRequestIds,
} from './utils/statusHelpers';
import {
  RBAC_UPDATED_EVENT,
  RbacMatrixState,
  BillingRbacMatrixState,
  loadRbacMatrix,
  loadBillingRbacMatrix,
  hasOperationalPermission,
  hasBillingPermission,
  isVendorProfile,
} from './utils/rbac';
import {
  generateStandardInvoiceNumber,
  formatBillingCycleLabel,
  normalizeLegacyInvoiceRecord,
} from './utils/invoiceNumber';
import {
  FiApplication,
  FiAssignment,
  FiBorrower,
  FiBorrowerAddress,
  FiReportAssessment,
  FiReportVersion,
  FiVerificationUnit,
} from './types';
import { INITIAL_FI_APPLICATIONS } from './data/fiMockData';
import {
  isFiVendorUser,
  deriveFiApplicationStage,
  normalizeFiApplicationRequestIds,
} from './utils/fiStatusHelpers';
import { generateUniqueApplicationId } from './utils/collateralHelpers';
import {
  buildFiApplicationFromValuation,
  buildValuationApplicationFromFi,
  stripAutoSyncedValuationFiAddresses,
} from './utils/crossModuleSync';
import { FiProcessListView } from './components/FieldInvestigation/FiProcessListView';
import { FiApplicationDetailView } from './components/FieldInvestigation/FiApplicationDetailView';
import { CreateFiRequestModal } from './components/FieldInvestigation/CreateFiRequestModal';
import { FiAgencyPortalView } from './components/FieldInvestigation/FiAgencyPortalView';
import { SubmitFiReportPage } from './components/FieldInvestigation/SubmitFiReportPage';
import {
  subscribeFiApplications,
  syncFiApplicationDoc,
  deleteFiApplicationDoc,
  ensureFiApplicationsSeeded,
  ensureUnifiedFiMigration,
  ensureFiReferenceDataSeeded,
} from './lib/firebase';

export default function App() {
  // Authentication & Persona state
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(DEMO_USERS[0]); // Default to Bank Admin (Rupesh Raipur) with full modify/remove access
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(true);

  // Navigation state
  const [currentMenu, setCurrentMenu] = useState<'dashboard' | 'valuation_process' | 'fi_process' | 'agency_agreements' | 'uam_management' | 'billing_hub'>('dashboard');
  const [currentUamSubmenu, setCurrentUamSubmenu] = useState<UamSubmenuTab>('EMPLOYEE_UAM');
  const [currentBillingSubmenu, setCurrentBillingSubmenu] = useState<'UNBILLED' | 'INVOICES'>('INVOICES');
  const [currentAgreementSubmenu, setCurrentAgreementSubmenu] = useState<'EXECUTION_WORKFLOW' | 'AGREEMENTS_LIST'>('EXECUTION_WORKFLOW');
  const [activeWorkflowRequestIdToOpen, setActiveWorkflowRequestIdToOpen] = useState<string | null>(null);
  const [billingInitialStatusFilter, setBillingInitialStatusFilter] = useState<string>('ALL');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [selectedFiAppId, setSelectedFiAppId] = useState<string | null>(null);
  const [billingAppDetailModal, setBillingAppDetailModal] = useState<{
    appId: string;
    domain: 'VALUATION' | 'FI';
    collateralId?: string;
  } | null>(null);
  const [selectedScope, setSelectedScope] = useState<string>('ALL');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [listInitialFilter, setListInitialFilter] = useState<string>('all');
  const [vendorQueueInitialFilter, setVendorQueueInitialFilter] = useState<string>('ALL');
  const [vendorNavResetKey, setVendorNavResetKey] = useState<number>(0);

  // Live RBAC Matrix State (Operational & Vendor Billing)
  const [rbacMatrix, setRbacMatrix] = useState<RbacMatrixState>(() => loadRbacMatrix());
  const [billingRbacMatrix, setBillingRbacMatrix] = useState<BillingRbacMatrixState>(() =>
    loadBillingRbacMatrix()
  );

  useEffect(() => {
    const handleRbacUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<{ matrix?: RbacMatrixState; billingMatrix?: BillingRbacMatrixState }>).detail;
      setRbacMatrix(detail?.matrix || loadRbacMatrix());
      setBillingRbacMatrix(detail?.billingMatrix || loadBillingRbacMatrix());
    };
    window.addEventListener(RBAC_UPDATED_EVENT, handleRbacUpdated);
    return () => window.removeEventListener(RBAC_UPDATED_EVENT, handleRbacUpdated);
  }, []);

  // Live Database Sync State
  const [isLiveDbConnected, setIsLiveDbConnected] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Application database & Governance in state
  const [applications, setApplications] = useState<ValuationApplication[]>(INITIAL_APPLICATIONS);
  const [fiApplications, setFiApplications] = useState<FiApplication[]>(() => {
    const saved = localStorage.getItem('mybank_fi_applications');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (
          Array.isArray(parsed) &&
          parsed.length > 0 &&
          !parsed.some((a: FiApplication) => a.id?.startsWith('FI-APP-')) &&
          parsed.every((a: FiApplication) => Array.isArray(a.verificationUnits))
        ) {
          return parsed.map((a: FiApplication) => {
            const norm = normalizeFiApplicationRequestIds(a).app;
            return stripAutoSyncedValuationFiAddresses(norm).app;
          });
        }
      } catch (e) {}
    }
    try {
      localStorage.setItem('mybank_fi_applications', JSON.stringify(INITIAL_FI_APPLICATIONS));
    } catch (e) {}
    return INITIAL_FI_APPLICATIONS;
  });
  const [parentVendors, setParentVendors] = useState<ParentVendor[]>(() => {
    const saved = localStorage.getItem('mybank_vendors');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const existingIds = new Set(parsed.map((v: ParentVendor) => v.parentVendorId));
          const missingFiVendors = INITIAL_EMPANELLED_VENDORS.filter(
            (v) => v.agencyType === 'FI' && !existingIds.has(v.parentVendorId)
          );
          if (missingFiVendors.length > 0 && localStorage.getItem('mybank_fi_ref_merged') !== 'true') {
            return [...parsed, ...missingFiVendors];
          }
          return parsed;
        }
      } catch (e) {}
    }
    return INITIAL_EMPANELLED_VENDORS;
  });
  const [bankEmployees, setBankEmployees] = useState<BankEmployee[]>(() => {
    const saved = localStorage.getItem('mybank_employees');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return INITIAL_BANK_EMPLOYEES;
  });
  const [branches, setBranches] = useState<BankBranch[]>(() => {
    const saved = localStorage.getItem('mybank_branches');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return BANK_BRANCHES;
  });
  const [states, setStates] = useState<StateMaster[]>(() => {
    const saved = localStorage.getItem('mybank_state_masters');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return INITIAL_STATE_MASTERS;
  });
  const [regions, setRegions] = useState<RegionMaster[]>(() => {
    const saved = localStorage.getItem('mybank_region_masters');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return INITIAL_REGION_MASTERS;
  });
  const [cities, setCities] = useState<CityMaster[]>(() => {
    const saved = localStorage.getItem('mybank_city_masters');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return INITIAL_CITY_MASTERS;
  });
  const [agencyTypes, setAgencyTypes] = useState<AgencyTypeMaster[]>(() => {
    const saved = localStorage.getItem('mybank_agency_type_masters');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingCodes = new Set(parsed.map((t: AgencyTypeMaster) => t.typeCode));
          const missing = INITIAL_AGENCY_TYPE_MASTERS.filter((t) => !existingCodes.has(t.typeCode));
          return missing.length > 0 ? [...parsed, ...missing] : parsed;
        }
      } catch (e) {}
    }
    return INITIAL_AGENCY_TYPE_MASTERS;
  });
  const [serviceTiers, setServiceTiers] = useState<ServiceTierMaster[]>(() => {
    const saved = localStorage.getItem('mybank_service_tier_masters');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((p) => p.id || p.tierCode));
          const missing = INITIAL_SERVICE_TIER_MASTERS.filter((m) => !existingIds.has(m.id) && !existingIds.has(m.tierCode));
          return [...parsed, ...missing];
        }
      } catch (e) {}
    }
    return INITIAL_SERVICE_TIER_MASTERS;
  });
  const [invoices, setInvoices] = useState<BillingInvoice[]>(INITIAL_BILLING_INVOICES);
  const parentVendorsRef = React.useRef<ParentVendor[]>(parentVendors);
  parentVendorsRef.current = parentVendors;
  const [slaRules, setSlaRules] = useState<SlaMasterRule[]>(() => {
    const saved = localStorage.getItem('mybank_sla_rules');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return INITIAL_SLA_MASTER_RULES;
  });
  const [reasonCodes, setReasonCodes] = useState<ReasonCodeMaster[]>(() => {
    const saved = localStorage.getItem('mybank_reason_codes');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return INITIAL_REASON_CODES;
  });
  const [losSystems, setLosSystems] = useState<SourceLosSystem[]>(() => {
    const saved = localStorage.getItem('mybank_los_systems');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return SOURCE_LOS_SYSTEMS;
  });
  const [uamLogs, setUamLogs] = useState<UamAuditLog[]>(INITIAL_UAM_AUDIT_LOGS);
  const [agencyAgreements, setAgencyAgreements] = useState<AgencyAgreement[]>(() => {
    const saved = localStorage.getItem('mybank_agency_agreements');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((a): a is AgencyAgreement => Boolean(a && a.agreementId));
          const existingAgrIds = new Set(valid.map((a) => a.agreementId));
          const missingFiAgr = INITIAL_AGENCY_AGREEMENTS.filter(
            (a) => a.agreementId.includes('-FI-') && !existingAgrIds.has(a.agreementId)
          );
          if (missingFiAgr.length > 0 && localStorage.getItem('mybank_fi_ref_merged') !== 'true') {
            try {
              localStorage.setItem('mybank_fi_ref_merged', 'true');
            } catch (e) {}
            return [...valid, ...missingFiAgr];
          }
          return valid;
        }
      } catch (e) {
        // ignore
      }
    }
    return INITIAL_AGENCY_AGREEMENTS;
  });

  const [agreementWorkflows, setAgreementWorkflows] = useState<AgencyAgreementWorkflowRequest[]>(() => {
    const saved = localStorage.getItem('mybank_agreement_workflows');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((r): r is AgencyAgreementWorkflowRequest => Boolean(r && r.requestId));
        }
      } catch (e) {
        // ignore
      }
    }
    return INITIAL_AGREEMENT_WORKFLOWS;
  });

  const [draftDocChecklistMaster, setDraftDocChecklistMaster] = useState<
    AgreementDraftChecklistMasterItem[]
  >(() => {
    const saved = localStorage.getItem('mybank_agreement_draft_doc_checklist');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        // ignore
      }
    }
    return INITIAL_DRAFT_DOC_CHECKLIST_MASTER;
  });

  const [verificationCheckConfigs, setVerificationCheckConfigs] = useState<
    AgreementVerificationCheckConfig[]
  >(() => {
    const saved = localStorage.getItem('mybank_agreement_verification_config');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        // ignore
      }
    }
    return INITIAL_VERIFICATION_CHECK_CONFIGS;
  });

  const [agreementTemplates, setAgreementTemplates] = useState<AgreementTemplateMaster[]>(() => {
    const saved = localStorage.getItem('mybank_agreement_templates_master');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        // ignore
      }
    }
    return INITIAL_AGREEMENT_TEMPLATES;
  });

  const [extraChargeMasters, setExtraChargeMasters] = useState<ExtraChargeMaster[]>(() => {
    const saved = localStorage.getItem('mybank_extra_charge_masters');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingCodes = new Set(parsed.map((p) => p.id || p.chargeCode));
          const missing = INITIAL_EXTRA_CHARGE_MASTERS.filter((m) => !existingCodes.has(m.id) && !existingCodes.has(m.chargeCode));
          return [...parsed, ...missing];
        }
      } catch (e) {
        // ignore
      }
    }
    return INITIAL_EXTRA_CHARGE_MASTERS;
  });

  const [initiationCodes, setInitiationCodes] = useState<InitiationCodeMaster[]>(() => {
    const saved = localStorage.getItem('mybank_initiation_code_masters');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingCodes = new Set(parsed.map((p) => p.id || p.code));
          const missing = INITIAL_INITIATION_CODE_MASTERS.filter((m) => !existingCodes.has(m.id) && !existingCodes.has(m.code));
          return [...parsed, ...missing];
        }
      } catch (e) {
        // ignore
      }
    }
    return INITIAL_INITIATION_CODE_MASTERS;
  });

  const handleAddInitiationCode = (newCode: InitiationCodeMaster) => {
    setInitiationCodes((prev) => {
      const updated = [...prev, newCode];
      try {
        localStorage.setItem('mybank_initiation_code_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('initiationCodeMasters', updated).catch(() => {});
      return updated;
    });
  };

  const handleUpdateInitiationCode = (updatedCode: InitiationCodeMaster) => {
    setInitiationCodes((prev) => {
      const updated = prev.map((c) =>
        c.id === updatedCode.id || c.code === updatedCode.code ? updatedCode : c
      );
      try {
        localStorage.setItem('mybank_initiation_code_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('initiationCodeMasters', updated).catch(() => {});
      return updated;
    });
  };

  const handleToggleInitiationCodeStatus = (idOrCode: string) => {
    setInitiationCodes((prev) => {
      const updated = prev.map((c) => {
        if (c.id === idOrCode || c.code === idOrCode) {
          const nextActive = c.status === 'ACTIVE' || c.isActive === true ? false : true;
          return {
            ...c,
            isActive: nextActive,
            status: (nextActive ? 'ACTIVE' : 'INACTIVE') as 'ACTIVE' | 'INACTIVE',
          };
        }
        return c;
      });
      try {
        localStorage.setItem('mybank_initiation_code_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('initiationCodeMasters', updated).catch(() => {});
      return updated;
    });
  };

  const handleDeleteInitiationCode = (idOrCode: string) => {
    setInitiationCodes((prev) => {
      const updated = prev.filter((c) => c.id !== idOrCode && c.code !== idOrCode);
      try {
        localStorage.setItem('mybank_initiation_code_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('initiationCodeMasters', updated).catch(() => {});
      return updated;
    });
  };

  // Database Tables: Request_Reopen_History, Report_Version, SLA_Event_History
  const [reopenHistoryList, setReopenHistoryList] = useState<RequestReopenHistory[]>(() => {
    try {
      const saved = localStorage.getItem('mybank_reopen_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item: RequestReopenHistory) => ({
            ...item,
            requestId: item.requestId
              ? normalizeValuationRequestId(item.requestId, item.applicationId, item.collateralId, 0)
              : item.requestId,
          }));
        }
      }
    } catch (e) {}
    return INITIAL_REQUEST_REOPEN_HISTORY;
  });

  const [reportVersionsList, setReportVersionsList] = useState<ReportVersion[]>(() => {
    try {
      const saved = localStorage.getItem('mybank_report_versions');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item: ReportVersion) => ({
            ...item,
            requestId: item.requestId
              ? normalizeValuationRequestId(item.requestId, item.applicationId, item.collateralId, 0)
              : item.requestId,
          }));
        }
      }
    } catch (e) {}
    return INITIAL_REPORT_VERSIONS;
  });

  const [slaEventsList, setSlaEventsList] = useState<SlaEventHistory[]>(() => {
    try {
      const saved = localStorage.getItem('mybank_sla_events');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item: SlaEventHistory) => ({
            ...item,
            requestId: item.requestId
              ? normalizeValuationRequestId(item.requestId, item.applicationId, undefined, 0)
              : item.requestId,
          }));
        }
      }
    } catch (e) {}
    return INITIAL_SLA_EVENT_HISTORY;
  });

  useEffect(() => {
    try {
      localStorage.setItem('mybank_reopen_history', JSON.stringify(reopenHistoryList));
    } catch (e) {}
  }, [reopenHistoryList]);

  useEffect(() => {
    try {
      localStorage.setItem('mybank_report_versions', JSON.stringify(reportVersionsList));
    } catch (e) {}
  }, [reportVersionsList]);

  useEffect(() => {
    try {
      localStorage.setItem('mybank_sla_events', JSON.stringify(slaEventsList));
    } catch (e) {}
  }, [slaEventsList]);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [queryModalAppId, setQueryModalAppId] = useState<string | null>(null);
  const [queryModalDefaultVendorId, setQueryModalDefaultVendorId] = useState<string | undefined>(undefined);
  const [uploadModalAppId, setUploadModalAppId] = useState<string | null>(null);
  const [uploadModalCollateralId, setUploadModalCollateralId] = useState<string | undefined>(undefined);
  const [shareAdditionalDocAppId, setShareAdditionalDocAppId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<ApplicationDocument | null>(null);
  const [addCollateralAppId, setAddCollateralAppId] = useState<string | null>(null);
  const [isWorkflowManualOpen, setIsWorkflowManualOpen] = useState(false);
  const [isQuickTrackerOpen, setIsQuickTrackerOpen] = useState(false);
  const [globalJourneyTarget, setGlobalJourneyTarget] = useState<{
    assignment: VendorAssignment;
    application: ValuationApplication;
    collateral?: CollateralEntry;
  } | null>(null);

  // UAM Modals state
  const [isOnboardVendorModalOpen, setIsOnboardVendorModalOpen] = useState(false);
  const [isOnboardEmployeeModalOpen, setIsOnboardEmployeeModalOpen] = useState(false);
  const [addChildParentVendorId, setAddChildParentVendorId] = useState<string | null>(null);
  const [editBranchParentVendor, setEditBranchParentVendor] = useState<ParentVendor | null>(null);

  // Vendor Action Modal
  const [vendorActionTarget, setVendorActionTarget] = useState<{
    app: ValuationApplication;
    actionType: 'ACKNOWLEDGE' | 'SCHEDULE_INSPECTION' | 'SUBMIT_VALUATION';
    assignmentId?: string;
    collateralId?: string;
  } | null>(null);

  // Field Investigation (FI) Modals & Agency Submission Target
  const [isCreateFiModalOpen, setIsCreateFiModalOpen] = useState(false);
  const [preselectedFiAppId, setPreselectedFiAppId] = useState<string | null>(null);
  const [fiReportTarget, setFiReportTarget] = useState<{
    app: FiApplication;
    borrower: FiBorrower;
    address: FiBorrowerAddress;
    assignment: FiAssignment;
    unit?: FiVerificationUnit;
  } | null>(null);
  const [fiVendorSelectedAppId, setFiVendorSelectedAppId] = useState<string | null>(null);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Admin record modification modal state
  const [editingApplication, setEditingApplication] = useState<ValuationApplication | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Live Database Subscriptions & Seed on Mount
  useEffect(() => {
    let unsubs: Array<() => void> = [];

    const setupLiveDb = () => {
      setIsSyncing(true);

      // 1. Subscribe to Applications immediately
      const unsubApps = subscribeApplications(
        (liveApps) => {
          const appsToSync: ValuationApplication[] = [];

          const sanitizedApps = liveApps.map((rawApp) => {
            const normalizedResult = normalizeValuationApplicationRequestIds(rawApp);
            const app = normalizedResult.app;
            let appModified = normalizedResult.modified;
            let currentApp = app;

            if (app.id === 'APP-100039') {
              let modified = false;
              const updatedVendors = (app.assignedVendors || []).map((v) => {
                if (
                  v.requestId === 'VAL-100039-C01-02' ||
                  v.requestId === 'REQ-FRESH-100039-C001-02' ||
                  v.assignmentId === 'ASG-100039-02'
                ) {
                  if (v.vendorStatus !== 'Cancelled' || !(v as any).isCancelled) {
                    modified = true;
                  }
                  return {
                    ...v,
                    vendorStatus: 'Cancelled' as const,
                    isCancelled: true,
                    cancellationReason: 'Cancelled by Credit Operations',
                  };
                }
                return v;
              });

              const updatedColList = (app.collateralsList || []).map((col) => ({
                ...col,
                assignedVendors: (col.assignedVendors || []).map((v) => {
                  if (
                    v.requestId === 'VAL-100039-C01-02' ||
                    v.requestId === 'REQ-FRESH-100039-C001-02' ||
                    v.assignmentId === 'ASG-100039-02'
                  ) {
                    if (v.vendorStatus !== 'Cancelled' || !(v as any).isCancelled) {
                      modified = true;
                    }
                    return {
                      ...v,
                      vendorStatus: 'Cancelled' as const,
                      isCancelled: true,
                      cancellationReason: 'Cancelled by Credit Operations',
                    };
                  }
                  return v;
                }),
              }));

              currentApp = {
                ...app,
                losStatus: app.losStatus || 'WIP',
                requestType: app.requestType || 'FRESH',
                serviceCategory: app.serviceCategory || 'RESIDENTIAL',
                serviceTierCode: app.serviceTierCode || '',
                serviceTierName: app.serviceTierName || '',
                assignedVendors: updatedVendors,
                collateralsList: updatedColList,
              };
              if (modified) appModified = true;
            }

            // Universal sanitization:
            // 1. Clean out any reopen queries so reopen is never treated as a query trail
            const cleanedQueries = (currentApp.queries || []).filter(
              (q) => !q.id.startsWith('QRY-REOPEN') && !q.subject?.includes('[Reopened]')
            );
            if (cleanedQueries.length !== (currentApp.queries || []).length) {
              appModified = true;
            }

            // 2. Ensure reopened requests are properly maintained, while submitted revisions remain marked as Report Submitted and resolved
            const sanitizeVendor = (v: VendorAssignment): VendorAssignment => {
              const reqId = (v.requestId || '').trim();
              const asgId = (v.assignmentId || '').trim();

              const hasSubmittedRevisedAudit = (currentApp.auditLogs || []).some(
                (l) =>
                  l.action?.toLowerCase().includes('revised valuation report submitted') ||
                  l.action?.toLowerCase().includes('all valuation reports submitted') ||
                  (l.action?.toLowerCase().includes('report submitted') && !l.action?.toLowerCase().includes('reopen'))
              );

              const isAlreadySubmittedOrAccepted =
                v.vendorStatus === 'Report Submitted' ||
                v.vendorStatus === 'Accepted' ||
                v.vendorStatus === 'Valuation Accepted' ||
                v.revisionStatus === 'Submitted' ||
                Boolean((v as any).reopenResolved) ||
                (Boolean(v.reportSubmittedDate) && !v.isReopened && v.revisionStatus !== 'Reopened') ||
                hasSubmittedRevisedAudit;

              // If report is already submitted or accepted, ensure it stays in Submitted/Accepted and NOT actively reopened:
              if (isAlreadySubmittedOrAccepted) {
                const needsFix =
                  v.isReopened ||
                  v.vendorStatus === 'In Progress' ||
                  v.vendorStatus === 'Reopened' ||
                  v.revisionStatus === 'Reopened' ||
                  !(v as any).reopenResolved ||
                  !v.reportSubmittedDate;

                if (needsFix) {
                  appModified = true;
                  return {
                    ...v,
                    vendorStatus:
                      v.vendorStatus === 'Accepted' || v.vendorStatus === 'Valuation Accepted'
                        ? v.vendorStatus
                        : ('Report Submitted' as const),
                    isReopened: false,
                    revisionStatus: 'Submitted' as const,
                    reopenResolved: true,
                    reportSubmittedDate: v.reportSubmittedDate || new Date().toISOString().split('T')[0],
                    reopenDetails: v.reopenDetails,
                  };
                }
                return v;
              }

              const isReq100040 =
                reqId === 'VAL-100040-C01-01' ||
                reqId === 'REQ-100040-5396' ||
                asgId.includes('100040-5396') ||
                reqId.includes('100040-5396') ||
                (currentApp.id.includes('100040') &&
                  (currentApp.auditLogs || []).some(
                    (l) => l.action?.toLowerCase().includes('reopen') || l.details?.toLowerCase().includes('reopen')
                  ));

              const isReopenedCase =
                isReq100040 ||
                Boolean(v.isReopened) ||
                v.revisionStatus === 'Reopened' ||
                v.vendorStatus === 'Reopened' ||
                v.vendorStatus === 'Revision Requested' ||
                (v.vendorStatus === 'In Progress' && Boolean(v.reopenDetails));

              // If it is an active reopened case that has NOT yet had a revised report submitted:
              if (isReopenedCase && !(v as any).reopenResolved && v.revisionStatus !== 'Submitted') {
                const needsHeal =
                  v.vendorStatus !== 'In Progress' ||
                  !v.isReopened ||
                  v.revisionStatus !== 'Reopened' ||
                  v.isAccepted ||
                  v.isValuationAccepted ||
                  Boolean(v.reportSubmittedDate);

                if (needsHeal) {
                  appModified = true;
                  return {
                    ...v,
                    vendorStatus: 'In Progress' as const,
                    isReopened: true,
                    revisionStatus: 'Reopened' as const,
                    revisionRequested: true,
                    reopenResolved: false,
                    isAccepted: false,
                    isValuationAccepted: false,
                    reportSubmittedDate: undefined,
                    reopenDetails: v.reopenDetails || {
                      reopenedAt: v.reopenedAt || new Date().toLocaleString('en-IN'),
                      reopenedBy: v.reopenedBy || 'Credit Risk Approver',
                      reasonCategory: v.revisionReasonCategory || 'General Technical Reconsideration',
                      remarks: v.revisionRemarks || 'Reopened for valuer reconsideration and revised report submission.',
                    },
                  };
                }
                return v;
              }

              return v;
            };

            const sanitizedAssignedVendors = (currentApp.assignedVendors || []).map(sanitizeVendor);
            const sanitizedVendor = currentApp.vendor ? sanitizeVendor(currentApp.vendor) : undefined;
            const hasAnyActiveReopenedVendor =
              sanitizedAssignedVendors.some(
                (v) => (v.isReopened || v.revisionStatus === 'Reopened') && !isAgencyRequestClosed(v)
              ) ||
              Boolean(
                (sanitizedVendor?.isReopened || sanitizedVendor?.revisionStatus === 'Reopened') &&
                  sanitizedVendor &&
                  !isAgencyRequestClosed(sanitizedVendor)
              );

            const sanitizedCollateralsList = (currentApp.collateralsList || []).map((col) => {
              const colVendors = (col.assignedVendors || []).map(sanitizeVendor);
              const colActiveVendors = colVendors.filter(
                (v) => v.vendorStatus !== 'Cancelled' && !(v as any).isCancelled
              );
              const isColAllClosed =
                colActiveVendors.length > 0 &&
                colActiveVendors.every(isAgencyRequestClosed);
              const colHasReopened = colActiveVendors.some(
                (v) => (v.isReopened || v.revisionStatus === 'Reopened') && !isAgencyRequestClosed(v)
              );

              const colStatus = isColAllClosed
                ? 'Report Submitted'
                : colHasReopened
                ? 'Pending Agency Reports'
                : col.status;

              return {
                ...col,
                status: colStatus,
                valuationStatus: colStatus,
                assignedVendors: colVendors,
              };
            });

            const allActiveCollaterals = sanitizedCollateralsList.filter(
              (c) => !c.isCancelled && c.status !== 'CANCELLED'
            );
            const allActiveAppVendors = (
              allActiveCollaterals.length > 0
                ? allActiveCollaterals.flatMap((c) => c.assignedVendors || [])
                : sanitizedAssignedVendors
            ).filter((v) => v.vendorStatus !== 'Cancelled' && !(v as any).isCancelled);

            const allAgenciesSubmittedAcrossApp =
              allActiveAppVendors.length > 0 &&
              allActiveAppVendors.every(isAgencyRequestClosed);

            const hasAnyAccepted = allActiveAppVendors.some(isAssignmentFinalAccepted);

            const derivedStage: WorkflowStage = allAgenciesSubmittedAcrossApp
              ? hasAnyAccepted
                ? 'ACCEPTED'
                : 'REPORT_SUBMITTED'
              : hasAnyActiveReopenedVendor
              ? 'ASSIGNED_TO_VENDOR'
              : currentApp.currentStage;

            const derivedStatus = allAgenciesSubmittedAcrossApp
              ? hasAnyAccepted
                ? 'Accepted'
                : 'Report Submitted'
              : hasAnyActiveReopenedVendor
              ? 'In Progress'
              : currentApp.status;

            if (currentApp.currentStage !== derivedStage || currentApp.status !== derivedStatus) {
              appModified = true;
            }

            const finalSanitizedApp: ValuationApplication = {
              ...currentApp,
              currentStage: derivedStage,
              status: derivedStatus,
              stage: derivedStatus,
              queries: cleanedQueries,
              vendor: sanitizedVendor || currentApp.vendor,
              assignedVendors: sanitizedAssignedVendors,
              collateralsList: sanitizedCollateralsList,
              collaterals: sanitizedCollateralsList.length > 0 ? sanitizedCollateralsList : currentApp.collaterals,
            };

            if (appModified) {
              appsToSync.push(finalSanitizedApp);
            }
            return finalSanitizedApp;
          });

          const finalApps = sanitizedApps;
          setApplications(finalApps);
          setIsLiveDbConnected(true);
          setIsSyncing(false);

          if (appsToSync.length > 0) {
            appsToSync.forEach((docToSync) => {
              syncApplicationDoc(docToSync).catch(() => {});
            });
          }
        },
        (err) => {
          if ((err as any)?.code !== 'unavailable') {
            console.error('Applications subscription error:', err);
          }
        }
      );
      unsubs.push(unsubApps);

      // 1.5 Subscribe to Field Investigation (FI) Applications
      const unsubFiApps = subscribeFiApplications(
        (liveFiApps) => {
          if (Array.isArray(liveFiApps) && liveFiApps.length > 0) {
            const fiDocsToSync: FiApplication[] = [];
            const normalizedFiApps = liveFiApps.map((fiApp) => {
              const res = normalizeFiApplicationRequestIds(fiApp);
              const cleaned = stripAutoSyncedValuationFiAddresses(res.app);
              if (res.modified || cleaned.modified) {
                fiDocsToSync.push(cleaned.app);
              }
              return cleaned.app;
            });
            setFiApplications(normalizedFiApps);
            try {
              localStorage.setItem('mybank_fi_applications', JSON.stringify(normalizedFiApps));
            } catch (e) {}
            if (fiDocsToSync.length > 0) {
              fiDocsToSync.forEach((fiDoc) => {
                syncFiApplicationDoc(fiDoc).catch(() => {});
              });
            }
          }
        },
        (err) => {
          if ((err as any)?.code !== 'unavailable') {
            console.error('FI Applications subscription error:', err);
          }
        }
      );
      unsubs.push(unsubFiApps);

      // 2. Subscribe to Invoices
      const unsubInvoices = subscribeInvoices(
        (liveInvoices) => {
          const invoicesToSync: BillingInvoice[] = [];
          const standardized = liveInvoices.map((inv, idx) => {
            const nextInv = normalizeLegacyInvoiceRecord(inv, parentVendorsRef.current, idx);
            if (nextInv !== inv) {
              invoicesToSync.push(nextInv);
            }
            return nextInv;
          });
          setInvoices(standardized);
          if (invoicesToSync.length > 0) {
            invoicesToSync.forEach((invDoc) => {
              syncInvoiceDoc(invDoc).catch(() => {});
            });
          }
        },
        (err) => {
          if ((err as any)?.code !== 'unavailable') {
            console.error('Invoices subscription error:', err);
          }
        }
      );
      unsubs.push(unsubInvoices);

      // 3. Subscribe to Vendors
      const unsubVendors = subscribeVendors(
        (liveVendors) => {
          const seen = new Set<string>();
          const uniqueVendors = liveVendors.filter((v) => {
            const id = v.parentVendorId;
            if (!id || seen.has(id)) return false;
            seen.add(id);
            return true;
          });
          setParentVendors(uniqueVendors);
          try {
            localStorage.setItem('mybank_vendors', JSON.stringify(uniqueVendors));
          } catch (e) {}
        },
        (err) => {
          if ((err as any)?.code !== 'unavailable') {
            console.error('Vendors subscription error:', err);
          }
        }
      );
      unsubs.push(unsubVendors);

      // 4. Subscribe to Employees
      const unsubEmployees = subscribeEmployees(
        (liveEmployees) => {
          setBankEmployees(liveEmployees);
          try {
            localStorage.setItem('mybank_bank_employees', JSON.stringify(liveEmployees));
          } catch (e) {}
        },
        (err) => {
          if ((err as any)?.code !== 'unavailable') {
            console.error('Employees subscription error:', err);
          }
        }
      );
      unsubs.push(unsubEmployees);

      // 5. Subscribe to Branches
      const unsubBranches = subscribeBranches(
        (liveBranches) => {
          setBranches(liveBranches);
          try {
            localStorage.setItem('mybank_branches', JSON.stringify(liveBranches));
          } catch (e) {}
        },
        (err) => {
          if ((err as any)?.code !== 'unavailable') {
            console.error('Branches subscription error:', err);
          }
        }
      );
      unsubs.push(unsubBranches);

      // 5.5. Subscribe to Agreements Collection (Canonical Source of Truth)
      const unsubAgreements = subscribeAgreements(
        (liveAgreements) => {
          const valid = (liveAgreements || []).filter((a) => Boolean(a && a.agreementId));
          setAgencyAgreements(valid);
          try {
            localStorage.setItem('mybank_agency_agreements', JSON.stringify(valid));
          } catch (e) {}
        },
        (err) => {
          if ((err as any)?.code !== 'unavailable') {
            console.error('Agreements subscription error:', err);
          }
        }
      );
      unsubs.push(unsubAgreements);

      // 5.6. Subscribe to Agency Agreement Execution Workflows Collection
      const unsubAgreementWorkflows = subscribeAgreementWorkflows(
        (liveWorkflows) => {
          if (Array.isArray(liveWorkflows) && liveWorkflows.length > 0) {
            const valid = liveWorkflows.filter((r) => Boolean(r && r.requestId));
            setAgreementWorkflows(valid);
            try {
              localStorage.setItem('mybank_agreement_workflows', JSON.stringify(valid));
            } catch (e) {}
          }
        },
        (err) => {
          if ((err as any)?.code !== 'unavailable') {
            console.error('Agreement workflows subscription error:', err);
          }
        }
      );
      unsubs.push(unsubAgreementWorkflows);

      // 6. Subscribe to Masters
      const unsubMasters = subscribeMasters(
        (mastersData) => {
          const extractList = <T,>(docData: any): T[] | undefined => {
            if (!docData) return undefined;
            if (Array.isArray(docData.list)) return docData.list;
            if (Array.isArray(docData.data?.list)) return docData.data.list;
            if (Array.isArray(docData.data)) return docData.data;
            if (Array.isArray(docData)) return docData;
            return undefined;
          };

          const sla = extractList<SlaMasterRule>(mastersData.slaRules);
          if (sla !== undefined) {
            setSlaRules(sla);
            try { localStorage.setItem('mybank_sla_rules', JSON.stringify(sla)); } catch (e) {}
          }

          const rc = extractList<ReasonCodeMaster>(mastersData.reasonCodes);
          if (rc !== undefined) {
            setReasonCodes(rc);
            try { localStorage.setItem('mybank_reason_codes', JSON.stringify(rc)); } catch (e) {}
          }

          const los = extractList<SourceLosSystem>(mastersData.losSystems);
          if (los !== undefined) {
            setLosSystems(los);
            try { localStorage.setItem('mybank_los_systems', JSON.stringify(los)); } catch (e) {}
          }

          const uam = extractList<UamAuditLog>(mastersData.uamLogs);
          if (uam !== undefined) setUamLogs(uam);

          const agr = extractList<AgencyAgreement>(mastersData.agencyAgreements);
          if (agr !== undefined) {
            const validAgreements = agr.filter((a): a is AgencyAgreement => Boolean(a && a.agreementId));
            setAgencyAgreements(validAgreements);
            try {
              localStorage.setItem('mybank_agency_agreements', JSON.stringify(validAgreements));
            } catch (e) {}
          }

          const extra = extractList<ExtraChargeMaster>(mastersData.extraChargeMasters);
          if (extra !== undefined) {
            setExtraChargeMasters(extra);
            try {
              localStorage.setItem('mybank_extra_charge_masters', JSON.stringify(extra));
            } catch (e) {}
          }

          const initCodes = extractList<InitiationCodeMaster>(mastersData.initiationCodeMasters);
          if (initCodes !== undefined) {
            setInitiationCodes(initCodes);
            try {
              localStorage.setItem('mybank_initiation_code_masters', JSON.stringify(initCodes));
            } catch (e) {}
          }

          const st = extractList<ServiceTierMaster>(mastersData.serviceTierMasters);
          if (st !== undefined) {
            setServiceTiers(st);
            try {
              localStorage.setItem('mybank_service_tier_masters', JSON.stringify(st));
            } catch (e) {}
          }

          const at = extractList<AgencyTypeMaster>(mastersData.agencyTypeMasters);
          if (at !== undefined) {
            setAgencyTypes(at);
            try {
              localStorage.setItem('mybank_agency_type_masters', JSON.stringify(at));
            } catch (e) {}
          }

          const statesList = extractList<StateMaster>(mastersData.stateMasters);
          if (statesList !== undefined) {
            setStates(statesList);
            try {
              localStorage.setItem('mybank_state_masters', JSON.stringify(statesList));
            } catch (e) {}
          }

          const regionsList = extractList<RegionMaster>(mastersData.regionMasters);
          if (regionsList !== undefined) {
            setRegions(regionsList);
            try {
              localStorage.setItem('mybank_region_masters', JSON.stringify(regionsList));
            } catch (e) {}
          }

          const citiesList = extractList<CityMaster>(mastersData.cityMasters);
          if (citiesList !== undefined) {
            setCities(citiesList);
            try {
              localStorage.setItem('mybank_city_masters', JSON.stringify(citiesList));
            } catch (e) {}
          }

          const draftChecklist = extractList<AgreementDraftChecklistMasterItem>(
            mastersData.agreementDraftDocChecklist
          );
          if (draftChecklist !== undefined && draftChecklist.length > 0) {
            setDraftDocChecklistMaster(draftChecklist);
            try {
              localStorage.setItem(
                'mybank_agreement_draft_doc_checklist',
                JSON.stringify(draftChecklist)
              );
            } catch (e) {}
          }

          const verificationCfg = extractList<AgreementVerificationCheckConfig>(
            mastersData.agreementVerificationConfig
          );
          if (verificationCfg !== undefined && verificationCfg.length > 0) {
            setVerificationCheckConfigs(verificationCfg);
            try {
              localStorage.setItem(
                'mybank_agreement_verification_config',
                JSON.stringify(verificationCfg)
              );
            } catch (e) {}
          }

          // Branch masters are canonically subscribed via subscribeBranches on the /branches collection
        },
        (err) => {
          if ((err as any)?.code !== 'unavailable') {
            console.error('Masters subscription error:', err);
          }
        }
      );
      unsubs.push(unsubMasters);

      // Check and seed initial data in background without blocking active subscriptions
      initializeDatabaseIfEmpty({
        applications: INITIAL_APPLICATIONS,
        vendors: parentVendors,
        agreements: agencyAgreements.length > 0 ? agencyAgreements : INITIAL_AGENCY_AGREEMENTS,
        employees: bankEmployees,
        branches: branches,
        invoices: INITIAL_BILLING_INVOICES,
        slaRules: slaRules,
        reasonCodes: reasonCodes,
        losSystems: losSystems,
        uamLogs: uamLogs,
        stateMasters: states,
        regionMasters: regions,
        cityMasters: cities,
        serviceTierMasters: serviceTiers,
        agencyTypeMasters: agencyTypes,
        initiationCodeMasters: initiationCodes,
        extraChargeMasters: extraChargeMasters,
      })
        .then(() => {
          setIsSyncing(false);
        })
        .catch((err) => {
          if ((err as any)?.code !== 'unavailable') {
            console.warn('Initial seed background notice:', err);
          }
          setIsSyncing(false);
        });

      // Seed Field Investigation (FI) sample cases, unified Application ID migration, and FI reference masters/vendors
      ensureFiApplicationsSeeded(INITIAL_FI_APPLICATIONS)
        .then(() => ensureUnifiedFiMigration(INITIAL_FI_APPLICATIONS))
        .catch(() => {});
      ensureFiReferenceDataSeeded({
        fiVendors: INITIAL_EMPANELLED_VENDORS.filter((v) => v.agencyType === 'FI'),
        fiAgreements: INITIAL_AGENCY_AGREEMENTS.filter((a) => a.agreementId.includes('-FI-')),
        allAgencyTypes: INITIAL_AGENCY_TYPE_MASTERS,
        allServiceTiers: INITIAL_SERVICE_TIER_MASTERS,
        allInitiationCodes: INITIAL_INITIATION_CODE_MASTERS,
      }).catch(() => {});
      ensureAgreementWorkflowsSeeded(INITIAL_AGREEMENT_WORKFLOWS).catch(() => {});
    };

    setupLiveDb();

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, []);

  // Active Session Security: If logged-in user is a vendor and their agency was deleted, terminate session immediately
  useEffect(() => {
    if (currentUser?.userType === 'VENDOR_USER' && currentUser?.parentVendorId) {
      const vendorStillExists = parentVendors.some(
        (v) => v.parentVendorId === currentUser.parentVendorId
      );
      if (!vendorStillExists && isLiveDbConnected) {
        const fallbackAdmin = bankEmployees.find((e) => e.role === 'BANK_ADMIN');
        if (fallbackAdmin) {
          setCurrentUser({
            id: `USR-${fallbackAdmin.employeeId}`,
            employeeId: fallbackAdmin.employeeId,
            name: fallbackAdmin.name,
            email: fallbackAdmin.email,
            role: fallbackAdmin.role,
            userType: 'BANK_USER',
            designation: fallbackAdmin.designation,
            department: fallbackAdmin.department,
            avatarInitials: 'BA',
            mfaVerified: true,
          });
        } else {
          setCurrentUser(DEMO_USERS[0]);
        }
        showToast(`Active session terminated: Agency ${currentUser.parentVendorId} has been deleted from bank records.`);
      }
    }
  }, [parentVendors, currentUser, isLiveDbConnected, bankEmployees]);

  const selectedApplication = applications.find(
    (a) => a.id === selectedAppId || a.applicationNumber === selectedAppId
  );
  const selectedFiApplication = fiApplications.find(
    (a) =>
      a.id === selectedFiAppId ||
      a.applicationId === selectedFiAppId ||
      (a as any).applicationNumber === selectedFiAppId
  );
  const modalValApplication =
    billingAppDetailModal?.domain === 'VALUATION'
      ? applications.find(
          (a) =>
            a.id === billingAppDetailModal.appId ||
            a.applicationNumber === billingAppDetailModal.appId
        ) || null
      : null;
  const modalFiApplication =
    billingAppDetailModal?.domain === 'FI'
      ? fiApplications.find(
          (a) =>
            a.id === billingAppDetailModal.appId ||
            a.applicationId === billingAppDetailModal.appId ||
            (a as any).applicationNumber === billingAppDetailModal.appId
        ) || null
      : null;

  // Auth Handlers
  const handleLogin = (user: UserProfile) => {
    setCurrentUser(user);
    setIsLoggedIn(true);
    setSelectedAppId(null);
    setSelectedFiAppId(null);
    setFiReportTarget(null);
    setVendorQueueInitialFilter('ALL');
    const isAgency = isVendorProfile(user);
    const isFiAgencyLogin = isFiVendorUser(user, parentVendors);
    const canDash = hasOperationalPermission(user, 'dashboard', rbacMatrix);
    const canQueue = hasOperationalPermission(user, 'valuationProcess', rbacMatrix);
    const canFiQueue = hasOperationalPermission(user, 'fiProcess', rbacMatrix);
    const canAgreements = hasOperationalPermission(user, 'agencyAgreements', rbacMatrix);
    const canGenInv = isAgency && hasBillingPermission(user, 'generateInvoice', billingRbacMatrix);
    const canViewInv = isAgency
      ? hasBillingPermission(user, 'viewInvoices', billingRbacMatrix)
      : user.role !== 'VIEW_ONLY';

    if (isAgency) {
      if (isFiAgencyLogin) {
        if (canFiQueue) {
          setCurrentMenu('fi_process');
        } else if (canDash) {
          setCurrentMenu('dashboard');
        } else if (canGenInv || canViewInv) {
          setCurrentMenu('billing_hub');
          setCurrentBillingSubmenu(canGenInv ? 'UNBILLED' : 'INVOICES');
        } else {
          setCurrentMenu('dashboard');
        }
      } else if (canQueue) {
        setCurrentMenu('valuation_process');
      } else if (canDash) {
        setCurrentMenu('dashboard');
      } else if (canGenInv || canViewInv) {
        setCurrentMenu('billing_hub');
        setCurrentBillingSubmenu(canGenInv ? 'UNBILLED' : 'INVOICES');
      } else if (canAgreements) {
        setCurrentMenu('agency_agreements');
      } else {
        setCurrentMenu('dashboard');
      }
      if (!(canGenInv || canViewInv)) {
        setCurrentBillingSubmenu('INVOICES');
      } else if (canGenInv) {
        setCurrentBillingSubmenu('UNBILLED');
      } else {
        setCurrentBillingSubmenu('INVOICES');
      }
    } else {
      if (canDash) {
        setCurrentMenu('dashboard');
      } else if (canQueue) {
        setCurrentMenu('valuation_process');
      } else if (canFiQueue) {
        setCurrentMenu('fi_process');
      } else if (canViewInv) {
        setCurrentMenu('billing_hub');
      } else if (canAgreements) {
        setCurrentMenu('agency_agreements');
      } else {
        setCurrentMenu('dashboard');
      }
      setCurrentBillingSubmenu('INVOICES');
    }
    showToast(`Logged in as ${user.name} (${user.designation})`);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setSelectedAppId(null);
    setSelectedFiAppId(null);
    setFiReportTarget(null);
    showToast('Signed out successfully.');
  };

  // Navigation handlers
  const handleSelectMenu = (
    menu: 'dashboard' | 'valuation_process' | 'fi_process' | 'agency_agreements' | 'uam_management' | 'billing_hub',
    submenu?: UamSubmenuTab | 'UNBILLED' | 'INVOICES' | 'EXECUTION_WORKFLOW' | 'AGREEMENTS_LIST'
  ) => {
    const isAgencyUser = isVendorProfile(currentUser);
    if (menu === 'dashboard' && !hasOperationalPermission(currentUser, 'dashboard', rbacMatrix)) {
      showToast('Access Restricted: Dashboard is not authorized for your current role.');
      return;
    }
    if (menu === 'valuation_process' && !hasOperationalPermission(currentUser, 'valuationProcess', rbacMatrix)) {
      showToast('Access Restricted: Valuation Queue / Process is not authorized for your current role.');
      return;
    }
    if (menu === 'fi_process' && !hasOperationalPermission(currentUser, 'fiProcess', rbacMatrix)) {
      showToast('Access Restricted: Field Investigation (FI) Process is not authorized for your current role.');
      return;
    }
    if (menu === 'agency_agreements' && !hasOperationalPermission(currentUser, 'agencyAgreements', rbacMatrix)) {
      showToast('Access Restricted: Agency Agreements module is restricted for your current role.');
      return;
    }
    if (menu === 'uam_management') {
      const canEmp = !isAgencyUser && hasOperationalPermission(currentUser, 'employeeUam', rbacMatrix);
      const canVen = !isAgencyUser && hasOperationalPermission(currentUser, 'vendorUam', rbacMatrix);
      const canMst = !isAgencyUser && hasOperationalPermission(currentUser, 'mastersConfig', rbacMatrix);
      if (!canEmp && !canVen && !canMst) {
        showToast('Access Restricted: User Access Management & Masters are restricted for your role.');
        return;
      }
      if (
        submenu &&
        submenu !== 'UNBILLED' &&
        submenu !== 'INVOICES' &&
        submenu !== 'EXECUTION_WORKFLOW' &&
        submenu !== 'AGREEMENTS_LIST'
      ) {
        const sub = submenu as UamSubmenuTab;
        if ((sub === 'EMPLOYEE_UAM' || sub === 'RBAC_MATRIX') && !canEmp) {
          showToast('Access Restricted: Bank Employee UAM & RBAC Matrix are restricted for your role.');
          return;
        }
        if ((sub === 'VENDOR_UAM' || sub === 'AGENCY_RECORD_PURGE') && !canVen) {
          showToast('Access Restricted: Vendor Agency UAM is restricted for your role.');
          return;
        }
        if (
          sub !== 'EMPLOYEE_UAM' &&
          sub !== 'RBAC_MATRIX' &&
          sub !== 'VENDOR_UAM' &&
          sub !== 'AGENCY_RECORD_PURGE' &&
          !canMst
        ) {
          showToast('Access Restricted: System Masters Configuration is restricted for your role.');
          return;
        }
      }
    }
    if (menu === 'billing_hub') {
      const canViewInv = isAgencyUser
        ? hasBillingPermission(currentUser, 'viewInvoices', billingRbacMatrix)
        : currentUser?.role !== 'VIEW_ONLY';
      const canGenInv = isAgencyUser
        ? hasBillingPermission(currentUser, 'generateInvoice', billingRbacMatrix)
        : false;
      if (!canViewInv && !canGenInv) {
        showToast('Access Restricted: Billing & Invoices module is restricted for your current role.');
        return;
      }
    }

    setCurrentMenu(menu);
    setVendorActionTarget(null);
    setFiReportTarget(null);
    setVendorNavResetKey((k) => k + 1);
    if (menu === 'valuation_process') {
      setVendorQueueInitialFilter('ALL');
    }
    if (
      menu === 'uam_management' &&
      submenu &&
      submenu !== 'UNBILLED' &&
      submenu !== 'INVOICES' &&
      submenu !== 'EXECUTION_WORKFLOW' &&
      submenu !== 'AGREEMENTS_LIST'
    ) {
      setCurrentUamSubmenu(submenu as UamSubmenuTab);
    }
    if (menu === 'agency_agreements') {
      if (submenu === 'EXECUTION_WORKFLOW' || submenu === 'AGREEMENTS_LIST') {
        setCurrentAgreementSubmenu(submenu);
      }
    }
    if (menu === 'billing_hub') {
      setBillingInitialStatusFilter('ALL');
      const canViewInv = isAgencyUser
        ? hasBillingPermission(currentUser, 'viewInvoices', billingRbacMatrix)
        : currentUser?.role !== 'VIEW_ONLY';
      const canGenInv = isAgencyUser
        ? hasBillingPermission(currentUser, 'generateInvoice', billingRbacMatrix)
        : false;
      if (submenu === 'UNBILLED') {
        setCurrentBillingSubmenu(canGenInv ? 'UNBILLED' : 'INVOICES');
      } else if (submenu === 'INVOICES') {
        setCurrentBillingSubmenu(canViewInv ? 'INVOICES' : 'UNBILLED');
      } else {
        setCurrentBillingSubmenu(isAgencyUser && canGenInv ? 'UNBILLED' : 'INVOICES');
      }
    }
    setSelectedAppId(null);
    setSelectedFiAppId(null);
  };

  const handleNavigateFromDashboardToList = (filter: string = 'all') => {
    setListInitialFilter(filter);
    setCurrentMenu('valuation_process');
    setSelectedAppId(null);
    setSelectedFiAppId(null);
  };

  const handleNavigateFromVendorDashboard = (stageFilter: string = 'ALL') => {
    setVendorQueueInitialFilter(stageFilter);
    setCurrentMenu('valuation_process');
    setSelectedAppId(null);
    setSelectedFiAppId(null);
  };

  const handleNavigateFromVendorBilling = (
    tab: 'UNBILLED' | 'INVOICES',
    statusFilter: string = 'ALL'
  ) => {
    setCurrentBillingSubmenu(tab);
    setBillingInitialStatusFilter(statusFilter);
    setCurrentMenu('billing_hub');
    setSelectedAppId(null);
    setSelectedFiAppId(null);
  };

  const handleOpenApplication = (appId: string, domain?: 'VALUATION' | 'FI') => {
    const cleanId = (appId || '').trim();
    if (!cleanId) return;
    if (domain === 'FI' || cleanId.toUpperCase().startsWith('FI-APP-')) {
      const matchedFi = fiApplications.find(
        (f) =>
          f.id.toUpperCase() === cleanId.toUpperCase() ||
          (f.applicationId || '').toUpperCase() === cleanId.toUpperCase() ||
          ((f as any).applicationNumber || '').toUpperCase() === cleanId.toUpperCase()
      );
      setSelectedFiAppId(matchedFi ? matchedFi.id : cleanId);
      setSelectedAppId(null);
      setCurrentMenu('fi_process');
      return;
    }
    const matchedVal = applications.find(
      (a) =>
        a.id.toUpperCase() === cleanId.toUpperCase() ||
        (a.applicationNumber || '').toUpperCase() === cleanId.toUpperCase() ||
        (a.losReferenceId || '').toUpperCase() === cleanId.toUpperCase()
    );
    setSelectedAppId(matchedVal ? matchedVal.id : cleanId);
    setSelectedFiAppId(null);
    setCurrentMenu('valuation_process');
  };

  const handleOpenApplicationInModal = (
    appId: string,
    domain: 'VALUATION' | 'FI' = 'VALUATION',
    collateralId?: string
  ) => {
    const cleanId = (appId || '').trim();
    if (!cleanId) return;
    const upper = cleanId.toUpperCase();

    const findFi = () =>
      fiApplications.find(
        (f) =>
          f.id.toUpperCase() === upper ||
          (f.applicationId || '').toUpperCase() === upper ||
          ((f as any).applicationNumber || '').toUpperCase() === upper
      );

    const findVal = () =>
      applications.find(
        (a) =>
          a.id.toUpperCase() === upper ||
          (a.applicationNumber || '').toUpperCase() === upper ||
          (a.losReferenceId || '').toUpperCase() === upper
      );

    if (domain === 'FI' || upper.startsWith('FI-APP-')) {
      const fiMatch = findFi();
      if (fiMatch) {
        setBillingAppDetailModal({ appId: fiMatch.id, domain: 'FI', collateralId });
        return;
      }
      const valFallback = findVal();
      if (valFallback) {
        setBillingAppDetailModal({ appId: valFallback.id, domain: 'VALUATION', collateralId });
        return;
      }
    } else {
      const valMatch = findVal();
      if (valMatch) {
        setBillingAppDetailModal({ appId: valMatch.id, domain: 'VALUATION', collateralId });
        return;
      }
      const fiFallback = findFi();
      if (fiFallback) {
        setBillingAppDetailModal({ appId: fiFallback.id, domain: 'FI', collateralId });
        return;
      }
    }

    showToast(`Application ${cleanId} was not found in active records.`);
  };

  // Field Investigation (FI) Workflow Handlers
  const persistFiApplicationsList = (updatedList: FiApplication[]) => {
    try {
      localStorage.setItem('mybank_fi_applications', JSON.stringify(updatedList));
    } catch (e) {}
  };

  const handleOpenCreateFiModal = (appId?: string) => {
    if (!hasOperationalPermission(currentUser, 'createFiRequest', rbacMatrix)) {
      showToast('Access Restricted: Your current role cannot initiate FI requests.');
      return;
    }
    setPreselectedFiAppId(appId || null);
    setIsCreateFiModalOpen(true);
  };

  const handleCreateFiApplication = (newApp: FiApplication) => {
    setFiApplications((prev) => {
      const exists = prev.some((a) => a.id === newApp.id);
      const updated = exists
        ? prev.map((a) => (a.id === newApp.id ? newApp : a))
        : [newApp, ...prev];
      persistFiApplicationsList(updated);
      return updated;
    });
    syncFiApplicationDoc(newApp);

    const hasValuationPair = applications.some((a) => a.id === newApp.id);
    if (!hasValuationPair) {
      const companionVal = buildValuationApplicationFromFi(
        newApp,
        applications,
        currentUser?.name || 'Bank Operations'
      );
      setApplications((prev) =>
        prev.some((a) => a.id === companionVal.id) ? prev : [companionVal, ...prev]
      );
      syncApplicationDoc(companionVal);
    }

    setIsCreateFiModalOpen(false);
    setPreselectedFiAppId(null);
    setSelectedFiAppId(newApp.id);
    setSelectedAppId(null);
    setCurrentMenu('fi_process');
    showToast(
      hasValuationPair
        ? `Field Investigation case ${newApp.id} created.`
        : `Application ${newApp.id} created for FI and staged for Valuation initiation.`
    );
  };

  const handleSimulateLosFiInbound = () => {
    if (!hasOperationalPermission(currentUser, 'createFiRequest', rbacMatrix)) {
      showToast('Access Restricted: Your current role cannot initiate FI requests.');
      return;
    }
    const randNum = Math.floor(10000 + Math.random() * 90000);
    const matchedValApp = applications.find(
      (v) => !v.isRevoked && !fiApplications.some((f) => f.id === v.id)
    );
    const appId = matchedValApp
      ? matchedValApp.id
      : generateUniqueApplicationId(applications, fiApplications);
    const loanAppNo = matchedValApp?.loan.loanAppNo || `LOS-HL-2026-${randNum}`;
    const branchCode = matchedValApp?.branchCode || 'BLR-HSR';
    const branchName = matchedValApp?.branchName || 'Bengaluru - HSR Layout';
    const branchCity = matchedValApp?.loan.branchCity || matchedValApp?.customer.city || 'Bengaluru';
    const primaryName = matchedValApp?.customer.name || 'Karthik Subramanian';
    const primaryPhone = matchedValApp?.customer.mobile || '+91 98450 61234';
    const primaryAddress =
      matchedValApp?.customer.address || 'Flat 302, Greenview Terrace, 14th Cross, HSR Layout Sector 2';
    const primaryPin = matchedValApp?.collateral.pinCode || '560102';
    const primaryState = matchedValApp?.collateral.state || 'Karnataka';
    const nowStr = new Date().toLocaleString();
    const fiTier = getFiDefaultTierForAddressType('RESIDENCE', serviceTiers);

    const simulatedFiApp: FiApplication = {
      id: appId,
      applicationId: appId,
      caseReferenceNumber: matchedValApp?.caseReferenceNumber || `LOS-FI-CRN-${randNum}`,
      loanAppNo,
      loanProduct: matchedValApp?.loan.loanProduct || 'Home Loan - Retail',
      loanAmount: matchedValApp?.loan.requestedAmount || 9500000,
      branchCode,
      branchName,
      branchCity,
      serviceBranchCode: matchedValApp?.serviceBranchCode || branchCode,
      serviceBranchName: matchedValApp?.serviceBranchName || branchName,
      isCrossBranchService: Boolean(
        matchedValApp?.isCrossBranchService ||
          (matchedValApp?.serviceBranchCode && matchedValApp.serviceBranchCode !== branchCode)
      ),
      serviceBranchRoutingReason: matchedValApp?.serviceBranchRoutingReason,
      sourcingOfficer: matchedValApp?.loan.sourcingOfficer || 'LOS-API-Gateway',
      sourcingOfficerContact: matchedValApp?.loan.sourcingOfficerContact || '+91 98450 12345',
      losStatus: 'WIP',
      intakeSource: 'LOS_API',
      sourceLosSystem: 'FinnOne Neo Retail',
      losSyncedAt: nowStr,
      priority: matchedValApp?.priority || 'MEDIUM',
      createdAt: nowStr,
      lastUpdatedAt: nowStr,
      currentStage: 'FI_INITIATED',
      slaStatus: 'WITHIN_SLA',
      verificationUnits: [
        {
          unitId: 'UNIT-001',
          addressType: 'RESIDENCE',
          serviceTierCode: fiTier.tierCode,
          serviceTierName: fiTier.tierName,
          addressLine: primaryAddress,
          city: branchCity,
          state: primaryState,
          pinCode: primaryPin,
          serviceBranchCode: branchCode,
          serviceBranchName: branchName,
          linkedBorrowers: [
            {
              borrowerId: 'BOR-001',
              borrowerName: primaryName,
              borrowerRole: 'PRIMARY_APPLICANT',
              phone: primaryPhone,
              addressId: 'ADDR-001',
              addressType: 'RESIDENCE',
            },
          ],
          verificationCount: 1,
          assignments: [],
        },
        {
          unitId: 'UNIT-002',
          addressType: 'OFFICE',
          serviceTierCode: fiTier.tierCode,
          serviceTierName: fiTier.tierName,
          addressLine: 'Tower B, 5th Floor, Ecospace Business Park, Outer Ring Road',
          city: branchCity,
          state: primaryState,
          pinCode: primaryPin,
          serviceBranchCode: branchCode,
          serviceBranchName: branchName,
          linkedBorrowers: [
            {
              borrowerId: 'BOR-001',
              borrowerName: primaryName,
              borrowerRole: 'PRIMARY_APPLICANT',
              phone: primaryPhone,
              addressId: 'ADDR-002',
              addressType: 'OFFICE',
            },
          ],
          verificationCount: 1,
          assignments: [],
        },
        {
          unitId: 'UNIT-003',
          addressType: 'RESIDENCE',
          serviceTierCode: fiTier.tierCode,
          serviceTierName: fiTier.tierName,
          addressLine: primaryAddress,
          city: branchCity,
          state: primaryState,
          pinCode: primaryPin,
          serviceBranchCode: branchCode,
          serviceBranchName: branchName,
          linkedBorrowers: [
            {
              borrowerId: 'BOR-002',
              borrowerName: `Spouse / Co-Applicant (${primaryName.split(' ')[0]})`,
              borrowerRole: 'CO_APPLICANT',
              phone: '+91 98450 61235',
              addressId: 'ADDR-003',
              addressType: 'RESIDENCE',
            },
          ],
          verificationCount: 1,
          assignments: [],
        },
        {
          unitId: 'UNIT-004',
          addressType: 'RESIDENCE',
          serviceTierCode: fiTier.tierCode,
          serviceTierName: fiTier.tierName,
          addressLine: 'No. 48, 2nd Main Road, Defence Colony, Indiranagar',
          city: branchCity,
          state: primaryState,
          pinCode: primaryPin,
          serviceBranchCode: branchCode,
          serviceBranchName: branchName,
          linkedBorrowers: [
            {
              borrowerId: 'BOR-003',
              borrowerName: 'Rajeshwar Rao (Guarantor)',
              borrowerRole: 'GUARANTOR',
              phone: '+91 98801 77412',
              addressId: 'ADDR-004',
              addressType: 'RESIDENCE',
            },
          ],
          verificationCount: 1,
          assignments: [],
        },
      ],
      borrowers: [
        {
          borrowerId: 'BOR-001',
          name: primaryName,
          role: 'PRIMARY_APPLICANT',
          phone: primaryPhone,
          employerOrBusinessName: 'Apex Precision Tech Pvt Ltd',
          addresses: [
            {
              addressId: 'ADDR-001',
              verificationUnitId: 'UNIT-001',
              intakeSource: 'LOS_API',
              losSyncedAt: nowStr,
              linkingStatus: 'CONFIRMED',
              addressType: 'RESIDENCE',
              serviceTierCode: fiTier.tierCode,
              serviceTierName: fiTier.tierName,
              addressLine: primaryAddress,
              city: branchCity,
              state: primaryState,
              pinCode: primaryPin,
              serviceBranchCode: branchCode,
              serviceBranchName: branchName,
              contactPersonAtSite: primaryName,
              contactPhoneAtSite: primaryPhone,
              assignments: [],
            },
            {
              addressId: 'ADDR-002',
              verificationUnitId: 'UNIT-002',
              intakeSource: 'LOS_API',
              losSyncedAt: nowStr,
              linkingStatus: 'CONFIRMED',
              addressType: 'OFFICE',
              serviceTierCode: fiTier.tierCode,
              serviceTierName: fiTier.tierName,
              addressLine: 'Tower B, 5th Floor, Ecospace Business Park, Outer Ring Road',
              city: branchCity,
              state: primaryState,
              pinCode: primaryPin,
              serviceBranchCode: branchCode,
              serviceBranchName: branchName,
              contactPersonAtSite: 'HR Verification Desk',
              contactPhoneAtSite: '+91 80 4123 8800',
              assignments: [],
            },
          ],
        },
        {
          borrowerId: 'BOR-002',
          name: `Spouse / Co-Applicant (${primaryName.split(' ')[0]})`,
          role: 'CO_APPLICANT',
          phone: '+91 98450 61235',
          addresses: [
            {
              addressId: 'ADDR-003',
              verificationUnitId: 'UNIT-003',
              intakeSource: 'LOS_API',
              losSyncedAt: nowStr,
              linkingStatus: 'CONFIRMED',
              addressType: 'RESIDENCE',
              serviceTierCode: fiTier.tierCode,
              serviceTierName: fiTier.tierName,
              addressLine: primaryAddress,
              city: branchCity,
              state: primaryState,
              pinCode: primaryPin,
              serviceBranchCode: branchCode,
              serviceBranchName: branchName,
              contactPersonAtSite: primaryName,
              contactPhoneAtSite: '+91 98450 61235',
              assignments: [],
            },
          ],
        },
        {
          borrowerId: 'BOR-003',
          name: 'Rajeshwar Rao (Guarantor)',
          role: 'GUARANTOR',
          phone: '+91 98801 77412',
          addresses: [
            {
              addressId: 'ADDR-004',
              verificationUnitId: 'UNIT-004',
              intakeSource: 'LOS_API',
              losSyncedAt: nowStr,
              linkingStatus: 'CONFIRMED',
              addressType: 'RESIDENCE',
              serviceTierCode: fiTier.tierCode,
              serviceTierName: fiTier.tierName,
              addressLine: 'No. 48, 2nd Main Road, Defence Colony, Indiranagar',
              city: branchCity,
              state: primaryState,
              pinCode: primaryPin,
              serviceBranchCode: branchCode,
              serviceBranchName: branchName,
              contactPersonAtSite: 'Rajeshwar Rao',
              contactPhoneAtSite: '+91 98801 77412',
              assignments: [],
            },
          ],
        },
      ],
      documents: [],
      queries: [],
      auditLogs: [
        {
          id: `AUD-FI-LOS-${Date.now()}`,
          timestamp: nowStr,
          actor: 'FinnOne Neo LOS API',
          actorRole: 'LOS Integration Gateway',
          action: 'LOS FI Address Intake',
          details: `Ingested 3 borrowers & 4 addresses for ${appId} into 4 verification units ready for FI agency assignment.`,
        },
      ],
    };

    setFiApplications((prev) => {
      const updated = [simulatedFiApp, ...prev.filter((a) => a.id !== simulatedFiApp.id)];
      persistFiApplicationsList(updated);
      return updated;
    });
    syncFiApplicationDoc(simulatedFiApp);

    if (!applications.some((a) => a.id === simulatedFiApp.id)) {
      const companionVal = buildValuationApplicationFromFi(
        simulatedFiApp,
        applications,
        'LOS-API-Gateway'
      );
      setApplications((prev) =>
        prev.some((a) => a.id === companionVal.id) ? prev : [companionVal, ...prev]
      );
      syncApplicationDoc(companionVal);
    }

    setSelectedFiAppId(simulatedFiApp.id);
    setSelectedAppId(null);
    setCurrentMenu('fi_process');
    showToast(
      `LOS FI Inbound ${simulatedFiApp.id} received and synced for Valuation & FI initiation.`
    );
  };

  const handleUpdateFiApplication = (updatedApp: FiApplication, toastMsg?: string) => {
    const derivedStage = deriveFiApplicationStage(updatedApp);
    const finalized: FiApplication = {
      ...updatedApp,
      currentStage: derivedStage,
      lastUpdatedAt: new Date().toLocaleString(),
    };
    setFiApplications((prev) => {
      const updated = prev.map((a) => (a.id === finalized.id ? finalized : a));
      persistFiApplicationsList(updated);
      return updated;
    });
    syncFiApplicationDoc(finalized).then((ok) => {
      if (!ok) {
        showToast('Warning: Could not sync FI update to Live DB. Please retry or use a smaller attachment.');
      }
    });
    if (toastMsg) {
      showToast(toastMsg);
    }
  };

  const handleUpdateFiServiceBranch = (
    appId: string,
    serviceBranchCode: string,
    serviceBranchName: string,
    reason: string,
    remarks?: string
  ) => {
    const targetApp = fiApplications.find((a) => a.id === appId);
    if (!targetApp) return;

    const auth = isActionPermittedForFiServiceBranch(targetApp, currentUser, branches);
    if (!auth.allowed) {
      showToast(auth.reason || 'Action frozen: Restricted to current Servicing Branch.');
      return;
    }

    const actorName = currentUser?.name || 'Bank Operations';
    const actorRole = currentUser?.designation || 'Operations Manager';
    const originCode = targetApp.branchCode || 'BLR-HSR';
    const isCross = serviceBranchCode !== originCode;
    const ts = new Date().toLocaleString();

    const updatedUnits = (targetApp.verificationUnits || []).map((unit) => {
      const hasActiveAsg = (unit.assignments || []).some(
        (asg) => !asg.isCancelled && asg.status !== 'Cancelled'
      );
      if (hasActiveAsg) return unit;
      return {
        ...unit,
        serviceBranchCode,
        serviceBranchName,
      };
    });

    const updatedBorrowers = (targetApp.borrowers || []).map((b) => ({
      ...b,
      addresses: (b.addresses || []).map((addr) => {
        const hasActiveAsg = (addr.assignments || []).some(
          (asg) => !asg.isCancelled && asg.status !== 'Cancelled'
        );
        if (hasActiveAsg) return addr;
        return {
          ...addr,
          serviceBranchCode,
          serviceBranchName,
        };
      }),
    }));

    const updatedFiApp: FiApplication = {
      ...targetApp,
      serviceBranchCode,
      serviceBranchName,
      isCrossBranchService: isCross,
      serviceBranchRoutingReason: reason,
      serviceBranchAssignedAt: ts,
      serviceBranchAssignedBy: actorName,
      verificationUnits: targetApp.verificationUnits ? updatedUnits : undefined,
      borrowers: updatedBorrowers,
      auditLogs: [
        {
          id: `FILOG-${Date.now()}`,
          timestamp: ts,
          actor: actorName,
          actorRole,
          action: isCross
            ? 'Cross-Location Service Branch Assigned'
            : 'Servicing Branch Assigned (Local Origin)',
          details: `FI servicing branch configured as ${serviceBranchName} (${serviceBranchCode}). Cross-location: ${
            isCross ? 'YES' : 'NO'
          }. Justification: ${reason}.${remarks ? ` Operational Instructions: ${remarks}` : ''}`,
        },
        ...(targetApp.auditLogs || []),
      ],
    };

    handleUpdateFiApplication(
      updatedFiApp,
      `FI Servicing branch updated to ${serviceBranchName} (${serviceBranchCode}).`
    );
  };

  const handleDeleteFiApplication = (appId: string) => {
    setFiApplications((prev) => {
      const updated = prev.filter((a) => a.id !== appId);
      persistFiApplicationsList(updated);
      return updated;
    });
    deleteFiApplicationDoc(appId);
    if (selectedFiAppId === appId) {
      setSelectedFiAppId(null);
    }
    showToast(`FI Application ${appId} deleted.`);
  };

  const handleFiVendorAcknowledge = (
    appId: string,
    borrowerId: string,
    addressId: string,
    assignmentId: string
  ) => {
    const targetApp = fiApplications.find((a) => a.id === appId);
    if (!targetApp) return;
    const nowStr = new Date().toLocaleString();
    const actor = currentUser?.name || 'FI Agency User';
    let targetReqId = assignmentId;
    let matchedUnitId: string | undefined;

    const applyAck = (asg: FiAssignment): FiAssignment => {
      targetReqId = asg.requestId;
      return {
        ...asg,
        status: 'Acknowledged',
        acknowledgedAt: nowStr,
        journeyMilestones: [
          ...(asg.journeyMilestones || []),
          {
            stage: 'ACKNOWLEDGED' as const,
            title: 'FI Mandate Acknowledged',
            description: `Accepted by ${currentUser?.agencyName || 'FI Agency'}`,
            timestamp: nowStr,
            actor,
            actorRole: currentUser?.designation || 'FI Agency',
            status: 'COMPLETED' as const,
          },
        ],
      };
    };

    const updatedUnits = (targetApp.verificationUnits || []).map((unit) => {
      const hasAsg = (unit.assignments || []).some((a) => a.assignmentId === assignmentId);
      if (!hasAsg) return unit;
      matchedUnitId = unit.unitId;
      return {
        ...unit,
        assignments: unit.assignments.map((asg) =>
          asg.assignmentId === assignmentId ? applyAck(asg) : asg
        ),
      };
    });

    const updatedApp: FiApplication = {
      ...targetApp,
      verificationUnits: targetApp.verificationUnits ? updatedUnits : undefined,
      borrowers: targetApp.borrowers.map((b) => ({
        ...b,
        addresses: b.addresses.map((addr) => {
          const matchesAddr =
            (b.borrowerId === borrowerId && addr.addressId === addressId) ||
            (matchedUnitId && addr.verificationUnitId === matchedUnitId) ||
            (addr.assignments || []).some((a) => a.assignmentId === assignmentId);
          if (!matchesAddr) return addr;
          return {
            ...addr,
            assignments: (addr.assignments || []).map((asg) =>
              asg.assignmentId === assignmentId ? applyAck(asg) : asg
            ),
          };
        }),
      })),
      auditLogs: [
        {
          id: `FILOG-${Date.now()}`,
          timestamp: nowStr,
          actor,
          actorRole: currentUser?.designation || 'FI Agency',
          action: 'FI Mandate Acknowledged',
          details: `Agency acknowledged address mandate ${targetReqId}`,
        },
        ...(targetApp.auditLogs || []),
      ],
    };
    handleUpdateFiApplication(updatedApp, `Mandate ${targetReqId} acknowledged.`);
  };

  const handleFiVendorAcknowledgeApplication = (appId: string) => {
    const targetApp = fiApplications.find((a) => a.id === appId);
    if (!targetApp) return;
    const nowStr = new Date().toLocaleString();
    const actor = currentUser?.name || 'FI Agency User';
    const vendorId = currentUser?.parentVendorId || '';
    const ackedRequestIds: string[] = [];

    const applyAck = (asg: FiAssignment): FiAssignment => {
      if (asg.status !== 'Assigned') return asg;
      if (vendorId && asg.parentVendorId !== vendorId) return asg;
      if (!ackedRequestIds.includes(asg.requestId)) {
        ackedRequestIds.push(asg.requestId);
      }
      return {
        ...asg,
        status: 'Acknowledged',
        acknowledgedAt: nowStr,
        journeyMilestones: [
          ...(asg.journeyMilestones || []),
          {
            stage: 'ACKNOWLEDGED' as const,
            title: 'FI Mandate Acknowledged',
            description: `Accepted by ${currentUser?.agencyName || 'FI Agency'} (Application-level Ack)`,
            timestamp: nowStr,
            actor,
            actorRole: currentUser?.designation || 'FI Agency',
            status: 'COMPLETED' as const,
          },
        ],
      };
    };

    const updatedUnits = (targetApp.verificationUnits || []).map((unit) => ({
      ...unit,
      assignments: (unit.assignments || []).map(applyAck),
    }));

    const updatedApp: FiApplication = {
      ...targetApp,
      verificationUnits: targetApp.verificationUnits ? updatedUnits : undefined,
      borrowers: targetApp.borrowers.map((b) => ({
        ...b,
        addresses: b.addresses.map((addr) => ({
          ...addr,
          assignments: (addr.assignments || []).map(applyAck),
        })),
      })),
      auditLogs: [
        {
          id: `FILOG-${Date.now()}`,
          timestamp: nowStr,
          actor,
          actorRole: currentUser?.designation || 'FI Agency',
          action: 'Application FI Mandates Acknowledged',
          details: `Agency acknowledged ${ackedRequestIds.length || 'all pending'} FI mandate(s) for ${appId}${
            ackedRequestIds.length > 0 ? ` (${ackedRequestIds.join(', ')})` : ''
          }.`,
        },
        ...(targetApp.auditLogs || []),
      ],
    };
    handleUpdateFiApplication(
      updatedApp,
      `Application ${appId} acknowledged (${ackedRequestIds.length} request${ackedRequestIds.length === 1 ? '' : 's'}).`
    );
  };

  const handleFiVendorScheduleVisit = (
    appId: string,
    borrowerId: string,
    addressId: string,
    assignmentId: string,
    visitTime: string,
    investigatorName: string
  ) => {
    const targetApp = fiApplications.find((a) => a.id === appId);
    if (!targetApp) return;
    const nowStr = new Date().toLocaleString();
    const actor = currentUser?.name || 'FI Agency User';
    let targetReqId = assignmentId;
    let matchedUnitId: string | undefined;

    const applySchedule = (asg: FiAssignment): FiAssignment => {
      targetReqId = asg.requestId;
      return {
        ...asg,
        status: 'Visit Scheduled',
        visitScheduledAt: visitTime,
        investigatorName: investigatorName || asg.investigatorName,
        journeyMilestones: [
          ...(asg.journeyMilestones || []),
          {
            stage: 'INSPECTION_SCHEDULED' as const,
            title: 'Field Visit Scheduled',
            description: `Visit scheduled for ${visitTime} (${investigatorName})`,
            timestamp: nowStr,
            actor,
            actorRole: currentUser?.designation || 'FI Agency',
            status: 'COMPLETED' as const,
          },
        ],
      };
    };

    const updatedUnits = (targetApp.verificationUnits || []).map((unit) => {
      const hasAsg = (unit.assignments || []).some((a) => a.assignmentId === assignmentId);
      if (!hasAsg) return unit;
      matchedUnitId = unit.unitId;
      return {
        ...unit,
        assignments: unit.assignments.map((asg) =>
          asg.assignmentId === assignmentId ? applySchedule(asg) : asg
        ),
      };
    });

    const updatedApp: FiApplication = {
      ...targetApp,
      verificationUnits: targetApp.verificationUnits ? updatedUnits : undefined,
      borrowers: targetApp.borrowers.map((b) => ({
        ...b,
        addresses: b.addresses.map((addr) => {
          const matchesAddr =
            (b.borrowerId === borrowerId && addr.addressId === addressId) ||
            (matchedUnitId && addr.verificationUnitId === matchedUnitId) ||
            (addr.assignments || []).some((a) => a.assignmentId === assignmentId);
          if (!matchesAddr) return addr;
          return {
            ...addr,
            assignments: (addr.assignments || []).map((asg) =>
              asg.assignmentId === assignmentId ? applySchedule(asg) : asg
            ),
          };
        }),
      })),
      auditLogs: [
        {
          id: `FILOG-${Date.now()}`,
          timestamp: nowStr,
          actor,
          actorRole: currentUser?.designation || 'FI Agency',
          action: 'FI Field Visit Scheduled',
          details: `Mandate ${targetReqId} visit scheduled for ${visitTime} by ${investigatorName}`,
        },
        ...(targetApp.auditLogs || []),
      ],
    };
    handleUpdateFiApplication(updatedApp, `Field visit scheduled for ${targetReqId}.`);
  };

  const handleFiVendorSubmitReport = (
    appId: string,
    borrowerId: string,
    addressId: string,
    assignmentId: string,
    assessment: FiReportAssessment
  ) => {
    const targetApp = fiApplications.find((a) => a.id === appId);
    if (!targetApp) return;
    const nowStr = new Date().toLocaleString();
    const actor = currentUser?.name || 'Field Investigator';
    let targetReqId = assignmentId;
    let nextVerLabel = 'V1';
    let matchedUnitId: string | undefined;

    const isLinkedSubmission =
      assessment.submissionType === 'LINKED' || Boolean(assessment.isLinkedZeroCharge);

    const buildLightweightAssessmentCopy = (src: FiReportAssessment): FiReportAssessment => {
      const stripDataUrl = (url?: string, maxChars = 4096) =>
        typeof url === 'string' && url.startsWith('data:') && url.length > maxChars;
      return {
        ...src,
        uploadedReport: src.uploadedReport
          ? stripDataUrl(src.uploadedReport.fileUrl)
            ? {
                fileName: src.uploadedReport.fileName,
                fileSize: src.uploadedReport.fileSize,
                fileType: src.uploadedReport.fileType,
                uploadedAt: src.uploadedReport.uploadedAt,
              }
            : src.uploadedReport
          : undefined,
        geoPhotos: (src.geoPhotos || []).map((p) =>
          stripDataUrl(p.url, 8192) ? { ...p, url: '' } : p
        ),
      };
    };

    const applySubmission = (
      asg: FiAssignment,
      unitIdRef?: string,
      keepFullMedia = true
    ): FiAssignment => {
      targetReqId = asg.requestId;
      const prevVersions = (asg.reportVersions || []).map((rv) => ({
        ...rv,
        status: 'Superseded' as const,
      }));
      const versionNumber = prevVersions.length + 1;
      nextVerLabel = `V${versionNumber}`;
      const isResubmission = asg.status === 'Reopened' || prevVersions.length > 0;

      const baselineAgreedFee =
        asg.originalAgreedFee ??
        (asg.vendorFee > 0 ? asg.vendorFee : asg.baseVisitFee && asg.baseVisitFee > 0 ? asg.baseVisitFee : 1200);
      const effectiveFee = isLinkedSubmission ? 0 : baselineAgreedFee;

      const normalizedAssessment: FiReportAssessment = {
        ...assessment,
        submissionType: isLinkedSubmission ? 'LINKED' : 'VERIFICATION',
        isLinkedZeroCharge: isLinkedSubmission,
      };
      const lightweightAssessment = buildLightweightAssessmentCopy(normalizedAssessment);

      const newVersion: FiReportVersion = {
        id: `FIRV-${asg.requestId}-V${versionNumber}-${Date.now()}`,
        versionId: `FIRV-${asg.requestId}-V${versionNumber}`,
        requestId: asg.requestId,
        applicationId: appId,
        verificationUnitId: unitIdRef || asg.verificationUnitId,
        borrowerId,
        addressId,
        cycleNumber: asg.cycleNumber || versionNumber,
        versionNumber,
        versionLabel: nextVerLabel,
        status: 'Under Review',
        submissionType: isLinkedSubmission ? 'LINKED' : 'VERIFICATION',
        linkedToRequestId: isLinkedSubmission ? assessment.linkedToRequestId : undefined,
        isLinkedZeroCharge: isLinkedSubmission,
        outcome: normalizedAssessment.outcome,
        occupancyStatus: normalizedAssessment.occupancyStatus,
        yearsAtAddress: normalizedAssessment.yearsAtAddress,
        actualDistanceKm: normalizedAssessment.actualDistanceKm,
        assessment: lightweightAssessment,
        submittedBy: actor,
        submittedRole: currentUser?.designation || 'Field Investigator',
        submittedAt: nowStr,
        agencyId: asg.parentVendorId,
        agencyName: asg.agencyName,
      };

      return {
        ...asg,
        status: isResubmission ? 'Report Resubmitted' : 'Report Submitted',
        reportSubmittedAt: nowStr,
        actualDistanceKm: normalizedAssessment.actualDistanceKm,
        originalAgreedFee: baselineAgreedFee,
        submissionType: isLinkedSubmission ? 'LINKED' : 'VERIFICATION',
        linkedToRequestId: isLinkedSubmission ? assessment.linkedToRequestId : undefined,
        linkedToUnitId: isLinkedSubmission ? assessment.linkedToUnitId : undefined,
        linkedToBorrowerName: isLinkedSubmission ? assessment.linkedToBorrowerName : undefined,
        isLinkedZeroCharge: isLinkedSubmission,
        vendorFee: effectiveFee,
        baseVisitFee: effectiveFee,
        perAdditionalVerificationFee: 0,
        extraVerificationFeeTotal: 0,
        assessment: keepFullMedia ? normalizedAssessment : lightweightAssessment,
        currentReportVersion: nextVerLabel,
        cycleNumber: versionNumber,
        reportVersions: [...prevVersions, newVersion],
        journeyMilestones: [
          ...(asg.journeyMilestones || []),
          {
            stage: 'REPORT_SUBMITTED' as const,
            title: isLinkedSubmission
              ? `FI Request Linked (${nextVerLabel})`
              : isResubmission
              ? `Revised FI Report Submitted (${nextVerLabel})`
              : `FI Report Submitted (${nextVerLabel})`,
            description: isLinkedSubmission
              ? `Linked to ${assessment.linkedToRequestId || 'sibling request'} · Zero Charge (₹0)`
              : `Outcome: ${normalizedAssessment.outcome} · Fee: ₹${effectiveFee.toLocaleString('en-IN')} · Photos: ${normalizedAssessment.geoPhotos.length} · Neighbor checks: ${normalizedAssessment.neighborChecks.length}`,
            timestamp: nowStr,
            actor,
            actorRole: currentUser?.designation || 'FI Agency',
            status: 'COMPLETED' as const,
          },
        ],
      };
    };

    const updatedUnits = (targetApp.verificationUnits || []).map((unit) => {
      const hasAsg = (unit.assignments || []).some((a) => a.assignmentId === assignmentId);
      if (!hasAsg) return unit;
      matchedUnitId = unit.unitId;
      return {
        ...unit,
        assignments: unit.assignments.map((asg) =>
          asg.assignmentId === assignmentId ? applySubmission(asg, unit.unitId, true) : asg
        ),
      };
    });

    const hasCanonicalUnitMatch = Boolean(targetApp.verificationUnits && matchedUnitId);

    const updatedApp: FiApplication = {
      ...targetApp,
      verificationUnits: targetApp.verificationUnits ? updatedUnits : undefined,
      borrowers: targetApp.borrowers.map((b) => ({
        ...b,
        addresses: b.addresses.map((addr) => {
          const matchesAddr =
            (b.borrowerId === borrowerId && addr.addressId === addressId) ||
            (matchedUnitId && addr.verificationUnitId === matchedUnitId) ||
            (addr.assignments || []).some((a) => a.assignmentId === assignmentId);
          if (!matchesAddr) return addr;
          return {
            ...addr,
            assignments: (addr.assignments || []).map((asg) =>
              asg.assignmentId === assignmentId
                ? applySubmission(asg, matchedUnitId || addr.verificationUnitId, !hasCanonicalUnitMatch)
                : asg
            ),
          };
        }),
      })),
      auditLogs: [
        {
          id: `FILOG-${Date.now()}`,
          timestamp: nowStr,
          actor,
          actorRole: currentUser?.designation || 'FI Agency',
          action: isLinkedSubmission
            ? `FI Request Linked at Submission (${nextVerLabel})`
            : `FI Verification Report Submitted (${nextVerLabel})`,
          details: isLinkedSubmission
            ? `Mandate ${targetReqId} linked to ${assessment.linkedToRequestId} with Zero Charge (₹0).`
            : `Mandate ${targetReqId} submitted with Outcome=${assessment.outcome}, Occupancy=${assessment.occupancyStatus}, GeoPhotos=${assessment.geoPhotos.length}`,
        },
        ...(targetApp.auditLogs || []),
      ],
    };

    setFiReportTarget(null);
    handleUpdateFiApplication(
      updatedApp,
      isLinkedSubmission
        ? `${targetReqId} linked to ${assessment.linkedToRequestId} (₹0 Charge).`
        : `FI Report (${nextVerLabel}) submitted for ${targetReqId}.`
    );
  };

  const handleFiVendorBatchSubmitReports = (
    appId: string,
    entries: Array<{
      borrowerId: string;
      addressId: string;
      assignmentId: string;
      assessment: FiReportAssessment;
    }>
  ) => {
    const targetApp = fiApplications.find((a) => a.id === appId);
    if (!targetApp || entries.length === 0) return;

    const nowDate = new Date();
    const nowStr = `${nowDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}, ${nowDate
      .toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
      .toUpperCase()}`;
    const actor = currentUser?.name || 'Field Investigator';
    const entryMap = new Map(entries.map((e) => [e.assignmentId, e]));

    let standardCount = 0;
    let linkedCount = 0;
    const processedReqIds: string[] = [];

    const buildLightweightEntryAssessment = (src: FiReportAssessment): FiReportAssessment => {
      const stripDataUrl = (url?: string, maxChars = 4096) =>
        typeof url === 'string' && url.startsWith('data:') && url.length > maxChars;
      return {
        ...src,
        uploadedReport: src.uploadedReport
          ? stripDataUrl(src.uploadedReport.fileUrl)
            ? {
                fileName: src.uploadedReport.fileName,
                fileSize: src.uploadedReport.fileSize,
                fileType: src.uploadedReport.fileType,
                uploadedAt: src.uploadedReport.uploadedAt,
              }
            : src.uploadedReport
          : undefined,
        geoPhotos: (src.geoPhotos || []).map((p) =>
          stripDataUrl(p.url, 8192) ? { ...p, url: '' } : p
        ),
      };
    };

    const applyEntrySubmission = (
      asg: FiAssignment,
      entry: {
        borrowerId: string;
        addressId: string;
        assignmentId: string;
        assessment: FiReportAssessment;
      },
      unitIdRef?: string,
      countStats = false,
      keepFullMedia = true
    ): FiAssignment => {
      const { assessment, borrowerId, addressId } = entry;
      const isLinkedSubmission =
        assessment.submissionType === 'LINKED' || Boolean(assessment.isLinkedZeroCharge);

      if (countStats) {
        processedReqIds.push(asg.requestId);
        if (isLinkedSubmission) linkedCount += 1;
        else standardCount += 1;
      }

      const prevVersions = (asg.reportVersions || []).map((rv) => ({
        ...rv,
        status: 'Superseded' as const,
      }));
      const versionNumber = prevVersions.length + 1;
      const nextVerLabel = `V${versionNumber}`;
      const isResubmission = asg.status === 'Reopened' || prevVersions.length > 0;

      const baselineAgreedFee =
        asg.originalAgreedFee ??
        (asg.vendorFee > 0 ? asg.vendorFee : asg.baseVisitFee && asg.baseVisitFee > 0 ? asg.baseVisitFee : 1200);
      const effectiveFee = isLinkedSubmission ? 0 : baselineAgreedFee;

      const normalizedAssessment: FiReportAssessment = {
        ...assessment,
        submissionType: isLinkedSubmission ? 'LINKED' : 'VERIFICATION',
        isLinkedZeroCharge: isLinkedSubmission,
      };
      const lightweightAssessment = buildLightweightEntryAssessment(normalizedAssessment);

      const newVersion: FiReportVersion = {
        id: `FIRV-${asg.requestId}-V${versionNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        versionId: `FIRV-${asg.requestId}-V${versionNumber}`,
        requestId: asg.requestId,
        applicationId: appId,
        verificationUnitId: unitIdRef || asg.verificationUnitId,
        borrowerId,
        addressId,
        cycleNumber: asg.cycleNumber || versionNumber,
        versionNumber,
        versionLabel: nextVerLabel,
        status: 'Under Review',
        submissionType: isLinkedSubmission ? 'LINKED' : 'VERIFICATION',
        linkedToRequestId: isLinkedSubmission ? assessment.linkedToRequestId : undefined,
        isLinkedZeroCharge: isLinkedSubmission,
        outcome: normalizedAssessment.outcome,
        occupancyStatus: normalizedAssessment.occupancyStatus,
        yearsAtAddress: normalizedAssessment.yearsAtAddress,
        actualDistanceKm: normalizedAssessment.actualDistanceKm,
        assessment: lightweightAssessment,
        submittedBy: actor,
        submittedRole: currentUser?.designation || 'Field Investigator',
        submittedAt: nowStr,
        agencyId: asg.parentVendorId,
        agencyName: asg.agencyName,
      };

      return {
        ...asg,
        status: isResubmission ? 'Report Resubmitted' : 'Report Submitted',
        reportSubmittedAt: nowStr,
        actualDistanceKm: normalizedAssessment.actualDistanceKm,
        originalAgreedFee: baselineAgreedFee,
        submissionType: isLinkedSubmission ? 'LINKED' : 'VERIFICATION',
        linkedToRequestId: isLinkedSubmission ? assessment.linkedToRequestId : undefined,
        linkedToUnitId: isLinkedSubmission ? assessment.linkedToUnitId : undefined,
        linkedToBorrowerName: isLinkedSubmission ? assessment.linkedToBorrowerName : undefined,
        isLinkedZeroCharge: isLinkedSubmission,
        vendorFee: effectiveFee,
        baseVisitFee: effectiveFee,
        perAdditionalVerificationFee: 0,
        extraVerificationFeeTotal: 0,
        assessment: keepFullMedia ? normalizedAssessment : lightweightAssessment,
        currentReportVersion: nextVerLabel,
        cycleNumber: versionNumber,
        reportVersions: [...prevVersions, newVersion],
        journeyMilestones: [
          ...(asg.journeyMilestones || []),
          {
            stage: 'REPORT_SUBMITTED' as const,
            title: isLinkedSubmission
              ? `FI Request Linked (${nextVerLabel})`
              : isResubmission
              ? `Revised FI Report Submitted (${nextVerLabel})`
              : `FI Report Submitted (${nextVerLabel})`,
            description: isLinkedSubmission
              ? `Linked to ${assessment.linkedToRequestId || 'sibling request'} · Zero Charge (₹0)`
              : `Outcome: ${normalizedAssessment.outcome} · Fee: ₹${effectiveFee.toLocaleString('en-IN')}${normalizedAssessment.uploadedReport ? ` · File: ${normalizedAssessment.uploadedReport.fileName}` : ''}`,
            timestamp: nowStr,
            actor,
            actorRole: currentUser?.designation || 'FI Agency',
            status: 'COMPLETED' as const,
          },
        ],
      };
    };

    const matchedUnitIds = new Set<string>();
    const updatedUnits = (targetApp.verificationUnits || []).map((unit) => {
      const hasMatched = (unit.assignments || []).some((a) => entryMap.has(a.assignmentId));
      if (!hasMatched) return unit;
      matchedUnitIds.add(unit.unitId);
      return {
        ...unit,
        assignments: unit.assignments.map((asg) => {
          const entry = entryMap.get(asg.assignmentId);
          return entry ? applyEntrySubmission(asg, entry, unit.unitId, true, true) : asg;
        }),
      };
    });

    const updatedApp: FiApplication = {
      ...targetApp,
      verificationUnits: targetApp.verificationUnits ? updatedUnits : undefined,
      borrowers: targetApp.borrowers.map((b) => ({
        ...b,
        addresses: b.addresses.map((addr) => {
          const addrAssignments = addr.assignments || [];
          const hasMatch = addrAssignments.some((a) => entryMap.has(a.assignmentId));
          if (!hasMatch) return addr;
          return {
            ...addr,
            assignments: addrAssignments.map((asg) => {
              const entry = entryMap.get(asg.assignmentId);
              if (!entry) return asg;
              const isCanonicalFallback =
                !targetApp.verificationUnits || !matchedUnitIds.has(addr.verificationUnitId || '');
              return applyEntrySubmission(
                asg,
                entry,
                addr.verificationUnitId,
                isCanonicalFallback,
                isCanonicalFallback
              );
            }),
          };
        }),
      })),
      auditLogs: [
        {
          id: `FILOG-${Date.now()}`,
          timestamp: nowStr,
          actor,
          actorRole: currentUser?.designation || 'FI Agency',
          action: `FI Batch Report Submission (${entries.length} Request${entries.length === 1 ? '' : 's'})`,
          details: `Submitted ${standardCount} billable verification report(s) and ${linkedCount} linked request(s) at ₹0 charge (${processedReqIds.join(', ')}).`,
        },
        ...(targetApp.auditLogs || []),
      ],
    };

    handleUpdateFiApplication(
      updatedApp,
      `Submitted ${entries.length} FI Request${entries.length === 1 ? '' : 's'} (${standardCount} billable · ${linkedCount} linked ₹0).`
    );
  };

  const handleFiVendorReplyQuery = (
    appId: string,
    queryId: string,
    replyMessage: string
  ) => {
    const targetApp = fiApplications.find((a) => a.id === appId);
    if (!targetApp) return;
    const nowStr = new Date().toLocaleString();
    const actor = currentUser?.name || 'FI Agency';

    const updatedApp: FiApplication = {
      ...targetApp,
      queries: (targetApp.queries || []).map((q) =>
        q.id !== queryId
          ? q
          : {
              ...q,
              status: 'ANSWERED',
              repliedBy: actor,
              replyMessage,
              repliedAt: nowStr,
            }
      ),
      auditLogs: [
        {
          id: `FILOG-${Date.now()}`,
          timestamp: nowStr,
          actor,
          actorRole: currentUser?.designation || 'FI Agency',
          action: 'FI Discrepancy Query Answered',
          details: `Agency replied to query ${queryId}: ${replyMessage}`,
        },
        ...(targetApp.auditLogs || []),
      ],
    };
    handleUpdateFiApplication(updatedApp, 'Query response sent to Bank.');
  };

  // State mutation handlers with Live Firestore Sync
  const handleAddBranch = (newBranch: BankBranch) => {
    setBranches((prev) => {
      const updated = [newBranch, ...prev];
      try {
        localStorage.setItem('mybank_branches', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    syncBranchDoc(newBranch);
    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: newBranch.branchName,
      targetType: 'SYSTEM_CONFIG',
      action: 'BRANCH_CREATED',
      details: `Created new Branch Master: ${newBranch.branchName} (${newBranch.branchCode}) in ${newBranch.city}, ${newBranch.state}`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`Branch ${newBranch.branchName} (${newBranch.branchCode}) registered in Master.`);
  };

  const handleUpdateBranch = (updatedBranch: BankBranch) => {
    setBranches((prev) => {
      const updated = prev.map((b) => (b.branchCode === updatedBranch.branchCode ? updatedBranch : b));
      try {
        localStorage.setItem('mybank_branches', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    syncBranchDoc(updatedBranch);
    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: updatedBranch.branchName,
      targetType: 'SYSTEM_CONFIG',
      action: 'BRANCH_UPDATED',
      details: `Updated Branch Master: ${updatedBranch.branchName} (${updatedBranch.branchCode})`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`Branch ${updatedBranch.branchName} updated.`);
  };

  const handleDeleteBranch = (branchCode: string) => {
    const branchToDelete = branches.find((b) => b.branchCode === branchCode);
    setBranches((prev) => {
      const updated = prev.filter((b) => b.branchCode !== branchCode);
      try {
        localStorage.setItem('mybank_branches', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('branchMasters', { list: updated });
      return updated;
    });
    deleteBranchDoc(branchCode).catch((err) => console.warn('Could not delete branch doc from firestore:', err));

    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: branchToDelete?.branchName || branchCode,
      targetType: 'SYSTEM_CONFIG',
      action: 'BRANCH_DELETED' as any,
      details: `Deleted Branch Master: ${branchToDelete?.branchName || branchCode} (${branchCode})`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`Branch ${branchToDelete?.branchName || branchCode} deleted from master.`);
  };

  const handleOpenCreateModal = () => {
    if (!hasOperationalPermission(currentUser, 'createRequest', rbacMatrix)) {
      showToast('Access Restricted: Your current role does not allow initiating new valuation requests.');
      return;
    }
    const activeCount = branches.filter((b) => (b.status ?? 'ACTIVE') === 'ACTIVE').length;
    if (activeCount === 0) {
      showToast(
        'Request initiation prohibited: No active bank branches found. Please activate an operating branch in Branch Master.'
      );
      return;
    }
    setIsCreateModalOpen(true);
  };

  const handleCreateApplication = (newApp: Partial<ValuationApplication>) => {
    // Strictly enforce request initiation in active branch only
    const targetBranchCode = newApp.branchCode || newApp.loan?.branchCode;
    const targetBranch = branches.find((b) => b.branchCode === targetBranchCode);
    if (!targetBranch || (targetBranch.status ?? 'ACTIVE') !== 'ACTIVE') {
      showToast(
        'Request initiation rejected: Valuation requests can only be initiated in ACTIVE bank branches.'
      );
      return;
    }

    // Validate that allocated vendors exist in live active empanelment
    const activeEmpanelledIds = new Set(
      parentVendors.filter((v) => v.status === 'ACTIVE').map((v) => v.parentVendorId)
    );
    if (newApp.assignedVendors && newApp.assignedVendors.length > 0) {
      newApp.assignedVendors = newApp.assignedVendors.filter((a) =>
        activeEmpanelledIds.has(a.parentVendorId)
      );
    }
    if (newApp.vendor && !activeEmpanelledIds.has(newApp.vendor.parentVendorId)) {
      newApp.vendor = undefined;
    }
    if (!newApp.assignedVendors || newApp.assignedVendors.length === 0) {
      newApp.currentStage = 'VENDOR_ASSIGNMENT_PENDING';
    }

    const fullApp = newApp as ValuationApplication;
    setApplications((prev) => [fullApp, ...prev]);
    syncApplicationDoc(fullApp);

    const hasFiPair = fiApplications.some((f) => f.id === fullApp.id);
    if (!hasFiPair) {
      const companionFi = buildFiApplicationFromValuation(
        fullApp,
        serviceTiers,
        currentUser?.name || 'Bank Operations'
      );
      setFiApplications((prev) => {
        if (prev.some((f) => f.id === companionFi.id)) return prev;
        const updated = [companionFi, ...prev];
        persistFiApplicationsList(updated);
        return updated;
      });
      syncFiApplicationDoc(companionFi);
    }

    setSelectedAppId(fullApp.id);
    setCurrentMenu('valuation_process');
    showToast(
      `Application ${fullApp.id} created for Valuation and staged for FI initiation.`
    );
  };

  const handleAddAnotherCollateral = (appId: string, newCollateral: CollateralEntry) => {
    const actorName = currentUser?.name || 'Bank Operations';
    const actorRole = currentUser?.designation || 'Credit Officer';

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const primaryColId = app.collateralId || 'COL-001';

          // Canonical baseline for existing collaterals: each stamped with its own collateralId
          const existingList = (app.collateralsList && app.collateralsList.length > 0)
            ? app.collateralsList.map((col, idx) => {
                const cId = col.collateralId || (idx === 0 ? primaryColId : `COL-00${idx + 1}`);
                return {
                  ...col,
                  collateralId: cId,
                  status: col.status || (col.isCancelled ? 'CANCELLED' : 'ACTIVE'),
                  isCancelled: col.isCancelled ?? (col.status === 'CANCELLED'),
                  assignedVendors: (col.assignedVendors || []).map((v) => ({
                    ...v,
                    collateralId: v.collateralId || cId,
                  })),
                };
              })
            : [
                {
                  collateralId: primaryColId,
                  collateralNumber: app.collateralNumber || primaryColId,
                  propertyType: app.collateral?.propertyType || 'Residential Apartment',
                  propertyAddress: app.collateral?.propertyAddress || '',
                  flatHouseNo: app.collateral?.flatHouseNo || '',
                  addressLine1: app.collateral?.addressLine1 || '',
                  addressLine2: app.collateral?.addressLine2 || '',
                  landmark: app.collateral?.landmark || '',
                  city: app.collateral?.city || '',
                  state: app.collateral?.state || '',
                  pinCode: app.collateral?.pinCode || '',
                  builtUpAreaSqFt: app.collateral?.builtUpAreaSqFt,
                  plotAreaSqFt: app.collateral?.plotAreaSqFt,
                  carpetAreaSqFt: app.collateral?.carpetAreaSqFt,
                  propertyUsage: app.collateral?.propertyUsage || 'Self-Occupied',
                  status: 'ACTIVE',
                  isCancelled: false,
                  assignedVendors: (app.assignedVendors || []).map((v) => ({
                    ...v,
                    collateralId: v.collateralId || primaryColId,
                  })),
                },
              ];

          // Newly added collateral is fully independent
          const stampedNewCollateral: CollateralEntry = {
            ...newCollateral,
            status: 'ACTIVE',
            isCancelled: false,
            assignedVendors: (newCollateral.assignedVendors || []).map((v) => ({
              ...v,
              collateralId: newCollateral.collateralId,
            })),
          };

          const updatedList = [...existingList, stampedNewCollateral];

          // Merge any newly allocated vendors for this new collateral into application.assignedVendors
          const existingAssigned = (app.assignedVendors || []).map((v) => ({
            ...v,
            collateralId: v.collateralId || primaryColId,
          }));
          const mergedAssigned = [...existingAssigned];
          if (stampedNewCollateral.assignedVendors && stampedNewCollateral.assignedVendors.length > 0) {
            stampedNewCollateral.assignedVendors.forEach((asg) => {
              if (!mergedAssigned.some((m) => m.assignmentId === asg.assignmentId)) {
                mergedAssigned.push(asg);
              }
            });
          }

          const updatedApp: ValuationApplication = {
            ...app,
            collateralsList: updatedList,
            assignedVendors: mergedAssigned,
            lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            auditLogs: [
              {
                id: `LOG-${Date.now()}-ADD-COL`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: 'Collateral Added to Application',
                collateralId: stampedNewCollateral.collateralId,
                details: `Added new collateral security ${stampedNewCollateral.collateralNumber || stampedNewCollateral.collateralId} (${stampedNewCollateral.propertyType}) located at ${stampedNewCollateral.propertyAddress}. Each collateral maintains independent valuer assignments. Total mapped collaterals: ${updatedList.length}.`,
              },
              ...(app.auditLogs || []),
            ],
          };

          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(
      `Collateral security ${newCollateral.collateralNumber || newCollateral.collateralId} added successfully. You can assign valuer agency independently.`
    );
  };

  const handleAssignValuers = (
    appId: string,
    assignments: VendorAssignment[],
    collateralId?: string
  ) => {
    const actorName = currentUser?.name || 'Bank Operations';
    const actorRole = currentUser?.designation || 'Credit Risk / Ops';

    const targetApp = applications.find((a) => a.id === appId);
    if (targetApp) {
      const targetColId = collateralId || targetApp.collateralId || 'COL-001';
      const targetColEntry = (targetApp.collateralsList || targetApp.collaterals || []).find(
        (c) => c.collateralId === targetColId
      );
      if (targetColEntry && (targetColEntry.isWaivedOff || targetColEntry.status === 'WAIVED_OFF')) {
        showToast(`Assignment Prohibited: Collateral ${targetColId} is Waived Off and frozen for agency assignment.`);
        return;
      }
      if (targetColEntry && (targetColEntry.isCancelled || targetColEntry.status === 'CANCELLED')) {
        showToast(`Assignment Prohibited: Collateral ${targetColId} is cancelled.`);
        return;
      }
      const auth = isActionPermittedForServiceBranch(
        targetApp,
        currentUser,
        branches,
        targetColEntry || targetColId
      );
      if (!auth.allowed) {
        showToast(
          auth.reason ||
            `Action restricted: Valuer allocation is permitted only by officers assigned to the Service Branch (${auth.serviceBranchCode}).`
        );
        return;
      }
    }

    // Strict validation: Reject assignments to non-existent or deleted vendors
    const validAssignments = assignments.filter((a) =>
      parentVendors.some(
        (pv) => pv.parentVendorId === a.parentVendorId && pv.status === 'ACTIVE'
      )
    );

    if (assignments.length > 0 && validAssignments.length === 0) {
      showToast('Assignment Prohibited: The selected agency does not exist or has been deleted from empanelment.');
      return;
    }

    // Strict validation: Reject assignments if vendor lacks active charge matrix in their agreement
    for (const asg of validAssignments) {
      const vId = asg.parentVendorId || asg.vendorId;
      const targetCol =
        (targetApp?.collateralsList || []).find((c) => c.collateralId === (collateralId || targetApp?.collateralId)) ||
        targetApp?.collateral;
      const tierCode = (targetCol as any)?.serviceTierCode || targetApp?.serviceTierCode;
      const tierName = (targetCol as any)?.serviceTierName || targetApp?.serviceTierName;
      const initCode = asg.initiationCode || 'NEW';
      const tariffCheck = checkVendorAgreementTariffEligibility(
        vId,
        tierCode,
        tierName,
        initCode,
        agencyAgreements,
        serviceTiers,
        initiationCodes,
        parentVendors
      );
      if (!tariffCheck.isEligible) {
        showToast(
          tariffCheck.reason ||
            `Assignment restricted: No applicable charge matrix found in vendor agreement for ${asg.agencyName || asg.vendorName}.`
        );
        return;
      }
    }

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const targetColId = collateralId || app.collateralId || 'COL-001';

          // Strictly stamp this collateralId on every assignment
          const stampedAssignments = validAssignments.map((a) => ({
            ...a,
            collateralId: targetColId,
          }));

          // Existing assignments for this collateral (deduplicated across collateral list & app list)
          const targetColInApp = (app.collateralsList || []).find((c) => c.collateralId === targetColId);
          const colVendorsFromCol = targetColInApp?.assignedVendors || [];
          const colVendorsFromApp = (app.assignedVendors || []).filter(
            (v) => (v.collateralId || app.collateralId || 'COL-001') === targetColId
          );
          const mergedColMap = new Map<string, VendorAssignment>();
          [...colVendorsFromCol, ...colVendorsFromApp].forEach((v) => {
            const key = v.requestId || v.assignmentId || `${v.parentVendorId}-${v.collateralId}`;
            const existing = mergedColMap.get(key);
            if (!existing) {
              mergedColMap.set(key, v);
            } else {
              const isCanc = isAssignmentCancelled(existing) || isAssignmentCancelled(v);
              mergedColMap.set(key, {
                ...existing,
                ...v,
                vendorStatus: isCanc ? 'Cancelled' : v.vendorStatus || existing.vendorStatus,
                isCancelled: isCanc,
              });
            }
          });
          const existingColVendors = deduplicateVendorAssignments(Array.from(mergedColMap.values()));

          // Requirement: Assignment of same agency should be allowed only after once existing request "Final Acceptance" done.
          // Block duplicate allocation to same agency if any existing request is still pending Final Acceptance.
          const nonDuplicateNewAssignments = stampedAssignments.filter((newAsg) => {
            const sameAgencyExisting = existingColVendors.filter(
              (ex) => ex.parentVendorId === newAsg.parentVendorId
            );
            // Block if any existing request for this agency is NOT cancelled and NOT yet Final Accepted!
            const hasPendingFinalAcceptance = sameAgencyExisting.some(
              (ex) => !isAssignmentCancelled(ex) && !isAssignmentFinalAccepted(ex)
            );
            if (hasPendingFinalAcceptance) {
              return false;
            }
            // Also deduplicate exact same assignmentId or requestId
            const isExactSameRecord = existingColVendors.some(
              (ex) =>
                (ex.assignmentId && ex.assignmentId === newAsg.assignmentId) ||
                (ex.requestId && ex.requestId === newAsg.requestId)
            );
            return !isExactSameRecord;
          });

          // Combine existing assignments + new additional assignments (preserving existing active ones!)
          const combinedColAssignments = deduplicateVendorAssignments([
            ...existingColVendors,
            ...nonDuplicateNewAssignments,
          ]);

          // Keep other collaterals' assignments intact
          const otherCollateralVendors = (app.assignedVendors || []).filter(
            (v) => (v.collateralId || app.collateralId || 'COL-001') !== targetColId
          );
          const newAppAssignedVendors = deduplicateVendorAssignments([
            ...otherCollateralVendors,
            ...combinedColAssignments,
          ]);

          const updatedCollateralsList = (app.collateralsList || [
            {
              collateralId: app.collateralId || 'COL-001',
              collateralNumber: app.collateralNumber || app.collateralId || 'COL-001',
              propertyType: app.collateral?.propertyType || 'Residential Apartment',
              propertyAddress: app.collateral?.propertyAddress || '',
              city: app.collateral?.city || '',
              assignedVendors: [],
            },
          ]).map((col) => {
            if (col.collateralId === targetColId) {
              return {
                ...col,
                assignedVendors: combinedColAssignments,
                assignmentType: combinedColAssignments.length > 1 ? (combinedColAssignments.length === 2 ? 'DUAL' : 'MULTI') : 'SINGLE',
              };
            }
            return col;
          });

          const primaryActiveVendor =
            combinedColAssignments.find((v) => isAssignmentWip(v)) ||
            combinedColAssignments.find((v) => !isAssignmentCancelled(v)) ||
            newAppAssignedVendors.find((v) => !isAssignmentCancelled(v)) ||
            combinedColAssignments[0] ||
            app.vendor;

          const cleanPrimaryVendor = primaryActiveVendor
            ? !isAssignmentCancelled(primaryActiveVendor)
              ? {
                  ...primaryActiveVendor,
                  isCancelled: false,
                  cancellationReason: undefined,
                  cancelledAt: undefined,
                  cancelledBy: undefined,
                }
              : primaryActiveVendor
            : app.vendor;

          const updatedApp: ValuationApplication = {
            ...app,
            serviceCategory: cleanPrimaryVendor?.serviceCategory || app.serviceCategory,
            serviceTierCode: cleanPrimaryVendor?.serviceTierCode || app.serviceTierCode,
            serviceTierName: cleanPrimaryVendor?.serviceTierName || app.serviceTierName,
            assignedVendors: newAppAssignedVendors,
            vendor: cleanPrimaryVendor,
            collateralsList: updatedCollateralsList,
            currentStage: 'ASSIGNED_TO_VENDOR',
            isReportAccepted: false,
            isValuationAccepted: false,
            assignmentType:
              newAppAssignedVendors.length > 1 ? (newAppAssignedVendors.length === 2 ? 'DUAL' : 'MULTI') : 'SINGLE',
            lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: 'Empanelled Valuers Assigned',
                collateralId: targetColId,
                stageFrom: app.currentStage,
                stageTo: 'ASSIGNED_TO_VENDOR',
                details: `Assigned additional valuer agency(ies): ${nonDuplicateNewAssignments
                  .map((a) => a.agencyName || a.vendorName)
                  .join(', ')} to security ${targetColId}. Total active mapped agencies: ${combinedColAssignments.length}. Application status transitioned to Assigned to Vendor.`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(
      `Assigned additional empanelled valuer agency(ies) to security ${collateralId || 'COL-001'}.`
    );
  };

  // Mark Collateral as Cancelled
  const handleCancelCollateral = (
    appId: string,
    collateralId: string,
    reason: string,
    remarks?: string
  ) => {
    const actorName = currentUser?.name || 'Bank Credit Desk';
    const actorRole = currentUser?.designation || currentUser?.role || 'Credit Approver';
    const nowStr = new Date().toLocaleString('en-IN');

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const targetCol = (app.collateralsList || []).find((c) => c.collateralId === collateralId);
          const colLabel = targetCol?.collateralNumber || targetCol?.collateralId || collateralId;

          // 1. Update collateralsList: Mark target collateral as CANCELLED and cancel its vendor mandates
          const updatedCollateralsList = (app.collateralsList || []).map((col) => {
            if (col.collateralId === collateralId) {
              return {
                ...col,
                status: 'CANCELLED',
                isCancelled: true,
                cancelledAt: nowStr,
                cancelledBy: `${actorName} (${actorRole})`,
                cancellationReason: reason,
                cancellationRemarks: remarks || '',
                assignedVendors: (col.assignedVendors || []).map((v) => ({
                  ...v,
                  vendorStatus: 'Cancelled' as const,
                  notes: `${v.notes || ''} [Mandate cancelled: Security ${colLabel} marked as cancelled by Bank: ${reason}]`,
                })),
              };
            }
            return col;
          });

          // 2. Mark any vendor assignments for this collateral as cancelled in app.assignedVendors
          const updatedAssignedVendors = (app.assignedVendors || []).map((v) => {
            if (v.collateralId === collateralId) {
              return {
                ...v,
                vendorStatus: 'Cancelled' as const,
                notes: `${v.notes || ''} [Security cancelled: ${reason}]`,
              };
            }
            return v;
          });

          // 3. Stamped Audit Log Entry for permanent visibility
          const auditEntry: AuditLogItem = {
            id: `LOG-CANCEL-COL-${Date.now()}`,
            timestamp: nowStr,
            actor: actorName,
            actorRole: actorRole,
            action: 'Collateral Security Cancelled',
            collateralId: collateralId,
            details: `Collateral security ${colLabel} (${targetCol?.propertyType || 'Property'}) marked as CANCELLED by ${actorName}. Reason: "${reason}". Remarks: "${remarks || 'N/A'}". Associated valuer agency mandates de-allocated.`,
          };

          const updatedApp: ValuationApplication = {
            ...app,
            collateralsList: updatedCollateralsList,
            assignedVendors: updatedAssignedVendors,
            lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            auditLogs: [auditEntry, ...(app.auditLogs || [])],
          };

          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(`Collateral security ${collateralId} marked as cancelled. Audit trail entry recorded.`);
  };

  // Reactivate a Cancelled Collateral
  const handleReactivateCollateral = (
    appId: string,
    collateralId: string
  ) => {
    const actorName = currentUser?.name || 'Bank Credit Desk';
    const actorRole = currentUser?.designation || currentUser?.role || 'Credit Approver';
    const nowStr = new Date().toLocaleString('en-IN');

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const targetCol = (app.collateralsList || []).find((c) => c.collateralId === collateralId);
          const colLabel = targetCol?.collateralNumber || targetCol?.collateralId || collateralId;

          const updatedCollateralsList = (app.collateralsList || []).map((col) => {
            if (col.collateralId === collateralId) {
              return {
                ...col,
                status: 'ACTIVE',
                isCancelled: false,
                cancelledAt: undefined,
                cancelledBy: undefined,
                cancellationReason: undefined,
                cancellationRemarks: undefined,
              };
            }
            return col;
          });

          const auditEntry: AuditLogItem = {
            id: `LOG-REACTIVATE-COL-${Date.now()}`,
            timestamp: nowStr,
            actor: actorName,
            actorRole: actorRole,
            action: 'Collateral Security Reactivated',
            collateralId: collateralId,
            details: `Collateral security ${colLabel} (${targetCol?.propertyType || 'Property'}) reactivated and restored to ACTIVE status by ${actorName}.`,
          };

          const updatedApp: ValuationApplication = {
            ...app,
            collateralsList: updatedCollateralsList,
            lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            auditLogs: [auditEntry, ...(app.auditLogs || [])],
          };

          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(`Collateral security ${collateralId} reactivated to active status.`);
  };

  // Mark Collateral as Waived Off
  const handleWaiveOffCollateral = (
    appId: string,
    collateralId: string,
    reason: string,
    remarks?: string
  ) => {
    const targetApp = applications.find((a) => a.id === appId);
    if (!targetApp) return;

    const targetCol = (targetApp.collateralsList || targetApp.collaterals || []).find(
      (c) => c.collateralId === collateralId
    );
    const auth = isActionPermittedForServiceBranch(
      targetApp,
      currentUser,
      branches,
      targetCol || collateralId
    );
    if (!auth.allowed) {
      showToast(
        auth.reason ||
          `Action restricted: Waive Off is permitted only by officers assigned to the Service Branch (${auth.serviceBranchCode}).`
      );
      return;
    }

    if (targetCol && (targetCol.isCancelled || targetCol.status === 'CANCELLED')) {
      showToast(`Collateral ${collateralId} is cancelled and cannot be waived off.`);
      return;
    }
    if (targetCol && (targetCol.isWaivedOff || targetCol.status === 'WAIVED_OFF')) {
      showToast(`Collateral ${collateralId} is already Waived Off.`);
      return;
    }

    const colIdx = (targetApp.collateralsList || targetApp.collaterals || []).findIndex(
      (c) => c.collateralId === collateralId
    );
    const colVendors =
      Array.isArray(targetCol?.assignedVendors) && targetCol.assignedVendors.length > 0
        ? targetCol.assignedVendors.map((v) => {
            const latest = (targetApp.assignedVendors || []).find(
              (a) =>
                (a.assignmentId && v.assignmentId && a.assignmentId === v.assignmentId) ||
                (a.requestId && v.requestId && a.requestId === v.requestId)
            );
            return { ...v, ...(latest || {}) };
          })
        : (targetApp.assignedVendors || []).filter(
            (v) => v.collateralId === collateralId || (!v.collateralId && colIdx <= 0)
          );
    const hasActiveAgency = colVendors.some((v) => !isAssignmentCancelled(v));
    if (hasActiveAgency) {
      showToast(
        `Waive Off restricted: Collateral ${collateralId} has active agency assignment(s). Waive Off is only enabled when no agency is assigned or all assigned agencies are cancelled.`
      );
      return;
    }

    const actorName = currentUser?.name || 'Bank Credit Desk';
    const actorRole = currentUser?.designation || currentUser?.role || 'Credit Approver';
    const nowStr = new Date().toLocaleString('en-IN');

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id !== appId) return app;
        const baseCollaterals =
          app.collateralsList && app.collateralsList.length > 0
            ? app.collateralsList
            : [
                {
                  collateralId: app.collateralId || 'COL-001',
                  collateralNumber: app.collateralNumber || app.collateralId || 'COL-001',
                  propertyType: app.collateral?.propertyType || 'Residential Apartment',
                  propertyAddress: app.collateral?.propertyAddress || '',
                  city: app.collateral?.city || '',
                  state: app.collateral?.state,
                  pinCode: app.collateral?.pinCode,
                  serviceBranchCode: app.serviceBranchCode,
                  serviceBranchName: app.serviceBranchName,
                  isCrossBranchService: app.isCrossBranchService,
                  assignedVendors: app.assignedVendors || [],
                },
              ];

        const matchedCol = baseCollaterals.find((c) => c.collateralId === collateralId);
        const colLabel = matchedCol?.collateralNumber || matchedCol?.collateralId || collateralId;

        const updatedCollateralsList = baseCollaterals.map((col) => {
          if (col.collateralId === collateralId) {
            return {
              ...col,
              status: 'WAIVED_OFF',
              isWaivedOff: true,
              waivedOffAt: nowStr,
              waivedOffBy: `${actorName} (${actorRole})`,
              waiveOffReason: reason,
              waiveOffRemarks: remarks || '',
            };
          }
          return col;
        });

        const updatedCollaterals = app.collaterals
          ? app.collaterals.map((col) =>
              col.collateralId === collateralId
                ? {
                    ...col,
                    status: 'WAIVED_OFF',
                    isWaivedOff: true,
                    waivedOffAt: nowStr,
                    waivedOffBy: `${actorName} (${actorRole})`,
                    waiveOffReason: reason,
                    waiveOffRemarks: remarks || '',
                  }
                : col
            )
          : app.collaterals;

        const auditEntry: AuditLogItem = {
          id: `LOG-WAIVE-COL-${Date.now()}`,
          timestamp: nowStr,
          actor: actorName,
          actorRole: actorRole,
          action: 'Collateral Valuation Waived Off',
          collateralId: collateralId,
          details: `Collateral security ${colLabel} (${matchedCol?.propertyType || app.collateral?.propertyType || 'Property'}) marked as WAIVED OFF by ${actorName}. Reason: "${reason}".${remarks ? ` Remarks: "${remarks}".` : ''} Agency assignment, Reopen, Reallocate, Accept, and View Report actions frozen.`,
        };

        const updatedApp: ValuationApplication = {
          ...app,
          collateralsList: updatedCollateralsList,
          ...(updatedCollaterals ? { collaterals: updatedCollaterals } : {}),
          lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          auditLogs: [auditEntry, ...(app.auditLogs || [])],
        };

        syncApplicationDoc(updatedApp);
        return updatedApp;
      })
    );

    showToast(`Collateral ${collateralId} marked as Waived Off. Agency assignment & actions frozen.`);
  };

  const handleUpdateLosStatus = (appId: string, newStatus: LosApplicationStatus) => {
    const actorName = currentUser?.name || 'LOS Sync Gateway';
    const actorRole = currentUser?.designation || 'System Integration';

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const oldStatus = app.losStatus || 'WIP';
          const updatedApp: ValuationApplication = {
            ...app,
            losStatus: newStatus,
            lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: `LOS Application Status Updated`,
                details: `Status synced/updated from '${oldStatus}' to '${newStatus}'. ${
                  newStatus === 'WIP'
                    ? 'Revisions & agency allocations enabled.'
                    : newStatus === 'Approved'
                    ? 'Agency initiation and revisions locked under Credit Risk Policy.'
                    : 'Account Disbursed. Subsequent valuation requests for reappraisal enabled.'
                }`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(`LOS status updated to '${newStatus}' for application ${appId}.`);
  };

  const [editModalInitialTab, setEditModalInitialTab] = useState<'customer' | 'loan' | 'collateral'>('customer');
  const [editModalInitialCollateralIdx, setEditModalInitialCollateralIdx] = useState<number>(0);
  const [editingCollateralState, setEditingCollateralState] = useState<{
    app: ValuationApplication;
    collateralIdx: number;
  } | null>(null);

  const handleEditApplication = (
    app: ValuationApplication,
    tab: 'customer' | 'loan' | 'collateral' | 'lifecycle' = 'customer',
    collateralIdx = 0
  ) => {
    if (tab === 'collateral') {
      setEditingCollateralState({ app, collateralIdx });
      setEditingApplication(null);
    } else {
      setEditingApplication(app);
      setEditModalInitialTab(tab === 'lifecycle' ? 'customer' : tab);
      setEditModalInitialCollateralIdx(collateralIdx);
    }
  };

  const handleEditCollateral = (app: ValuationApplication, collateralIdx = 0) => {
    setEditingCollateralState({ app, collateralIdx });
  };

  const handleSaveEditedCollateral = async (updatedApp: ValuationApplication) => {
    setApplications((prev) => prev.map((a) => (a.id === updatedApp.id ? updatedApp : a)));
    showToast(`Collateral security details for ${updatedApp.id} updated successfully.`);
    try {
      await syncApplicationDoc(updatedApp);
    } catch (err) {
      console.error('Error syncing edited collateral:', err);
    }
    setEditingCollateralState(null);
  };

  const handleSaveEditedApplication = async (updatedApp: ValuationApplication) => {
    setApplications((prev) => prev.map((a) => (a.id === updatedApp.id ? updatedApp : a)));
    showToast(`Valuation record ${updatedApp.id} has been modified successfully.`);
    try {
      await syncApplicationDoc(updatedApp);
    } catch (err) {
      console.error('Error syncing edited application:', err);
    }
    setEditingApplication(null);
  };

  const handleDeleteApplication = async (appId: string) => {
    setApplications((prev) => prev.filter((a) => a.id !== appId));
    if (selectedAppId === appId) {
      setSelectedAppId(null);
    }
    showToast(`Valuation record ${appId} has been permanently deleted.`);
    try {
      await deleteApplicationDoc(appId);
    } catch (err) {
      console.error('Error deleting application document:', err);
    }
  };

  const handleInitiateReappraisal = (params: {
    appId: string;
    purpose?: string;
    reappraisalReason?: string;
    trancheNumber?: string;
    constructionMilestone?: string;
    trancheDisbursementAmount?: number;
    remarks?: string;
    targetCollateralId?: string;
    targetVendorId?: string;
    targetVendorName?: string;
  }) => {
    const sourceApp = applications.find((a) => a.id === params.appId);
    if (!sourceApp) {
      showToast('Source application not found.');
      return;
    }

    // Policy Rule Enforcement: Duplicate vendor selection prohibited between Initial Sanction and Subsequent Tranche
    if (params.targetVendorId && params.targetVendorId !== 'UNASSIGNED') {
      const isDuplicateOfInitialOrPrior =
        sourceApp.assignedVendors?.some((v) => v.parentVendorId === params.targetVendorId) ||
        sourceApp.vendor?.parentVendorId === params.targetVendorId ||
        sourceApp.previousInitiations?.some((p) =>
          p.assignedVendors?.some((v) => v.parentVendorId === params.targetVendorId)
        );

      if (isDuplicateOfInitialOrPrior) {
        showToast(
          `Duplicate vendor selection prohibited: This agency was already engaged in Initial Sanction or a previous tranche. Please select a distinct empanelled agency.`
        );
        return;
      }

      const activeConflict = applications.find((a) => {
        if (a.requestType !== 'SUBSEQUENT') return false;
        if (a.currentStage === 'COMPLETED') return false;
        const matchesCol =
          !params.targetCollateralId ||
          params.targetCollateralId === 'ALL' ||
          a.collateralId === params.targetCollateralId ||
          a.collateralsList?.some((c) => c.collateralId === params.targetCollateralId);
        if (!matchesCol) return false;
        const matchesVendor =
          a.assignedVendors?.some(
            (v) =>
              v.parentVendorId === params.targetVendorId ||
              (params.targetVendorName && v.agencyName.toLowerCase() === params.targetVendorName.toLowerCase())
          ) ||
          a.vendor?.parentVendorId === params.targetVendorId ||
          (params.targetVendorName && a.vendor?.agencyName.toLowerCase() === params.targetVendorName.toLowerCase());
        return Boolean(matchesVendor);
      });

      if (activeConflict) {
        showToast(
          `Policy Restriction: Only 1 subsequent valuation request can be active at a time for a particular collateral and vendor. Conflict with active request ${activeConflict.id}.`
        );
        return;
      }
    }

    const purposeSelected =
      params.purpose || params.reappraisalReason || 'Subsequent Tranche Disbursement';
    const actorName = currentUser?.name || 'Credit Operations';
    const actorRole = currentUser?.designation || 'Credit Approver';
    const newAppId = generateUniqueApplicationId(applications, fiApplications);
    const trancheLabel = params.trancheNumber || 'Subsequent 1';

    // Capture complete snapshot of previous initiation record for audit, comparison & billing reconciliation
    const previousSnapshot: PreviousInitiationRecord = {
      id: sourceApp.id,
      caseReferenceNumber: sourceApp.caseReferenceNumber || sourceApp.loan?.loanAppNo,
      sourceLosAppId: sourceApp.sourceLosAppId || sourceApp.id,
      requestType: sourceApp.requestType || 'INITIAL',
      initiationPurpose:
        sourceApp.initiationPurpose ||
        sourceApp.reappraisalReason ||
        'Initial Valuation for Loan Sanction',
      trancheNumber: sourceApp.trancheNumber || 'Initial Sanction',
      initiatedDate: sourceApp.createdAt,
      completedDate: sourceApp.lastUpdatedAt,
      stage: sourceApp.currentStage,
      losStatus: sourceApp.losStatus,
      benchmarkValue:
        sourceApp.previousAcceptedValue ||
        sourceApp.collateral?.financials?.fairMarketValue ||
        sourceApp.collateral?.estimatedFmv,
      fairMarketValue:
        sourceApp.collateral?.financials?.fairMarketValue || sourceApp.collateral?.estimatedFmv,
      realizableValue: sourceApp.collateral?.financials?.realizableValue,
      governmentGuidanceValue: sourceApp.collateral?.financials?.governmentGuidanceValue,
      distressValue: sourceApp.collateral?.financials?.distressValue,
      ratePerSqFt: sourceApp.collateral?.financials?.ratePerSqFt,
      builtUpAreaSqFt: sourceApp.collateral?.builtUpAreaSqFt,
      carpetAreaSqFt: sourceApp.collateral?.carpetAreaSqFt,
      collateralId: sourceApp.collateralId || 'COL-001',
      propertyType: sourceApp.collateral?.propertyType || 'Residential Apartment',
      propertyAddress: sourceApp.collateral?.propertyAddress,
      trancheDisbursementAmount: sourceApp.trancheDisbursementAmount,
      tatHoursElapsed: sourceApp.tatHoursElapsed,
      constructionMilestone: sourceApp.constructionMilestone,
      assignedVendors: (sourceApp.assignedVendors || []).map((asg, asgIdx) => ({
        assignmentId: asg.assignmentId || `ASG-${sourceApp.id.replace('APP-', '')}-${asgIdx + 1}`,
        requestId: asg.requestId || getAssignmentRequestId(asg, sourceApp.id, asgIdx, sourceApp),
        initiationCode: asg.initiationCode,
        parentVendorId: asg.parentVendorId,
        agencyName: asg.agencyName || asg.vendorName,
        vendorName: asg.vendorName || asg.agencyName,
        valuerName: asg.valuerName,
        valuerContact: asg.valuerContact,
        valuerEmail: asg.valuerEmail,
        status: asg.status || asg.vendorStatus,
        vendorStatus: asg.vendorStatus || asg.status,
        slaTargetHours: asg.slaTargetHours,
        inspectionDate: asg.inspectionDate,
        vendorFee: asg.vendorFee,
        fairMarketValue: asg.valuationAssessment?.fairMarketValue || asg.fairMarketValue,
        realizableValue: asg.valuationAssessment?.realizableValue || asg.realizableValue,
        submissionDate: asg.valuationAssessment?.submittedAt || asg.submissionDate,
        reportRefNumber: asg.reportRefNumber,
        remarks: asg.valuationAssessment?.remarks || asg.remarks,
        isCancelled: asg.isCancelled || asg.vendorStatus === 'Cancelled',
      })),
      invoices: (invoices || [])
        .filter((inv) => inv.appId === sourceApp.id)
        .map((inv) => ({
          invoiceId: inv.invoiceId,
          invoiceNumber: inv.invoiceNumber,
          vendorName: inv.vendorName,
          baseFee: inv.baseFee,
          totalAmount: inv.totalAmount,
          status: inv.status,
          initiationPurpose: inv.initiationPurpose || 'Initial Valuation for Loan Sanction',
        })),
      bankReviewRemarks: sourceApp.bankReviewRemarks,
      bankReviewer: sourceApp.bankReviewer,
    };

    const vendorObj = parentVendors.find((v) => v.parentVendorId === params.targetVendorId);
    const hasInitialVendor = Boolean(params.targetVendorId && params.targetVendorId !== 'UNASSIGNED');
    const initialAssignment = hasInitialVendor
      ? [
          {
            assignmentId: `ASG-${newAppId.replace('APP-', '')}-01`,
            parentVendorId: params.targetVendorId!,
            vendorName: params.targetVendorName || vendorObj?.agencyName || 'Valuation Agency',
            agencyName: params.targetVendorName || vendorObj?.agencyName || 'Valuation Agency',
            valuerName: vendorObj?.contactPerson || 'Lead Appraiser',
            valuerContact: vendorObj?.primaryPhone || '+91 98410 77219',
            valuerEmail: vendorObj?.primaryEmail || 'valuer@agency.com',
            assignedDate: new Date().toLocaleString('en-IN'),
            slaTargetHours: vendorObj?.slaHours || 24,
            slaDeadline: '24 Hours from Mandate Allocation',
            vendorStatus: 'Assigned',
            vendorFee: vendorObj?.baseFee || 7500,
            notes: `Subsequent Mandate (${trancheLabel}) [Target: ${params.targetCollateralId || sourceApp.collateralId || 'COL-001'}]`,
          },
        ]
      : [];

    const reappraisalApp: ValuationApplication = {
      ...sourceApp,
      id: newAppId,
      caseReferenceNumber: `${sourceApp.caseReferenceNumber || sourceApp.loan?.loanAppNo || sourceApp.id}/TR-${trancheLabel.replace(/\D/g, '') || '2'}`,
      requestType: 'SUBSEQUENT',
      initiationPurpose: purposeSelected,
      collateralId:
        params.targetCollateralId && params.targetCollateralId !== 'ALL'
          ? params.targetCollateralId
          : sourceApp.collateralId,
      losStatus: 'WIP', // Reappraisal starts in WIP
      sourceLosAppId: sourceApp.id,
      previousAcceptedRequestId: sourceApp.id,
      reappraisalReason: purposeSelected,
      trancheNumber: trancheLabel,
      constructionMilestone: params.constructionMilestone,
      trancheDisbursementAmount: params.trancheDisbursementAmount,
      currentStage: hasInitialVendor ? 'ASSIGNED_TO_VENDOR' : 'VENDOR_ASSIGNMENT_PENDING',
      slaStatus: 'WITHIN_SLA',
      tatHoursElapsed: 0,
      createdAt: new Date().toLocaleString(),
      lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      assignedVendors: initialAssignment,
      vendor: hasInitialVendor
        ? {
            vendorId: params.targetVendorId!,
            vendorName: params.targetVendorName || vendorObj?.agencyName || 'Valuation Agency',
            agencyName: params.targetVendorName || vendorObj?.agencyName || 'Valuation Agency',
            status: 'ASSIGNED',
            tatDays: 2,
            maxTatDays: 3,
            contactPerson: vendorObj?.contactPerson || 'Lead Appraiser',
            phone: vendorObj?.primaryPhone || '+91 98410 77219',
            rating: vendorObj?.rating || 4.5,
          }
        : {
            vendorId: 'PENDING',
            vendorName: 'Unassigned',
            agencyName: 'Unassigned',
            status: 'PENDING',
            tatDays: 2,
            maxTatDays: 3,
            contactPerson: 'Pending Allocation',
            phone: '',
            rating: 4.5,
          },
      billingInvoices: [], // Fresh billing invoices for reappraisal cycle - billing process remains identical
      previousInitiations: [
        previousSnapshot,
        ...(sourceApp.previousInitiations || []).filter(
          (p) =>
            p.id !== previousSnapshot.id ||
            (p.requestSetRefNumber && p.requestSetRefNumber !== previousSnapshot.requestSetRefNumber)
        ),
      ],
      subsequentInitiationIds: [],
      // Full unbroken audit trail carried forward and stored
      auditLogs: [
        {
          id: `LOG-${Date.now()}-SUB`,
          timestamp: new Date().toLocaleString('en-IN'),
          actor: actorName,
          actorRole: actorRole,
          action: 'Subsequent Valuation Request Initiated (Tranche / Reappraisal)',
          stageFrom: undefined,
          stageTo: hasInitialVendor ? 'ASSIGNED_TO_VENDOR' : 'VENDOR_ASSIGNMENT_PENDING',
          details: `Subsequent valuation request initiated from parent mandate ${sourceApp.id}. Tranche: ${trancheLabel}. Purpose: ${purposeSelected}. Target Security: ${params.targetCollateralId || sourceApp.collateralId || 'COL-001'}. Assigned Agency: ${params.targetVendorName || (hasInitialVendor ? vendorObj?.agencyName : 'Vendor Assignment Pending')}. Tranche Amount: ₹${(params.trancheDisbursementAmount || 0).toLocaleString('en-IN')}. Construction Milestone: ${params.constructionMilestone || 'N/A'}. All previous audit trail records maintained and carried forward. Remarks: ${params.remarks || 'None'}`,
        },
        ...(sourceApp.auditLogs || []),
      ],
    };

    // Update parent application with subsequent initiation pointer and log audit entry
    const updatedSourceApp: ValuationApplication = {
      ...sourceApp,
      subsequentInitiationIds: [newAppId, ...(sourceApp.subsequentInitiationIds || [])],
      lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      auditLogs: [
        {
          id: `LOG-${Date.now()}-PARENT-SUB`,
          timestamp: new Date().toLocaleString('en-IN'),
          actor: actorName,
          actorRole: actorRole,
          action: 'Subsequent Tranche Mandate Initiated',
          details: `Initiated subsequent request ${newAppId} (${trancheLabel}) for purpose: ${purposeSelected}. Target Security: ${params.targetCollateralId || sourceApp.collateralId}. Allocated Valuer: ${params.targetVendorName || 'Pending Allocation'}.`,
        },
        ...(sourceApp.auditLogs || []),
      ],
    };

    setApplications((prev) => [
      reappraisalApp,
      ...prev.map((a) => (a.id === sourceApp.id ? updatedSourceApp : a)),
    ]);
    syncApplicationDoc(reappraisalApp);
    syncApplicationDoc(updatedSourceApp);

    if (!fiApplications.some((f) => f.id === reappraisalApp.id)) {
      const companionFi = buildFiApplicationFromValuation(reappraisalApp, serviceTiers, actorName);
      setFiApplications((prev) => {
        if (prev.some((f) => f.id === companionFi.id)) return prev;
        const updated = [companionFi, ...prev];
        persistFiApplicationsList(updated);
        return updated;
      });
      syncFiApplicationDoc(companionFi);
    }

    setSelectedAppId(reappraisalApp.id);
    setCurrentMenu('valuation_process');
    showToast(
      `Reappraisal application ${reappraisalApp.id} (${trancheLabel}) initiated and synced for FI initiation.`
    );
  };

  const handleUpdateServiceBranch = (
    appId: string,
    serviceBranchCode: string,
    serviceBranchName: string,
    reason: string,
    remarks?: string,
    collateralId?: string
  ) => {
    const targetApp = applications.find((a) => a.id === appId);
    if (!targetApp) return;

    const targetColId =
      collateralId ||
      targetApp.collateralId ||
      targetApp.collateralsList?.[0]?.collateralId ||
      'COL-001';
    const targetCol = (targetApp.collateralsList || targetApp.collaterals || []).find(
      (c) => c.collateralId === targetColId
    );

    const auth = isActionPermittedForServiceBranch(
      targetApp,
      currentUser,
      branches,
      targetCol || targetColId
    );
    if (!auth.allowed) {
      showToast(auth.reason || 'Action frozen: Restricted to current Servicing Branch.');
      return;
    }

    if (targetCol && (targetCol.isWaivedOff || targetCol.status === 'WAIVED_OFF')) {
      showToast(`Reallocation Frozen: Collateral ${targetColId} has been Waived Off.`);
      return;
    }
    if (targetCol && (targetCol.isCancelled || targetCol.status === 'CANCELLED')) {
      showToast(`Reallocation Frozen: Collateral ${targetColId} is cancelled.`);
      return;
    }

    const colActiveVendors = (targetCol?.assignedVendors || []).filter(
      (v) => !isAssignmentCancelled(v)
    );
    if (colActiveVendors.length > 0) {
      showToast(`Service branch for ${targetColId} is locked because an agency has already been assigned.`);
      return;
    }

    const actorName = currentUser?.name || 'Bank Operations';
    const actorRole = currentUser?.designation || 'Operations Manager';
    const assignedAt = new Date().toLocaleString();

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const originCode = app.branchCode || app.loan?.branchCode || 'BLR-HSR';
          const isCross = serviceBranchCode !== originCode;

          const baseCollaterals =
            app.collateralsList && app.collateralsList.length > 0
              ? app.collateralsList
              : [
                  {
                    collateralId: app.collateralId || 'COL-001',
                    collateralNumber: app.collateralNumber || app.collateralId || 'COL-001',
                    propertyType: app.collateral?.propertyType || 'Residential Apartment',
                    propertyAddress: app.collateral?.propertyAddress || '',
                    city: app.collateral?.city || '',
                    state: app.collateral?.state,
                    pinCode: app.collateral?.pinCode,
                    assignedVendors: app.assignedVendors || [],
                  },
                ];

          const updatedCollateralsList = baseCollaterals.map((col) => {
            if (col.collateralId === targetColId) {
              return {
                ...col,
                serviceBranchCode,
                serviceBranchName,
                isCrossBranchService: isCross,
                serviceBranchRoutingReason: reason,
                serviceBranchAssignedAt: assignedAt,
                serviceBranchAssignedBy: actorName,
              };
            }
            return col;
          });

          const updatedCollaterals = app.collaterals
            ? app.collaterals.map((col) =>
                col.collateralId === targetColId
                  ? {
                      ...col,
                      serviceBranchCode,
                      serviceBranchName,
                      isCrossBranchService: isCross,
                      serviceBranchRoutingReason: reason,
                      serviceBranchAssignedAt: assignedAt,
                      serviceBranchAssignedBy: actorName,
                    }
                  : col
              )
            : app.collaterals;

          const isPrimaryOrSingle =
            !collateralId ||
            targetColId === app.collateralId ||
            updatedCollateralsList.length <= 1;

          const updatedApp: ValuationApplication = {
            ...app,
            collateralsList: updatedCollateralsList,
            ...(updatedCollaterals ? { collaterals: updatedCollaterals } : {}),
            ...(isPrimaryOrSingle
              ? {
                  serviceBranchCode,
                  serviceBranchName,
                  isCrossBranchService: isCross,
                  serviceBranchRoutingReason: reason,
                  serviceBranchAssignedAt: assignedAt,
                  serviceBranchAssignedBy: actorName,
                }
              : {}),
            lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: assignedAt,
                actor: actorName,
                actorRole: actorRole,
                collateralId: targetColId,
                action: isCross
                  ? `Cross-Location Service Branch Assigned (${targetColId})`
                  : `Servicing Branch Assigned (${targetColId})`,
                details: `Collateral ${targetColId} servicing branch configured as ${serviceBranchName} (${serviceBranchCode}). Cross-location: ${
                  isCross ? 'YES' : 'NO'
                }. Justification: ${reason}.${remarks ? ` Operational Instructions: ${remarks}` : ''}`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(`Servicing branch for ${targetColId} updated to ${serviceBranchName} (${serviceBranchCode}).`);
  };

  const handleSimulateLosInbound = () => {
    const actorName = 'LOS-API-Gateway';
    const actorRole = 'System Service';
    const randNum = Math.floor(10000 + Math.random() * 90000);
    const appId = generateUniqueApplicationId(applications, fiApplications);
    const loanAppNo = `LOS-HL-2026-${randNum}`;
    // Generate unique Case Reference Number for LOS API request
    const uniqueCaseRef = generateUniqueCaseReferenceNumber(applications, 'LOS-CRN');
    // Collateral number provided by LOS API integration
    const losCollateralNumber = generateUniqueCollateralNumber(applications, 'LOS-COL');

    const newApp: ValuationApplication = {
      id: appId,
      caseReferenceNumber: uniqueCaseRef,
      collateralId: losCollateralNumber,
      collateralNumber: losCollateralNumber,
      branchCode: 'BLR-HSR',
      branchName: 'Bengaluru - HSR Layout',
      serviceBranchCode: 'BLR-HSR',
      serviceBranchName: 'Bengaluru - HSR Layout',
      isCrossBranchService: false,
      serviceBranchRoutingReason: '',
      serviceBranchStatus: 'PENDING_CROSS_BRANCH_CHECK',
      sourceLosSystem: 'FinnOne Neo Retail',
      sourceLosAppId: loanAppNo,
      losStatus: 'WIP',
      requestType: 'INITIAL',
      initiationPurpose: 'Initial Valuation for Loan Sanction (Inbound LOS API Ingest)',
      assignmentType: 'SINGLE',
      assignedVendors: [], // Empty! Valuer assignment required post-creation
      vendor: undefined as any,
      customer: {
        id: `CUST-${randNum}`,
        name: 'Aditya & Priya Deshmukh',
        customerType: 'Individual',
        mobile: '+91 98201 44589',
        email: 'aditya.deshmukh@enterprise.in',
        address: 'Bandra West, Mumbai, Maharashtra',
        city: 'Mumbai',
        employmentType: 'Salaried',
      },
      loan: {
        loanAppNo: loanAppNo,
        caseReferenceNumber: uniqueCaseRef,
        loanProduct: 'Home Loan - Retail',
        requestedAmount: 14500000,
        sanctionedAmount: 13500000,
        tenureMonths: 240,
        interestRate: 8.55,
        proposedEmi: 117500,
        sourcingOfficer: 'Anand Kulkarni',
        sourcingOfficerContact: '+91 98450 12345',
        branchCode: 'BLR-HSR',
        branchName: 'Bengaluru - HSR Layout',
        branchCity: 'Bengaluru',
        branchManager: 'Suresh Menon',
      },
      collateral: {
        collateralId: losCollateralNumber,
        collateralNumber: losCollateralNumber,
        propertyType: 'Residential Apartment',
        propertyAddress: 'Flat 1402, Tower B, Bayview Enclave, BKC Road, Bandra East, Mumbai, Maharashtra, 400051',
        flatHouseNo: 'Flat 1402, Tower B',
        addressLine1: 'Bayview Enclave, BKC Road',
        addressLine2: 'Bandra East',
        landmark: 'Near Bandra Kurla Complex',
        city: 'Mumbai',
        state: 'Maharashtra',
        pinCode: '400051',
        builtUpAreaSqFt: 1850,
        carpetAreaSqFt: 1520,
        plotAreaSqFt: 0,
        constructionQuality: 'Class A (Premium)',
        ageOfBuildingYears: 2,
        numberOfFloors: 14,
        propertyUsage: 'Under Construction',
        financials: {
          fairMarketValue: 0,
          realizableValue: 0,
          distressValue: 0,
          governmentGuidanceValue: 12500000,
          ratePerSqFt: 0,
          marketability: 'High',
        },
        photos: [],
      },
      collateralsList: [
        {
          collateralId: losCollateralNumber,
          collateralNumber: losCollateralNumber,
          projectCategory: 'APF',
          propertyType: 'Residential Apartment',
          propertyAddress: 'Flat 1402, Tower B, Bayview Enclave, BKC Road, Bandra East, Mumbai, Maharashtra, 400051',
          flatHouseNo: 'Flat 1402, Tower B',
          addressLine1: 'Bayview Enclave, BKC Road',
          addressLine2: 'Bandra East',
          landmark: 'Near Bandra Kurla Complex',
          city: 'Mumbai',
          state: 'Maharashtra',
          pinCode: '400051',
          builtUpAreaSqFt: 1850,
          plotAreaSqFt: 0,
          carpetAreaSqFt: 1520,
          propertyUsage: 'Under Construction',
          assignedVendors: [],
        },
      ],
      currentStage: 'COLLATERAL_INITIATION',
      slaStatus: 'WITHIN_SLA',
      tatHoursElapsed: 0,
      tatMaxAllowedHours: 48,
      priority: 'HIGH',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      hasException: false,
      documents: [
        {
          id: `DOC-LOS-${Date.now()}`,
          title: 'LOS Loan Application Sanction Sheet',
          category: 'KYC & Loan',
          fileName: `LOS_Sanction_Advice_${loanAppNo}.pdf`,
          fileSize: '1.2 MB',
          fileType: 'PDF',
          uploadedBy: 'LOS System Gateway',
          uploadedRole: 'Automated API Webhook',
          uploadedAt: new Date().toLocaleString(),
          verificationStatus: 'Verified',
          isMandatory: true,
          sharedWithVendors: true,
        },
      ],
      queries: [],
      auditLogs: [
        {
          id: `LOG-LOS-${Date.now()}`,
          timestamp: new Date().toLocaleString(),
          actor: actorName,
          actorRole: actorRole,
          action: 'Valuation Request Created via LOS Integration API',
          details: `Loan Application ${loanAppNo} ingested automatically from FinnOne Neo Retail. Collateral located in Mumbai (Maharashtra). Post-creation actions pending: 1) Cross-location service branch routing, 2) Technical document upload, 3) Empanelled valuer agency assignment.`,
        },
      ],
    };

    setApplications((prev) => [newApp, ...prev]);
    syncApplicationDoc(newApp);

    if (!fiApplications.some((f) => f.id === newApp.id)) {
      const companionFi = buildFiApplicationFromValuation(newApp, serviceTiers, actorName);
      setFiApplications((prev) => {
        if (prev.some((f) => f.id === companionFi.id)) return prev;
        const updated = [companionFi, ...prev];
        persistFiApplicationsList(updated);
        return updated;
      });
      syncFiApplicationDoc(companionFi);
    }

    setSelectedAppId(newApp.id);
    setCurrentMenu('valuation_process');
    showToast(
      `Inbound LOS Request ${newApp.id} created and staged for both Valuation and FI initiation.`
    );
  };

  const handleUpdateStage = (newStage: WorkflowStage) => {
    const targetAppId =
      selectedAppId ||
      (billingAppDetailModal?.domain === 'VALUATION' ? billingAppDetailModal.appId : null);
    if (!targetAppId) return;
    const actorName = currentUser?.name || 'Bank Operations';
    const actorRole = currentUser?.designation || 'Operations User';

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === targetAppId) {
          const updatedApp: ValuationApplication = {
            ...app,
            currentStage: newStage,
            lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: `Stage transitioned to ${newStage}`,
                details: `Workflow stage updated manually.`,
              },
              ...app.auditLogs,
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );
    showToast(`Application ${targetAppId} updated to ${newStage}.`);
  };

  // Vendor Action Handlers
  const handleVendorAcknowledge = (
    appId: string,
    assignmentId: string,
    inspectionDate?: string,
    inspectionTimeSlot?: string,
    notes?: string,
    collateralId?: string
  ) => {
    const actorName = currentUser?.name || 'Empanelled Valuer';
    const actorRole = currentUser?.designation || 'Vendor Valuer';

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          // Gather all assignments across application level and all collaterals
          const allCurrentVendors: VendorAssignment[] = [];
          const seen = new Set<string>();
          const addAsg = (v?: VendorAssignment, cId?: string) => {
            if (!v) return;
            const effectiveColId = v.collateralId || cId;
            const key = v.assignmentId || `${v.parentVendorId}-${effectiveColId}`;
            if (!seen.has(key)) {
              seen.add(key);
              allCurrentVendors.push({ ...v, collateralId: effectiveColId });
            }
          };

          (app.assignedVendors || []).forEach((v) => addAsg(v));
          if (app.vendor) addAsg(app.vendor);
          (app.collateralsList || []).forEach((col) => {
            (col.assignedVendors || []).forEach((v) => addAsg(v, col.collateralId));
          });
          (app.collaterals || []).forEach((col) => {
            (col.assignedVendors || []).forEach((v) => addAsg(v, col.collateralId));
          });

          // Match the target assignment
          const targetAsg =
            allCurrentVendors.find((v) => assignmentId && v.assignmentId === assignmentId) ||
            allCurrentVendors.find(
              (v) =>
                (collateralId ? v.collateralId === collateralId : true) &&
                (v.parentVendorId === currentUser?.parentVendorId ||
                  (currentUser?.agencyName && v.agencyName?.toLowerCase() === currentUser.agencyName.toLowerCase()))
            ) ||
            allCurrentVendors.find((v) => v.parentVendorId === currentUser?.parentVendorId) ||
            allCurrentVendors[0];

          const targetColId = collateralId || targetAsg?.collateralId || app.collateralId || 'COL-001';
          const effAssignmentId = targetAsg?.assignmentId || assignmentId;
          const targetParentVendorId = targetAsg?.parentVendorId || currentUser?.parentVendorId;

          // Update assignedVendors array
          const updatedAssignedVendors = (allCurrentVendors.length > 0 ? allCurrentVendors : (app.assignedVendors || [])).map((asg) => {
            const isMatch =
              (effAssignmentId && asg.assignmentId === effAssignmentId) ||
              (targetParentVendorId &&
                asg.parentVendorId === targetParentVendorId &&
                (!targetColId || asg.collateralId === targetColId || allCurrentVendors.length === 1)) ||
              (currentUser?.parentVendorId &&
                asg.parentVendorId === currentUser.parentVendorId &&
                (!targetColId || asg.collateralId === targetColId));

            if (isMatch) {
              const nextStatus = inspectionDate ? ('Site Inspection Scheduled' as const) : ('Acknowledged' as const);
              return {
                ...asg,
                vendorStatus: nextStatus,
                acknowledgedDate: new Date().toISOString().split('T')[0],
                inspectionDate: inspectionDate || asg.inspectionDate,
                inspectionTimeSlot: inspectionTimeSlot || asg.inspectionTimeSlot,
                scheduleNotes: notes || asg.scheduleNotes,
              };
            }
            return asg;
          });

          // Fallback guarantee: if none were updated, update at least one
          if (!updatedAssignedVendors.some((v) => v.vendorStatus === 'Acknowledged' || v.vendorStatus === 'Site Inspection Scheduled')) {
            if (updatedAssignedVendors.length > 0) {
              const nextStatus = inspectionDate ? ('Site Inspection Scheduled' as const) : ('Acknowledged' as const);
              updatedAssignedVendors[0] = {
                ...updatedAssignedVendors[0],
                vendorStatus: nextStatus,
                acknowledgedDate: new Date().toISOString().split('T')[0],
                inspectionDate: inspectionDate || updatedAssignedVendors[0].inspectionDate,
                inspectionTimeSlot: inspectionTimeSlot || updatedAssignedVendors[0].inspectionTimeSlot,
                scheduleNotes: notes || updatedAssignedVendors[0].scheduleNotes,
              };
            }
          }

          const newStage =
            inspectionDate
              ? 'VALUATION_IN_PROGRESS'
              : (app.currentStage === 'COLLATERAL_INITIATION' ||
                 app.currentStage === 'VENDOR_ASSIGNED' ||
                 app.currentStage === 'VENDOR_ASSIGNMENT_PENDING'
                  ? 'VENDOR_ACKNOWLEDGED'
                  : app.currentStage);

          const updatedPrimaryVendor =
            updatedAssignedVendors.find((v) => v.vendorStatus === 'Site Inspection Scheduled' || v.vendorStatus === 'Acknowledged') ||
            updatedAssignedVendors[0] ||
            app.vendor;

          // Update collateralsList
          const updatedCollateralsList = (app.collateralsList || []).map((col) => {
            const isTargetCol = col.collateralId === targetColId || (app.collateralsList || []).length === 1;
            const existingColVendors = Array.isArray(col.assignedVendors) && col.assignedVendors.length > 0
              ? col.assignedVendors
              : updatedAssignedVendors.filter((v) => v.collateralId === col.collateralId || (!v.collateralId && isTargetCol));

            const updatedColVendors = existingColVendors.map((asg) => {
              const isMatch =
                (effAssignmentId && asg.assignmentId === effAssignmentId) ||
                (isTargetCol &&
                  ((targetParentVendorId && asg.parentVendorId === targetParentVendorId) ||
                    (currentUser?.parentVendorId && asg.parentVendorId === currentUser.parentVendorId)));

              if (isMatch) {
                const nextStatus = inspectionDate ? ('Site Inspection Scheduled' as const) : ('Acknowledged' as const);
                return {
                  ...asg,
                  vendorStatus: nextStatus,
                  acknowledgedDate: new Date().toISOString().split('T')[0],
                  inspectionDate: inspectionDate || asg.inspectionDate,
                  inspectionTimeSlot: inspectionTimeSlot || asg.inspectionTimeSlot,
                  scheduleNotes: notes || asg.scheduleNotes,
                };
              }
              return asg;
            });

            // If this is target collateral and none were updated, ensure the first is updated
            if (isTargetCol && !updatedColVendors.some((v) => v.vendorStatus === 'Acknowledged' || v.vendorStatus === 'Site Inspection Scheduled') && updatedColVendors.length > 0) {
              const nextStatus = inspectionDate ? ('Site Inspection Scheduled' as const) : ('Acknowledged' as const);
              updatedColVendors[0] = {
                ...updatedColVendors[0],
                vendorStatus: nextStatus,
                acknowledgedDate: new Date().toISOString().split('T')[0],
                inspectionDate: inspectionDate || updatedColVendors[0].inspectionDate,
                inspectionTimeSlot: inspectionTimeSlot || updatedColVendors[0].inspectionTimeSlot,
                scheduleNotes: notes || updatedColVendors[0].scheduleNotes,
              };
            }

            return {
              ...col,
              assignedVendors: updatedColVendors,
            };
          });

          const updatedApp: ValuationApplication = {
            ...app,
            collateralsList: updatedCollateralsList.length > 0 ? updatedCollateralsList : app.collateralsList,
            collaterals: updatedCollateralsList.length > 0 ? updatedCollateralsList : app.collaterals,
            assignedVendors: updatedAssignedVendors,
            vendor: updatedPrimaryVendor,
            currentStage: newStage,
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: 'Mandate Acknowledged',
                details: `Valuation mandate acknowledged by ${actorName}.${
                  inspectionDate ? ` Site inspection scheduled for ${inspectionDate} (${inspectionTimeSlot || 'General Slot'}). Notes: ${notes || 'N/A'}` : ' Site visit scheduling in progress.'
                }`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    setVendorActionTarget(null);
    showToast(
      `Mandate acknowledged successfully.${inspectionDate ? ` Site visit scheduled for ${inspectionDate}.` : ''} You can now submit your appraisal report or raise clarifications.`
    );
  };

  // Revocation & Vendor Cancellation Handlers
  const handleRevokeApplication = (appId: string, reason: string) => {
    const actorName = currentUser?.name || 'Bank Operations';
    const actorRole = currentUser?.designation || 'Operations User';

    const targetApp = applications.find((a) => a.id === appId);
    if (!targetApp) return;

    const auth = isActionPermittedForServiceBranch(targetApp, currentUser, branches);
    if (!auth.allowed) {
      showToast(
        auth.reason ||
          `Action restricted: Revocation is permitted only by officers assigned to the Service Branch (${auth.serviceBranchCode}).`
      );
      return;
    }

    // Check if any vendor has already acknowledged
    const hasAcknowledged = (targetApp.assignedVendors || []).some(
      (v) =>
        v.vendorStatus === 'Acknowledged' ||
        v.vendorStatus === 'Site Inspection Scheduled' ||
        v.vendorStatus === 'Report Submitted'
    );

    if (hasAcknowledged) {
      showToast(`Cannot revoke request ${appId}: One or more vendors have already acknowledged the assignment.`);
      return;
    }

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const cancelledVendors = (app.assignedVendors || []).map((asg) => ({
            ...asg,
            vendorStatus: 'Cancelled' as const,
          }));

          const updatedApp: ValuationApplication = {
            ...app,
            currentStage: 'REVOKED' as WorkflowStage,
            assignedVendors: cancelledVendors,
            lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: 'Valuation Request Revoked by Bank',
                details: `Request revoked prior to vendor acknowledgment. Reason: ${reason}`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(`Valuation request ${appId} has been revoked.`);
  };

  const handleCancelVendor = (appId: string, assignmentId: string, reason: string) => {
    const actorName = currentUser?.name || 'Bank Operations';
    const actorRole = currentUser?.designation || 'Operations User';

    const targetApp = applications.find((a) => a.id === appId);
    if (!targetApp) return;

    const isMatchingAsg = (v: VendorAssignment) =>
      v.assignmentId === assignmentId ||
      v.requestId === assignmentId ||
      getAssignmentRequestId(v, appId) === assignmentId;

    const targetAsg = (targetApp.assignedVendors || []).find(isMatchingAsg);
    const targetColId = targetAsg?.collateralId || targetApp.collateralId;
    const auth = isActionPermittedForServiceBranch(targetApp, currentUser, branches, targetColId);
    if (!auth.allowed) {
      showToast(
        auth.reason ||
          `Action restricted: Valuer cancellation is permitted only by officers assigned to the Service Branch (${auth.serviceBranchCode}).`
      );
      return;
    }
    if (
      targetAsg &&
      (targetAsg.vendorStatus === 'Acknowledged' ||
        targetAsg.vendorStatus === 'Site Inspection Scheduled' ||
        targetAsg.vendorStatus === 'Report Submitted')
    ) {
      showToast(`Cannot cancel vendor ${targetAsg.agencyName}: Vendor has already acknowledged the request.`);
      return;
    }

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const updatedVendors = (app.assignedVendors || []).map((asg) => {
            if (isMatchingAsg(asg)) {
              return {
                ...asg,
                vendorStatus: 'Cancelled' as const,
                isCancelled: true,
                cancelledAt: new Date().toISOString(),
                cancelledBy: actorName,
                cancellationReason: reason,
              };
            }
            return asg;
          });

          const updatedCollateralsList = (app.collateralsList || []).map((col) => {
            const existingColVendors = Array.isArray(col.assignedVendors) && col.assignedVendors.length > 0
              ? col.assignedVendors
              : updatedVendors.filter((v) => v.collateralId === col.collateralId);

            const updatedColVendors = existingColVendors.map((asg) => {
              if (isMatchingAsg(asg)) {
                return {
                  ...asg,
                  vendorStatus: 'Cancelled' as const,
                  isCancelled: true,
                  cancelledAt: new Date().toISOString(),
                  cancelledBy: actorName,
                  cancellationReason: reason,
                };
              }
              return asg;
            });
            return {
              ...col,
              assignedVendors: updatedColVendors,
            };
          });

          // Sync primary vendor to an active vendor if available
          const primaryActive = updatedVendors.find((v) => !isAssignmentCancelled(v)) || updatedVendors[0];

          const updatedApp: ValuationApplication = {
            ...app,
            vendor: primaryActive || app.vendor,
            assignedVendors: updatedVendors,
            collateralsList: updatedCollateralsList.length > 0 ? updatedCollateralsList : app.collateralsList,
            collaterals: updatedCollateralsList.length > 0 ? updatedCollateralsList : app.collaterals,
            lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: `Vendor Assignment Cancelled`,
                details: `Cancelled vendor assignment (${targetAsg?.agencyName || assignmentId}). Reason: ${reason}. All further actions for this agency locked.`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(`Vendor assignment cancelled for ${targetAsg?.agencyName || 'agency'}. Actions are now inactive.`);
  };

  const handleRequestReportRevision = (
    appId: string,
    assignmentId: string,
    reasonCategory: string,
    remarks: string
  ) => {
    const actorName = currentUser?.name || 'Bank Approver';
    const actorRole = currentUser?.designation || 'Credit Risk Approver';

    const targetApp = applications.find((a) => a.id === appId);
    if (!targetApp) return;

    // RULE 1: Verify Final Acceptance has not been completed
    if (targetApp.isPermanentlyClosed || targetApp.currentStage === 'ACCEPTED') {
      showToast('Validation Error: Request has already completed Final Acceptance. Reopening is permanently locked.');
      return;
    }

    const matchedAsgForBranch = (targetApp.assignedVendors || []).find(
      (v) =>
        v.assignmentId === assignmentId ||
        v.requestId === assignmentId ||
        getAssignmentRequestId(v, targetApp.id) === assignmentId
    );
    const targetColForReopen = (targetApp.collateralsList || targetApp.collaterals || []).find(
      (c) => c.collateralId === (matchedAsgForBranch?.collateralId || targetApp.collateralId)
    );
    if (targetColForReopen && (targetColForReopen.isWaivedOff || targetColForReopen.status === 'WAIVED_OFF')) {
      showToast(`Action Restricted: Collateral ${targetColForReopen.collateralId} is Waived Off and cannot be reopened.`);
      return;
    }

    const auth = isActionPermittedForServiceBranch(
      targetApp,
      currentUser,
      branches,
      targetColForReopen || matchedAsgForBranch?.collateralId || targetApp.collateralId
    );
    if (!auth.allowed) {
      showToast(
        auth.reason ||
          `Action restricted: Mandate reopen can only be performed by officers assigned to the Service Branch (${auth.serviceBranchCode}).`
      );
      return;
    }

    // Processing Cycle & Reopen ID generation
    const currentCycleNumber = targetApp.cycleNumber || 1;
    const nextCycleNumber = currentCycleNumber + 1;
    const newReopenId = generateReopenId(targetApp.id, nextCycleNumber);

    // Identify target assignment
    const isTargetAssignment = (v?: Partial<VendorAssignment> | null) => {
      if (!v) return false;
      if (!assignmentId) return true;
      const cleanTarget = assignmentId.trim().toLowerCase();
      const asgId = (v.assignmentId || '').trim().toLowerCase();
      const reqId = (v.requestId || '').trim().toLowerCase();
      const computedReqId = getAssignmentRequestId(v, targetApp.id).trim().toLowerCase();
      if (asgId === cleanTarget || reqId === cleanTarget || computedReqId === cleanTarget) {
        return true;
      }
      const pureTarget = cleanTarget.replace(/^(val-|fiv-|req-|fi-req-|asg-|fi-asg-)/i, '');
      const pureAsg = asgId.replace(/^(val-|fiv-|req-|fi-req-|asg-|fi-asg-)/i, '');
      const pureReq = reqId.replace(/^(val-|fiv-|req-|fi-req-|asg-|fi-asg-)/i, '');
      if (pureTarget && (pureTarget === pureAsg || pureTarget === pureReq)) {
        return true;
      }
      if (
        (asgId && (cleanTarget.includes(asgId) || asgId.includes(cleanTarget))) ||
        (reqId && (cleanTarget.includes(reqId) || reqId.includes(cleanTarget))) ||
        (computedReqId && (cleanTarget.includes(computedReqId) || computedReqId.includes(cleanTarget)))
      ) {
        return true;
      }
      return false;
    };

    const targetAsg =
      (targetApp.assignedVendors || []).find(isTargetAssignment) ||
      targetApp.assignedVendors?.[0] ||
      targetApp.vendor;
    const canonicalReqId = getAssignmentRequestId(targetAsg, targetApp.id, 0, targetApp);

    // Table 2: Record in Request_Reopen_History
    const newReopenRecord: RequestReopenHistory = {
      id: newReopenId,
      reopenId: newReopenId,
      requestId: canonicalReqId,
      applicationId: targetApp.id,
      collateralId: targetAsg?.collateralId || targetApp.collateralId || 'COL-001',
      collateralName: targetApp.collateral?.propertyType
        ? `${targetAsg?.collateralId || 'COL-001'} - ${targetApp.collateral.propertyType}`
        : 'Collateral Property',
      cycleNumber: nextCycleNumber,
      reasonCategory: reasonCategory,
      remarks: remarks,
      reopenedByUserId: currentUser?.id || 'USR-BANK-APPROVER',
      reopenedByName: actorName,
      reopenedByRole: actorRole,
      reopenedAt: new Date().toLocaleString('en-IN'),
      previousReportVersion: targetApp.currentReportVersion || getVersionLabelForCycle(currentCycleNumber),
      previousFmv:
        targetAsg?.valuationAssessment?.fairMarketValue ||
        targetAsg?.fairMarketValue ||
        targetApp.collateral?.financials?.fairMarketValue,
      targetAgencyId: targetAsg?.parentVendorId || 'AGENCY',
      targetAgencyName: targetAsg?.agencyName || 'Empanelled Valuer Agency',
      createdAt: new Date().toLocaleString('en-IN'),
    };
    setReopenHistoryList((prev) => [newReopenRecord, ...prev]);

    // Table 4: Record in SLA_Event_History (PAUSE SLA on reopen)
    const newSlaPauseEvent: SlaEventHistory = {
      id: generateSlaEventId(canonicalReqId),
      eventId: generateSlaEventId(canonicalReqId),
      requestId: canonicalReqId,
      applicationId: targetApp.id,
      cycleNumber: nextCycleNumber,
      eventType: 'PAUSE',
      timestamp: new Date().toLocaleString('en-IN'),
      actorName: actorName,
      actorRole: actorRole,
      remarks: `Request reopened (${newReopenId}) for: ${reasonCategory}. SLA timer PAUSED pending valuer rework for Cycle ${nextCycleNumber}.`,
      remainingTargetHours: 12,
    };
    setSlaEventsList((prev) => [newSlaPauseEvent, ...prev]);

    // Table 1: Update Service_Request details & cycle status
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          let didUpdateVendors = false;
          const updatedVendors = (app.assignedVendors || []).map((v) => {
            if (isTargetAssignment(v) || (!didUpdateVendors && (app.assignedVendors || []).length === 1)) {
              didUpdateVendors = true;
              return {
                ...v,
                vendorStatus: 'In Progress' as const,
                isReopened: true,
                reopenResolved: false,
                isAccepted: false,
                isValuationAccepted: false,
                reportSubmittedDate: undefined,
                reopenedAt: new Date().toLocaleString('en-IN'),
                reopenedBy: `${actorName} (${actorRole})`,
                revisionStatus: 'Reopened' as const,
                revisionRequested: true,
                revisionReasonCategory: reasonCategory,
                revisionRemarks: remarks,
                revisionRequestedAt: new Date().toLocaleString('en-IN'),
                revisionCount: ((v as any).revisionCount || 0) + 1,
                cycleNumber: nextCycleNumber,
                currentReportVersion: getVersionLabelForCycle(nextCycleNumber),
                reopenDetails: {
                  reopenedAt: new Date().toLocaleString('en-IN'),
                  reopenedBy: `${actorName} (${actorRole})`,
                  reasonCategory,
                  remarks,
                  reopenId: newReopenId,
                },
              };
            }
            return v;
          });

          let updatedAppVendor = app.vendor;
          if (app.vendor && (isTargetAssignment(app.vendor) || (app.assignedVendors || []).length === 0)) {
            updatedAppVendor = {
              ...app.vendor,
              vendorStatus: 'In Progress' as const,
              isReopened: true,
              reopenResolved: false,
              isAccepted: false,
              isValuationAccepted: false,
              reportSubmittedDate: undefined,
              reopenedAt: new Date().toLocaleString('en-IN'),
              reopenedBy: `${actorName} (${actorRole})`,
              revisionStatus: 'Reopened' as const,
              revisionRequested: true,
              revisionReasonCategory: reasonCategory,
              revisionRemarks: remarks,
              revisionRequestedAt: new Date().toLocaleString('en-IN'),
              revisionCount: ((app.vendor as any).revisionCount || 0) + 1,
              cycleNumber: nextCycleNumber,
              currentReportVersion: getVersionLabelForCycle(nextCycleNumber),
              reopenDetails: {
                reopenedAt: new Date().toLocaleString('en-IN'),
                reopenedBy: `${actorName} (${actorRole})`,
                reasonCategory,
                remarks,
                reopenId: newReopenId,
              },
            };
          }

          const updatedCollateralsList = (app.collateralsList || []).map((col) => {
            const existingColVendors = Array.isArray(col.assignedVendors) && col.assignedVendors.length > 0
              ? col.assignedVendors
              : updatedVendors.filter((v) => v.collateralId === col.collateralId);

            let hasTargetInThisCol = false;
            const updatedColVendors = existingColVendors.map((asg) => {
              if (isTargetAssignment(asg) || (!hasTargetInThisCol && existingColVendors.length === 1)) {
                hasTargetInThisCol = true;
                return {
                  ...asg,
                  vendorStatus: 'In Progress' as const,
                  isReopened: true,
                  reopenResolved: false,
                  isAccepted: false,
                  isValuationAccepted: false,
                  reportSubmittedDate: undefined,
                  reopenedAt: new Date().toLocaleString('en-IN'),
                  reopenedBy: `${actorName} (${actorRole})`,
                  revisionStatus: 'Reopened' as const,
                  revisionRequested: true,
                  revisionReasonCategory: reasonCategory,
                  revisionRemarks: remarks,
                  revisionRequestedAt: new Date().toLocaleString('en-IN'),
                  revisionCount: ((asg as any).revisionCount || 0) + 1,
                  cycleNumber: nextCycleNumber,
                  currentReportVersion: getVersionLabelForCycle(nextCycleNumber),
                  reopenDetails: {
                    reopenedAt: new Date().toLocaleString('en-IN'),
                    reopenedBy: `${actorName} (${actorRole})`,
                    reasonCategory,
                    remarks,
                    reopenId: newReopenId,
                  },
                };
              }
              return asg;
            });

            return {
              ...col,
              status: hasTargetInThisCol ? 'Pending Agency Reports' : col.status,
              valuationStatus: hasTargetInThisCol ? 'Pending Agency Reports' : (col as any).valuationStatus,
              assignedVendors: updatedColVendors,
            };
          });

          const updatedApp: ValuationApplication = {
            ...app,
            currentStage: 'VALUATION_IN_PROGRESS',
            status: 'Reopened',
            stage: 'Reopened',
            cycleNumber: nextCycleNumber,
            currentReportVersion: getVersionLabelForCycle(nextCycleNumber),
            vendor: updatedAppVendor,
            assignedVendors: updatedVendors,
            collateralsList: updatedCollateralsList.length > 0 ? updatedCollateralsList : app.collateralsList,
            collaterals: updatedCollateralsList.length > 0 ? updatedCollateralsList : app.collaterals,
            queries: (app.queries || []).filter(
              (q) => !q.id.startsWith('QRY-REOPEN') && !q.subject?.includes('[Reopened]')
            ),
            lastUpdatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            auditLogs: [
              {
                id: `LOG-REOPEN-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: `Valuation Request Reopened (Cycle ${nextCycleNumber} Initiated)`,
                details: `Reopen ID [${newReopenId}] generated. Mandate for [${canonicalReqId}] returned to valuer for reconsideration. Reason: ${reasonCategory}. Remarks: ${remarks}. SLA Paused.`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(`Request ${canonicalReqId} Reopened (Reopen ID: ${newReopenId}). Processing Cycle ${nextCycleNumber} initiated. SLA paused.`);
  };

  // Billing Handlers
  const handleValidateInvoice = (
    invoiceId: string,
    action: 'APPROVE' | 'DISPUTE',
    remarks: string,
    paymentRef?: string
  ) => {
    const actorName = currentUser?.name || 'Bank Admin';
    const nowStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    let targetAppId = '';

    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.invoiceId === invoiceId) {
          targetAppId = inv.appId;
          const updatedInv: BillingInvoice = {
            ...inv,
            status: action === 'APPROVE' ? ('SETTLED' as const) : ('DISPUTED' as const),
            validatedBy: `${actorName} (${currentUser?.designation || 'Credit Risk Approver'})`,
            validatedAt: nowStr,
            bankValidationRemarks: remarks,
            paymentReference: paymentRef || inv.paymentReference || `CMS/NEFT/${Date.now().toString().slice(-6)}`,
          };
          syncInvoiceDoc(updatedInv);
          return updatedInv;
        }
        return inv;
      })
    );

    if (targetAppId && action === 'APPROVE') {
      setApplications((prev) =>
        prev.map((app) => {
          if (app.id === targetAppId) {
            const updatedApp: ValuationApplication = {
              ...app,
              auditLogs: [
                {
                  id: `LOG-${Date.now()}`,
                  timestamp: new Date().toLocaleString(),
                  actor: actorName,
                  actorRole: currentUser?.designation || 'Credit Risk Approver',
                  action: 'Vendor Invoice Acknowledged & Settled',
                  details: `Invoice [${invoiceId}] acknowledged and marked as SETTLED. Payment Ref: ${
                    paymentRef || 'Queued for CMS'
                  }. Remarks: ${remarks}`,
                },
                ...(app.auditLogs || []),
              ],
            };
            syncApplicationDoc(updatedApp);
            return updatedApp;
          }
          return app;
        })
      );
    }

    showToast(
      action === 'APPROVE'
        ? `Invoice ${invoiceId} acknowledged and marked as SETTLED.`
        : `Invoice ${invoiceId} marked as disputed.`
    );
  };

  const handleSaveUnbilledCharges = (entries: UnbilledChargeSaveEntry[]) => {
    if (!entries || entries.length === 0) return;
    const nowStr = new Date().toLocaleString('en-IN');
    const actor = currentUser?.name || 'Agency User';

    const fiEntries = entries.filter((e) => e.domain === 'FI');
    const valEntries = entries.filter((e) => e.domain === 'VALUATION');

    if (fiEntries.length > 0) {
      const fiByApp = new Map<string, UnbilledChargeSaveEntry[]>();
      fiEntries.forEach((e) => {
        const list = fiByApp.get(e.appId) || [];
        list.push(e);
        fiByApp.set(e.appId, list);
      });

      setFiApplications((prev) => {
        const updatedApps: FiApplication[] = [];
        const nextList = prev.map((app) => {
          const appEntries = fiByApp.get(app.id);
          if (!appEntries || appEntries.length === 0) return app;

          const patchAssignment = (asg: FiAssignment): FiAssignment => {
            const matched = appEntries.find(
              (e) =>
                (e.assignmentId && asg.assignmentId === e.assignmentId) ||
                (e.requestId && asg.requestId === e.requestId)
            );
            if (!matched) return asg;
            return {
              ...asg,
              billingExtraCharges: matched.extraCharges.map((ec) => ({
                id: ec.id,
                code: ec.code,
                name: ec.name,
                amount: Number(ec.amount) || 0,
                remarks: ec.remarks,
              })),
              billingExtraChargesAmount: Number(matched.extraChargesAmount) || 0,
              billingExtraChargesRemarks: matched.extraChargeRemarks || '',
              billingDiscountAmount: Number(matched.discountAmount) || 0,
              billingDiscountRemarks: matched.discountRemarks || '',
              billingChargesUpdatedAt: nowStr,
              billingChargesUpdatedBy: actor,
            };
          };

          const updatedApp: FiApplication = {
            ...app,
            verificationUnits: app.verificationUnits
              ? app.verificationUnits.map((u) => ({
                  ...u,
                  assignments: (u.assignments || []).map(patchAssignment),
                }))
              : app.verificationUnits,
            borrowers: (app.borrowers || []).map((b) => ({
              ...b,
              addresses: (b.addresses || []).map((a) => ({
                ...a,
                assignments: (a.assignments || []).map(patchAssignment),
              })),
            })),
          };
          updatedApps.push(updatedApp);
          return updatedApp;
        });

        persistFiApplicationsList(nextList);
        updatedApps.forEach((uApp) => {
          syncFiApplicationDoc(uApp);
        });
        return nextList;
      });
    }

    if (valEntries.length > 0) {
      const valByApp = new Map<string, UnbilledChargeSaveEntry[]>();
      valEntries.forEach((e) => {
        const list = valByApp.get(e.appId) || [];
        list.push(e);
        valByApp.set(e.appId, list);
      });

      setApplications((prev) =>
        prev.map((app) => {
          const appEntries = valByApp.get(app.id);
          if (!appEntries || appEntries.length === 0) return app;

          const patchVendorAssignment = (
            asg: VendorAssignment,
            colIdx?: number,
            col?: CollateralEntry
          ): VendorAssignment => {
            const derivedReqId =
              asg.requestId ||
              (colIdx !== undefined ? getAssignmentRequestId(asg, app.id, colIdx, app) : undefined);

            const matched = appEntries.find(
              (e) =>
                (e.assignmentId && asg.assignmentId && asg.assignmentId === e.assignmentId) ||
                (e.requestId && asg.requestId && asg.requestId === e.requestId) ||
                (e.requestId && derivedReqId && derivedReqId === e.requestId) ||
                (col &&
                  e.unitOrCollateralId &&
                  (col.collateralId === e.unitOrCollateralId ||
                    col.collateralNumber === e.unitOrCollateralId) &&
                  (!e.assignmentId || !asg.assignmentId || asg.assignmentId === e.assignmentId))
            );
            if (!matched) return asg;
            return {
              ...asg,
              billingExtraCharges: matched.extraCharges.map((ec) => ({
                id: ec.id,
                code: ec.code,
                name: ec.name,
                amount: Number(ec.amount) || 0,
                remarks: ec.remarks,
              })),
              billingExtraChargesAmount: Number(matched.extraChargesAmount) || 0,
              billingExtraChargesRemarks: matched.extraChargeRemarks || '',
              billingDiscountAmount: Number(matched.discountAmount) || 0,
              billingDiscountRemarks: matched.discountRemarks || '',
              billingChargesUpdatedAt: nowStr,
              billingChargesUpdatedBy: actor,
            };
          };

          const updatedApp: ValuationApplication = {
            ...app,
            collateralsList: app.collateralsList
              ? app.collateralsList.map((col, colIdx) => ({
                  ...col,
                  assignedVendors: (col.assignedVendors || []).map((asg) =>
                    patchVendorAssignment(asg, colIdx, col)
                  ),
                }))
              : app.collateralsList,
            collaterals: app.collaterals
              ? app.collaterals.map((col, colIdx) => ({
                  ...col,
                  assignedVendors: (col.assignedVendors || []).map((asg) =>
                    patchVendorAssignment(asg, colIdx, col)
                  ),
                }))
              : app.collaterals,
            assignedVendors: app.assignedVendors
              ? app.assignedVendors.map((asg) => patchVendorAssignment(asg, 0))
              : app.assignedVendors,
            vendor: app.vendor ? patchVendorAssignment(app.vendor, 0) : app.vendor,
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        })
      );
    }

    showToast(
      `Saved updated billing charges for ${entries.length} request${entries.length === 1 ? '' : 's'}.`
    );
  };

  const handleSubmitInvoice = (invoice: BillingInvoice) => {
    const isDraft = invoice.status === 'DRAFT_GENERATED';
    const updatedInvoice: BillingInvoice = {
      ...invoice,
      status: isDraft ? 'DRAFT_GENERATED' : (invoice.status || 'SUBMITTED_BY_VENDOR'),
      submittedDate: isDraft ? invoice.submittedDate : (invoice.submittedDate || new Date().toLocaleString()),
    };
    setInvoices((prev) => {
      const exists = prev.some((inv) => inv.invoiceId === invoice.invoiceId);
      if (exists) {
        return prev.map((inv) => (inv.invoiceId === invoice.invoiceId ? updatedInvoice : inv));
      }
      return [updatedInvoice, ...prev];
    });
    syncInvoiceDoc(updatedInvoice);
    if (isDraft) {
      showToast(`Draft Invoice ${invoice.invoiceNumber || invoice.invoiceId} saved successfully.`);
    } else {
      showToast(`Invoice ${invoice.invoiceNumber || invoice.invoiceId} submitted to bank for validation.`);
    }
  };

  const handleDeleteInvoice = (invoiceId: string) => {
    setInvoices((prev) => prev.filter((inv) => inv.invoiceId !== invoiceId));
    deleteInvoiceDoc(invoiceId);
    showToast(`Invoice ${invoiceId} removed.`);
  };

  const handleAddExtraCharge = (invoiceId: string, charge: BillingInvoiceExtraCharge) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.invoiceId === invoiceId) {
          const updatedExtra = [...(inv.extraCharges || []), charge];
          const extraSum = updatedExtra.reduce((acc, curr) => acc + curr.amount, 0);
          const newSubTotal = inv.baseFee + extraSum;
          const newGst = Math.round(newSubTotal * ((inv.gstRatePercent || 18) / 100));
          const newTotal = newSubTotal + newGst;

          const updatedInv: BillingInvoice = {
            ...inv,
            extraCharges: updatedExtra,
            subTotal: newSubTotal,
            gstAmount: newGst,
            totalAmount: newTotal,
          };
          syncInvoiceDoc(updatedInv);
          return updatedInv;
        }
        return inv;
      })
    );
    showToast(`Added extra charge '${charge.heading}' of ₹${(charge.amount || 0).toLocaleString('en-IN')}.`);
  };

  const handleGenerateInvoice = (appId: string, parentVendorId: string) => {
    const targetApp = applications.find((a) => a.id === appId);
    const vendor = parentVendors.find((v) => v.parentVendorId === parentVendorId);
    if (!targetApp || !vendor) {
      showToast('Could not find application or vendor details for invoice generation.');
      return;
    }

    // Check if invoice already exists
    const existing = invoices.find((i) => i.appId === appId && i.parentVendorId === parentVendorId);
    if (existing) {
      showToast(`Invoice already exists for this application (${existing.invoiceNumber || existing.invoiceId}).`);
      return;
    }

    const propType = targetApp.collateral?.propertyType || 'Residential Apartment';
    const { rate: rateCard, category } = matchVendorTariffRate(vendor, targetApp);

    const targetAsg =
      targetApp.assignedVendors?.find((v) => v.parentVendorId === vendor.parentVendorId) ||
      targetApp.assignedVendors?.[0] ||
      targetApp.vendor;

    const effRequestId =
      targetAsg?.requestId ||
      getAssignmentRequestId(targetAsg || {}, targetApp.id, 0, targetApp);

    const effInitiationCode =
      targetAsg?.initiationCode ||
      (targetApp.requestType === 'SUBSEQUENT' ? 'SUBSEQUENT_REVISIT' : 'NEW_APF');

    const effRequestSetRef =
      targetAsg?.requestSetRefNumber ||
      targetApp.requestSetRefNumber ||
      `SET-REQ-${targetApp.id.replace('APP-', '')}-01`;

    const baseFee =
      targetAsg?.vendorFee || rateCard?.agreedBaseFee || vendor.baseFee || 7500;
    const rateCardApplied = rateCard ? `${category} Tariff - ${rateCard.propertyType}` : `Service Tier: ${effInitiationCode}`;
    const gstRate = 18;
    const gstAmount = Math.round(baseFee * 0.18);
    const totalAmount = baseFee + gstAmount;

    const initPurpose =
      targetApp.initiationPurpose ||
      targetApp.reappraisalReason ||
      (targetApp.requestType === 'SUBSEQUENT' ? 'Subsequent Tranche Disbursement' : 'Initial Valuation for Loan Sanction');
    const trancheLabel =
      targetApp.trancheNumber ||
      (targetApp.requestType === 'SUBSEQUENT' ? 'Tranche #2' : 'Tranche #1 (Initial Sanction)');

    const billingCycleLabel = formatBillingCycleLabel(new Date());
    const standardInvNumber = generateStandardInvoiceNumber({
      agencyType: vendor.agencyType,
      agencyTypeName: vendor.agencyTypeName,
      agencyName: vendor.agencyName,
      billingMonthOrDate: billingCycleLabel,
      existingInvoices: invoices,
    });

    const newInvoice: BillingInvoice = {
      invoiceId: `INV-2026-${Date.now().toString().slice(-4)}`,
      invoiceNumber: standardInvNumber,
      invoiceType: 'SINGLE_APP',
      billingCycle: billingCycleLabel,
      billingPeriod: billingCycleLabel,
      appId: targetApp.id,
      requestId: effRequestId,
      initiationCode: effInitiationCode,
      requestSetRefNumber: effRequestSetRef,
      collateralId: targetApp.collateralId || 'COL-001',
      initiationPurpose: initPurpose,
      requestType: targetApp.requestType || 'INITIAL',
      trancheNumber: trancheLabel,
      parentVendorId: vendor.parentVendorId,
      vendorName: vendor.agencyName,
      agencyName: vendor.agencyName,
      valuerName:
        targetAsg?.valuerName ||
        vendor.contactPerson,
      propertyType: `${propType} (${category})`,
      customerName: targetApp.customer?.name || 'Customer',
      branchName: targetApp.loan?.branchName || 'Bengaluru Main',
      branchCode: targetApp.loan?.branchCode || 'BLR-HSR',
      baseFee,
      rateCardApplied,
      extraCharges: [],
      subTotal: baseFee,
      gstRatePercent: gstRate,
      gstAmount,
      totalAmount,
      status: 'DRAFT_GENERATED',
      generatedDate: new Date().toLocaleString(),
      dueDate: new Date(Date.now() + 15 * 24 * 3600 * 1000).toISOString().split('T')[0],
      accountDetails: {
        bankName: 'HDFC Bank Ltd',
        accountNumber: '502000' + Date.now().toString().slice(-8),
        ifscCode: 'HDFC0000053',
        panNumber: 'AAACC' + Date.now().toString().slice(-4) + 'F',
        gstin: '29AAACC' + Date.now().toString().slice(-4) + 'F1Z5',
      },
    };

    setInvoices((prev) => [newInvoice, ...prev]);
    syncInvoiceDoc(newInvoice);
    showToast(`Online billing invoice ${newInvoice.invoiceNumber} generated based on empanelment rate card.`);
  };

  const handleRaiseInvoiceQuery = (invoiceId: string, category: string, message: string) => {
    const actorName = currentUser?.name || 'Bank Author';
    const actorRole = currentUser?.designation || currentUser?.role || 'Credit Risk Approver';
    const newQuery = {
      id: `INV-Q-${Date.now().toString().slice(-4)}`,
      senderName: actorName,
      senderRole: actorRole,
      timestamp: new Date().toLocaleString(),
      category: category || 'Discrepancy in Valuation Fee Matrix',
      message: message,
      resolved: false,
    };

    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.invoiceId === invoiceId) {
          const updatedInv: BillingInvoice = {
            ...inv,
            status: 'DISPUTED',
            queries: [newQuery, ...(inv.queries || [])],
          };
          syncInvoiceDoc(updatedInv);
          return updatedInv;
        }
        return inv;
      })
    );
    showToast(`Query raised on invoice ${invoiceId} and notified to vendor agency.`);
  };

  const handleReplyInvoiceQuery = (invoiceId: string, queryId: string, message: string) => {
    const actorName = currentUser?.name || 'Vendor Valuer';
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.invoiceId === invoiceId) {
          const updatedQueries = (inv.queries || []).map((q) => {
            if (q.id === queryId) {
              return {
                ...q,
                resolved: true,
                reply: {
                  senderName: actorName,
                  timestamp: new Date().toLocaleString(),
                  message,
                },
              };
            }
            return q;
          });
          const updatedInv: BillingInvoice = {
            ...inv,
            queries: updatedQueries,
          };
          syncInvoiceDoc(updatedInv);
          return updatedInv;
        }
        return inv;
      })
    );
    showToast(`Clarification reply sent on invoice ${invoiceId}.`);
  };

  const handleVendorSchedule = (
    appId: string,
    assignmentId: string,
    date: string,
    timeSlot: string,
    notes: string,
    collateralId?: string
  ) => {
    const actorName = currentUser?.name || 'Empanelled Valuer';
    const actorRole = currentUser?.designation || 'Field Valuer';

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const allCurrentVendors: VendorAssignment[] = [];
          const seen = new Set<string>();
          const addAsg = (v?: VendorAssignment, cId?: string) => {
            if (!v) return;
            const effectiveColId = v.collateralId || cId;
            const key = v.assignmentId || `${v.parentVendorId}-${effectiveColId}`;
            if (!seen.has(key)) {
              seen.add(key);
              allCurrentVendors.push({ ...v, collateralId: effectiveColId });
            }
          };

          (app.assignedVendors || []).forEach((v) => addAsg(v));
          if (app.vendor) addAsg(app.vendor);
          (app.collateralsList || []).forEach((col) => {
            (col.assignedVendors || []).forEach((v) => addAsg(v, col.collateralId));
          });
          (app.collaterals || []).forEach((col) => {
            (col.assignedVendors || []).forEach((v) => addAsg(v, col.collateralId));
          });

          const targetAsg =
            allCurrentVendors.find((v) => assignmentId && v.assignmentId === assignmentId) ||
            allCurrentVendors.find(
              (v) =>
                (collateralId ? v.collateralId === collateralId : true) &&
                (v.parentVendorId === currentUser?.parentVendorId ||
                  (currentUser?.agencyName && v.agencyName?.toLowerCase() === currentUser.agencyName.toLowerCase()))
            ) ||
            allCurrentVendors.find((v) => v.parentVendorId === currentUser?.parentVendorId) ||
            allCurrentVendors[0];

          const targetColId = collateralId || targetAsg?.collateralId || app.collateralId || 'COL-001';
          const effAssignmentId = targetAsg?.assignmentId || assignmentId;
          const targetParentVendorId = targetAsg?.parentVendorId || currentUser?.parentVendorId;

          const updatedAssignedVendors = (allCurrentVendors.length > 0 ? allCurrentVendors : (app.assignedVendors || [])).map((asg) => {
            const isMatch =
              (effAssignmentId && asg.assignmentId === effAssignmentId) ||
              (targetParentVendorId &&
                asg.parentVendorId === targetParentVendorId &&
                (!targetColId || asg.collateralId === targetColId || allCurrentVendors.length === 1)) ||
              (currentUser?.parentVendorId &&
                asg.parentVendorId === currentUser.parentVendorId &&
                (!targetColId || asg.collateralId === targetColId));

            if (isMatch) {
              return {
                ...asg,
                vendorStatus: 'Site Inspection Scheduled' as const,
                inspectionDate: date,
                inspectionTimeSlot: timeSlot,
              };
            }
            return asg;
          });

          const updatedPrimaryVendor =
            updatedAssignedVendors.find((v) => v.vendorStatus === 'Site Inspection Scheduled') ||
            updatedAssignedVendors[0] ||
            app.vendor;

          const updatedCollateralsList = (app.collateralsList || []).map((col) => {
            const isTargetCol = col.collateralId === targetColId || (app.collateralsList || []).length === 1;
            const existingColVendors = Array.isArray(col.assignedVendors) && col.assignedVendors.length > 0
              ? col.assignedVendors
              : updatedAssignedVendors.filter((v) => v.collateralId === col.collateralId || (!v.collateralId && isTargetCol));

            const updatedColVendors = existingColVendors.map((asg) => {
              const isMatch =
                (effAssignmentId && asg.assignmentId === effAssignmentId) ||
                (isTargetCol &&
                  ((targetParentVendorId && asg.parentVendorId === targetParentVendorId) ||
                    (currentUser?.parentVendorId && asg.parentVendorId === currentUser.parentVendorId)));

              if (isMatch) {
                return {
                  ...asg,
                  vendorStatus: 'Site Inspection Scheduled' as const,
                  inspectionDate: date,
                  inspectionTimeSlot: timeSlot,
                };
              }
              return asg;
            });
            return {
              ...col,
              assignedVendors: updatedColVendors,
            };
          });

          const updatedApp: ValuationApplication = {
            ...app,
            collateralsList: updatedCollateralsList.length > 0 ? updatedCollateralsList : app.collateralsList,
            collaterals: updatedCollateralsList.length > 0 ? updatedCollateralsList : app.collaterals,
            assignedVendors: updatedAssignedVendors,
            vendor: updatedPrimaryVendor,
            currentStage: 'VALUATION_IN_PROGRESS',
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: `Site Inspection Scheduled (${date})`,
                details: `Physical site survey booked for ${date} (${timeSlot}). Notes: ${notes || 'Standard protocol'}`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    setVendorActionTarget(null);
    showToast(`Physical site inspection scheduled for ${date}.`);
  };

  const handleVendorSubmitValuation = (
    appId: string,
    assignmentId: string,
    assessment: ValuationReportAssessment,
    reportFileName: string,
    collateralId?: string
  ) => {
    const actorName = currentUser?.name || 'Empanelled Valuer';
    const actorRole = currentUser?.designation || 'Registered Valuer';

    const targetApp = applications.find((a) => a.id === appId);
    if (!targetApp) return;

    const safeVendors =
      targetApp.assignedVendors && targetApp.assignedVendors.length > 0
        ? targetApp.assignedVendors
        : targetApp.vendor
        ? [targetApp.vendor]
        : [];

    const targetAsg =
      safeVendors.find((v) => v.assignmentId === assignmentId) ||
      safeVendors.find(
        (v) =>
          (currentUser?.parentVendorId && v.parentVendorId === currentUser.parentVendorId) ||
          (currentUser?.vendorChildId && v.vendorChildId === currentUser.vendorChildId)
      ) ||
      safeVendors[0];

    const agencyVendorId = targetAsg?.parentVendorId || currentUser?.parentVendorId;

    // Check if this case or assignment is reopened and awaiting revised submission
    const isReopenedCase = Boolean(
      targetAsg?.vendorStatus !== 'Report Submitted' &&
      targetAsg?.vendorStatus !== 'Accepted' &&
      targetAsg?.vendorStatus !== 'Completed' &&
      targetAsg?.revisionStatus !== 'Submitted' &&
      targetAsg?.revisionStatus !== 'Closed' &&
      !(targetAsg as any)?.reopenResolved &&
      (
        targetAsg?.isReopened ||
        targetAsg?.revisionStatus === 'Reopened' ||
        targetAsg?.vendorStatus === 'Reopened' ||
        targetAsg?.vendorStatus === 'Revision Requested' ||
        targetAsg?.revisionRequested ||
        targetAsg?.reopenDetails
      )
    );

    // RULE: For standard cases without query revert by bank user and verification/closure by agency, report cannot be submitted!
    // EXCEPTION: For reopened requests case, agency user is allowed directly to action such cases (no query response needed or acknowledgement required).
    const blockingQuery = isReopenedCase
      ? null
      : (targetApp.queries || []).find((q) => {
          const isForThisAgency =
            !q.targetVendorId ||
            q.targetVendorId === 'ALL' ||
            q.targetVendorId === agencyVendorId ||
            q.vendorId === agencyVendorId ||
            q.raisingVendorId === agencyVendorId;
          return (
            isForThisAgency &&
            (q.status === 'Open' || q.status === 'Query Raised' || q.status === 'Query Reverted')
          );
        });

    if (blockingQuery) {
      if (blockingQuery.status === 'Query Reverted') {
        showToast(
          `Cannot submit report: Bank has reverted on Query [${blockingQuery.queryNo || blockingQuery.id}]. Agency must verify and close the query first.`
        );
      } else {
        showToast(
          `Cannot submit report: Query [${blockingQuery.queryNo || blockingQuery.id}] raised by agency is awaiting Bank User Revert.`
        );
      }
      return;
    }

    let allSubmittedFinal = false;
    let pendingCountFinal = 0;
    let totalActiveFinal = 0;

    const effectiveCycleNumber = targetAsg?.cycleNumber || targetApp.cycleNumber || (isReopenedCase ? 2 : 1);
    const versionLabel = getVersionLabelForCycle(effectiveCycleNumber);
    const isRevisedSubmission = isReopenedCase || effectiveCycleNumber > 1;
    const targetCollateralId = targetAsg?.collateralId || collateralId || targetApp.collateralId || 'COL-001';
    const canonicalReqId = getAssignmentRequestId(targetAsg, targetApp.id, 0, targetApp);
    const effectiveReopenId = targetAsg?.reopenDetails ? (targetAsg.reopenDetails as any).reopenId : undefined;

    const reportedDist =
      assessment.actualPropertyDistanceKm !== undefined && assessment.actualPropertyDistanceKm !== null
        ? Number(assessment.actualPropertyDistanceKm)
        : assessment.actualDistanceKm !== undefined && assessment.actualDistanceKm !== null
        ? Number(assessment.actualDistanceKm)
        : targetAsg?.actualDistanceKm ||
          (targetAsg as any)?.actualPropertyDistanceKm ||
          18;

    // Table 3: Record in Report_Version (Never overwrite prior reports!)
    const newReportVersion: ReportVersion = {
      id: generateReportVersionId(targetApp.id, versionLabel),
      versionId: versionLabel,
      requestId: canonicalReqId,
      applicationId: targetApp.id,
      collateralId: targetCollateralId,
      cycleNumber: effectiveCycleNumber,
      versionNumber: effectiveCycleNumber,
      versionLabel: versionLabel,
      status: 'Under Review',
      fairMarketValue: Number(assessment.fairMarketValue),
      realizableValue: Number(assessment.realizableValue),
      distressValue: Number(assessment.distressValue),
      ratePerSqFt: Number(assessment.ratePerSqFt),
      carpetAreaSqFt: Number(assessment.carpetAreaSqFt),
      builtUpAreaSqFt: Number(assessment.builtUpAreaSqFt),
      actualDistanceKm: reportedDist,
      actualPropertyDistanceKm: reportedDist,
      reportDocumentId: `DOC-VAL-${targetApp.id}-${versionLabel}-${Date.now()}`,
      reportFileName: reportFileName || `Valuation_Report_${targetApp.id}_${versionLabel}.pdf`,
      reopenId: effectiveReopenId,
      valuationAssessment: {
        ...assessment,
        actualDistanceKm: reportedDist,
        actualPropertyDistanceKm: reportedDist,
        submittedAt: new Date().toLocaleString('en-IN'),
      },
      submittedBy: actorName,
      submittedRole: actorRole,
      submittedAt: new Date().toLocaleString('en-IN'),
      agencyId: targetAsg?.parentVendorId || currentUser?.parentVendorId || '',
      agencyName: targetAsg?.agencyName || currentUser?.agencyName || 'Valuation Agency',
    };

    setReportVersionsList((prev) => [
      newReportVersion,
      ...prev.map((v) => {
        if (
          (v.applicationId === targetApp.id || v.requestId === canonicalReqId) &&
          v.cycleNumber < effectiveCycleNumber &&
          v.status !== 'Accepted'
        ) {
          return {
            ...v,
            status: 'Superseded' as const,
            supersededAt: new Date().toLocaleString('en-IN'),
            supersededByVersion: versionLabel,
          };
        }
        return v;
      }),
    ]);

    // Table 4: Record in SLA_Event_History (RESUME SLA on report resubmission)
    const newSlaEvent: SlaEventHistory = {
      id: generateSlaEventId(canonicalReqId),
      eventId: generateSlaEventId(canonicalReqId),
      requestId: canonicalReqId,
      applicationId: targetApp.id,
      cycleNumber: effectiveCycleNumber,
      eventType: isRevisedSubmission ? 'RESUME' : 'STOP',
      timestamp: new Date().toLocaleString('en-IN'),
      actorName: actorName,
      actorRole: actorRole,
      remarks: isRevisedSubmission
        ? `Revised report (${versionLabel}) submitted for Cycle ${effectiveCycleNumber}. SLA resumed for Bank Credit & Technical Review.`
        : `Initial appraisal report (${versionLabel}) submitted. Mandate completed. Bank review pending.`,
      remainingTargetHours: 12,
    };
    setSlaEventsList((prev) => [newSlaEvent, ...prev]);

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const appVendors =
            app.assignedVendors && app.assignedVendors.length > 0
              ? app.assignedVendors
              : app.vendor
              ? [app.vendor]
              : [];

          const targetAssignmentId = targetAsg?.assignmentId || assignmentId;

          const isMatchingAssignment = (asg: VendorAssignment): boolean => {
            if (targetAssignmentId && (asg.assignmentId === targetAssignmentId || asg.requestId === targetAssignmentId)) return true;
            if (assignmentId && (asg.assignmentId === assignmentId || asg.requestId === assignmentId)) return true;
            const cleanTarget = (targetAssignmentId || assignmentId || '').replace(/^(VAL-|FIV-|REQ-|FI-REQ-|ASG-|FI-ASG-)/i, '').trim();
            if (cleanTarget && (asg.assignmentId?.includes(cleanTarget) || asg.requestId?.includes(cleanTarget))) return true;
            if (targetCollateralId && asg.collateralId === targetCollateralId) {
              if (!agencyVendorId || asg.parentVendorId === agencyVendorId) return true;
            }
            if (isReopenedCase && (asg.isReopened || asg.revisionStatus === 'Reopened' || asg.vendorStatus === 'Reopened' || Boolean(asg.reopenDetails))) return true;
            if (appVendors.length === 1) return true;
            return false;
          };

          let didUpdate = false;
          let updatedAssignedVendors = appVendors.map((asg) => {
            const isMatch = isMatchingAssignment(asg);

            if (isMatch && !didUpdate) {
              didUpdate = true;
              return {
                ...asg,
                vendorStatus: isRevisedSubmission ? ('Report Resubmitted' as const) : ('Report Submitted' as const),
                isReopened: false,
                revisionStatus: 'Submitted' as const,
                reopenResolved: true,
                reopenResolvedAt: new Date().toLocaleString('en-IN'),
                reportSubmittedDate: new Date().toISOString().split('T')[0],
                actualDistanceKm: reportedDist,
                actualPropertyDistanceKm: reportedDist,
                cycleNumber: effectiveCycleNumber,
                currentReportVersion: versionLabel,
                fairMarketValue: Number(assessment.fairMarketValue),
                realizableValue: Number(assessment.realizableValue),
                assignedValuerName: assessment.assignedValuerName || asg.assignedValuerName || asg.valuerName,
                assignedValuerMobile: assessment.assignedValuerMobile || asg.assignedValuerMobile || asg.valuerContact,
                siteVisitDate: assessment.siteVisitDate || asg.siteVisitDate || asg.inspectionDate,
                remarks: assessment.remarks || assessment.valuerRecommendation || asg.remarks,
                valuationAssessment: {
                  ...assessment,
                  actualDistanceKm: reportedDist,
                  actualPropertyDistanceKm: reportedDist,
                },
              };
            }
            return asg;
          });

          // Guaranteed update fallback if no target match was found
          if (!didUpdate && updatedAssignedVendors.length > 0) {
            updatedAssignedVendors = updatedAssignedVendors.map((asg, idx) => {
              if (idx === 0) {
                return {
                  ...asg,
                  vendorStatus: isRevisedSubmission ? ('Report Resubmitted' as const) : ('Report Submitted' as const),
                  isReopened: false,
                  revisionStatus: 'Submitted' as const,
                  reopenResolved: true,
                  reopenResolvedAt: new Date().toLocaleString('en-IN'),
                  reportSubmittedDate: new Date().toISOString().split('T')[0],
                  actualDistanceKm: reportedDist,
                  actualPropertyDistanceKm: reportedDist,
                  cycleNumber: effectiveCycleNumber,
                  currentReportVersion: versionLabel,
                  fairMarketValue: Number(assessment.fairMarketValue),
                  realizableValue: Number(assessment.realizableValue),
                  assignedValuerName: assessment.assignedValuerName || asg.assignedValuerName || asg.valuerName,
                  assignedValuerMobile: assessment.assignedValuerMobile || asg.assignedValuerMobile || asg.valuerContact,
                  siteVisitDate: assessment.siteVisitDate || asg.siteVisitDate || asg.inspectionDate,
                  remarks: assessment.remarks || assessment.valuerRecommendation || asg.remarks,
                  valuationAssessment: {
                    ...assessment,
                    actualDistanceKm: reportedDist,
                    actualPropertyDistanceKm: reportedDist,
                  },
                };
              }
              return asg;
            });
            didUpdate = true;
          }

          const rawCollsList =
            app.collateralsList && app.collateralsList.length > 0
              ? app.collateralsList
              : app.collaterals && app.collaterals.length > 0
              ? app.collaterals
              : [
                  {
                    collateralId: app.collateralId || 'COL-001',
                    collateralNumber: app.collateralNumber || app.collateralId || 'COL-001',
                    propertyType: app.collateral?.propertyType || 'Residential Apartment',
                    propertyAddress: app.collateral?.propertyAddress || '',
                    city: app.collateral?.city || '',
                    financials: app.collateral?.financials,
                    assignedVendors: updatedAssignedVendors,
                    status: 'Pending Agency Reports',
                    isCancelled: false,
                  },
                ];

          // STRICT COLLATERAL ISOLATION:
          // Update collateralsList: ONLY update the targeted collateral and its matching assignment!
          const updatedCollateralsList = rawCollsList.map((col) => {
            const isTargetCollateral =
              col.collateralId === targetCollateralId ||
              rawCollsList.length === 1;

            const existingColVendors =
              Array.isArray(col.assignedVendors) && col.assignedVendors.length > 0
                ? col.assignedVendors
                : updatedAssignedVendors.filter(
                    (v) => v.collateralId === col.collateralId || (!v.collateralId && isTargetCollateral)
                  );

            let colUpdatedVendors = existingColVendors;

            if (isTargetCollateral) {
              let colDidUpdate = false;
              colUpdatedVendors = existingColVendors.map((asg) => {
                const isMatch = isMatchingAssignment(asg) || existingColVendors.length === 1;

                if (isMatch && !colDidUpdate) {
                  colDidUpdate = true;
                  return {
                    ...asg,
                    vendorStatus: isRevisedSubmission ? ('Report Resubmitted' as const) : ('Report Submitted' as const),
                    isReopened: false,
                    revisionStatus: 'Submitted' as const,
                    reopenResolved: true,
                    reopenResolvedAt: new Date().toLocaleString('en-IN'),
                    reportSubmittedDate: new Date().toISOString().split('T')[0],
                    actualDistanceKm: reportedDist,
                    actualPropertyDistanceKm: reportedDist,
                    cycleNumber: effectiveCycleNumber,
                    currentReportVersion: versionLabel,
                    fairMarketValue: Number(assessment.fairMarketValue),
                    realizableValue: Number(assessment.realizableValue),
                    assignedValuerName: assessment.assignedValuerName || asg.assignedValuerName || asg.valuerName,
                    assignedValuerMobile: assessment.assignedValuerMobile || asg.assignedValuerMobile || asg.valuerContact,
                    siteVisitDate: assessment.siteVisitDate || asg.siteVisitDate || asg.inspectionDate,
                    remarks: assessment.remarks || assessment.valuerRecommendation || asg.remarks,
                    valuationAssessment: {
                      ...assessment,
                      actualDistanceKm: reportedDist,
                      actualPropertyDistanceKm: reportedDist,
                    },
                  };
                }
                return asg;
              });

              if (!colDidUpdate && existingColVendors.length > 0) {
                colUpdatedVendors = existingColVendors.map((asg, idx) => {
                  if (idx === 0) {
                    return {
                      ...asg,
                      vendorStatus: isRevisedSubmission ? ('Report Resubmitted' as const) : ('Report Submitted' as const),
                      isReopened: false,
                      revisionStatus: 'Submitted' as const,
                      reopenResolved: true,
                      reopenResolvedAt: new Date().toLocaleString('en-IN'),
                      reportSubmittedDate: new Date().toISOString().split('T')[0],
                      actualDistanceKm: reportedDist,
                      actualPropertyDistanceKm: reportedDist,
                      cycleNumber: effectiveCycleNumber,
                      currentReportVersion: versionLabel,
                      fairMarketValue: Number(assessment.fairMarketValue),
                      realizableValue: Number(assessment.realizableValue),
                      assignedValuerName: assessment.assignedValuerName || asg.assignedValuerName || asg.valuerName,
                      assignedValuerMobile: assessment.assignedValuerMobile || asg.assignedValuerMobile || asg.valuerContact,
                      siteVisitDate: assessment.siteVisitDate || asg.siteVisitDate || asg.inspectionDate,
                      remarks: assessment.remarks || assessment.valuerRecommendation || asg.remarks,
                      valuationAssessment: {
                        ...assessment,
                        actualDistanceKm: reportedDist,
                        actualPropertyDistanceKm: reportedDist,
                      },
                    };
                  }
                  return asg;
                });
              }
            }

            const colActiveVendors = colUpdatedVendors.filter(
              (v) => v.vendorStatus !== 'Cancelled' && !(v as any).isCancelled
            );
            const isColAllClosed =
              colActiveVendors.length > 0 &&
              colActiveVendors.every(isAgencyRequestClosed);

            return {
              ...col,
              status: isColAllClosed ? (isRevisedSubmission ? 'Report Resubmitted' : 'Report Submitted') : 'Pending Agency Reports',
              valuationStatus: isColAllClosed ? (isRevisedSubmission ? 'Report Resubmitted' : 'Report Submitted') : 'Pending Agency Reports',
              actualDistanceKm: isTargetCollateral ? reportedDist : (col as any).actualDistanceKm,
              actualPropertyDistanceKm: isTargetCollateral ? reportedDist : (col as any).actualPropertyDistanceKm,
              estimatedFmv: isTargetCollateral ? (assessment.fairMarketValue || col.estimatedFmv) : col.estimatedFmv,
              financials: isTargetCollateral ? {
                ...(col.financials || {}),
                fairMarketValue: assessment.fairMarketValue || col.financials?.fairMarketValue,
                realizableValue: assessment.realizableValue || col.financials?.realizableValue,
                distressValue: assessment.distressValue || col.financials?.distressValue,
                ratePerSqFt: assessment.ratePerSqFt || col.financials?.ratePerSqFt,
              } : col.financials,
              assignedVendors: colUpdatedVendors,
            };
          });

          // PRIORITY OF PENDING IS HIGH:
          // Check all active agency requests across all active collaterals.
          const allActiveRequestsAcrossAllCollaterals: VendorAssignment[] = [];
          updatedCollateralsList.forEach((c) => {
            if (!c.isCancelled && c.status !== 'CANCELLED') {
              (c.assignedVendors || []).forEach((v) => {
                if (v.vendorStatus !== 'Cancelled' && !(v as any).isCancelled) {
                  allActiveRequestsAcrossAllCollaterals.push(v);
                }
              });
            }
          });

          const effectiveActiveRequests =
            allActiveRequestsAcrossAllCollaterals.length > 0
              ? allActiveRequestsAcrossAllCollaterals
              : updatedAssignedVendors.filter(
                  (v) => v.vendorStatus !== 'Cancelled' && !(v as any).isCancelled
                );

          const totalActiveCount = effectiveActiveRequests.length;
          const pendingActiveCount = effectiveActiveRequests.filter(
            (v) => !isAgencyRequestClosed(v)
          ).length;

          const allAgenciesSubmitted =
            totalActiveCount > 0 && pendingActiveCount === 0;

          allSubmittedFinal = allAgenciesSubmitted;
          pendingCountFinal = pendingActiveCount;
          totalActiveFinal = totalActiveCount;

          // When ALL agency requests are closed, THEN ONLY nextStage is REPORT_SUBMITTED (Closed),
          // else if ANY agency request is pending, nextStage remains ASSIGNED_TO_VENDOR (Pending).
          const nextStage: WorkflowStage = allAgenciesSubmitted ? 'REPORT_SUBMITTED' : 'ASSIGNED_TO_VENDOR';

          const updatedCollateral = {
            ...app.collateral,
            financials: {
              ...app.collateral.financials,
              fairMarketValue: assessment.fairMarketValue,
              realizableValue: assessment.realizableValue,
              distressValue: assessment.distressValue,
              ratePerSqFt: assessment.ratePerSqFt,
            },
          };

          const newDoc: ApplicationDocument = {
            id: `DOC-VAL-${Date.now()}`,
            title: `Valuation Appraisal Report (${versionLabel}) - ${targetAsg?.agencyName || currentUser?.agencyName || 'Agency'} [Security ${targetCollateralId}]`,
            category: 'Valuation Report',
            fileName: reportFileName || `Valuation_Report_${versionLabel}_${Date.now()}.pdf`,
            fileSize: '3.8 MB',
            fileType: 'PDF',
            uploadedBy: actorName,
            uploadedRole: actorRole,
            uploadedAt: new Date().toLocaleString(),
            verificationStatus: 'Verified',
            verifiedBy: `${actorName} (Registered Valuer)`,
            verifiedAt: new Date().toLocaleString(),
            isSharedWithVendor: true,
            sharedWithVendors: true,
            collateralId: targetCollateralId,
            collateralName: `${targetCollateralId} - ${app.collateral.propertyType}`,
            targetVendorIds: ['ALL'],
            targetVendorNames: ['All Assigned Valuers'],
          };

          const auditAction = allAgenciesSubmitted
            ? 'All Valuation Reports Submitted (Application Request Closed)'
            : 'Valuation Report Submitted (Agency Request Closed, Application Pending)';

          const auditDetails = allAgenciesSubmitted
            ? `All ${totalActiveCount} assigned agency requests are closed. Application valuation request is marked as Closed and moved to Report Submitted for Bank Credit Approver review. Assessed FMV: ₹${(assessment.fairMarketValue || 0).toLocaleString('en-IN')}.`
            : `Report submitted for Security ${targetCollateralId} by ${actorName} (${targetAsg?.agencyName || currentUser?.agencyName || 'Agency'}). Agency request closed. ${pendingActiveCount} agency request(s) still pending across security portfolio. Application valuation request remains Pending (Priority of Pending is high).`;

          const basePrimary =
            updatedAssignedVendors.find((v) => v.vendorStatus === 'Report Submitted' || v.vendorStatus === 'Report Resubmitted') ||
            updatedAssignedVendors[0] ||
            app.vendor;

          const updatedPrimaryVendor = basePrimary
            ? {
                ...basePrimary,
                vendorStatus: isRevisedSubmission ? ('Report Resubmitted' as const) : ('Report Submitted' as const),
                isReopened: false,
                revisionStatus: 'Submitted' as const,
                reopenResolved: true,
                cycleNumber: effectiveCycleNumber,
                currentReportVersion: versionLabel,
                reportSubmittedDate: basePrimary.reportSubmittedDate || new Date().toISOString().split('T')[0],
              }
            : undefined;

          const updatedQueries = (app.queries || []).filter(
            (q) => !q.id.startsWith('QRY-REOPEN') && !q.subject?.includes('[Reopened]')
          );

          const reopenAuditAction = `Revised Valuation Report Resubmitted (Cycle ${effectiveCycleNumber} · Version ${versionLabel})`;
          const reopenAuditDetails = `Revised appraisal report for Security ${targetCollateralId} [Request ID: ${targetAsg?.requestId || assignmentId}] submitted by ${actorName} (${targetAsg?.agencyName || currentUser?.agencyName || 'Agency'}). Version: ${versionLabel}. Assessed FMV: ₹${(assessment.fairMarketValue || 0).toLocaleString('en-IN')}. SLA resumed for Bank Review.`;

          const effectiveAuditAction = isRevisedSubmission ? reopenAuditAction : auditAction;
          const effectiveAuditDetails = isRevisedSubmission ? reopenAuditDetails : auditDetails;

          const effectiveStatus = isRevisedSubmission
            ? 'Report Resubmitted'
            : allAgenciesSubmitted
            ? 'Report Submitted'
            : 'In Progress';

          const updatedApp: ValuationApplication = {
            ...app,
            status: effectiveStatus,
            stage: effectiveStatus,
            currentStage: nextStage,
            cycleNumber: effectiveCycleNumber,
            currentReportVersion: versionLabel,
            collateral: {
              ...updatedCollateral,
              status: allAgenciesSubmitted ? (isRevisedSubmission ? 'Report Resubmitted' : 'Report Submitted') : 'Pending Agency Reports',
              valuationStatus: allAgenciesSubmitted ? (isRevisedSubmission ? 'Report Resubmitted' : 'Report Submitted') : 'Pending Agency Reports',
            },
            collateralsList: updatedCollateralsList,
            collaterals: updatedCollateralsList,
            assignedVendors: updatedAssignedVendors,
            vendor: updatedPrimaryVendor,
            documents: [...app.documents, newDoc],
            queries: updatedQueries,
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: effectiveAuditAction,
                details: effectiveAuditDetails,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    setVendorActionTarget(null);

    if (isRevisedSubmission) {
      showToast(
        `Report Resubmitted: Cycle ${effectiveCycleNumber} revised appraisal report (${versionLabel}) submitted successfully. SLA resumed for Bank Credit review.`
      );
    } else if (allSubmittedFinal) {
      showToast(
        `All ${totalActiveFinal} assigned agency requests are closed. Application valuation request is marked as Closed (Report Submitted - Ready for Bank Review).`
      );
    } else {
      showToast(
        `Report submitted by ${targetAsg?.agencyName || currentUser?.agencyName || 'Agency'} (Agency Request Closed). ${pendingCountFinal} agency request(s) still pending. Application valuation request remains Pending (Priority of Pending is high).`
      );
    }
  };

  // Approval & Sanction
  const handleApproveValuation = (appId: string, targetCollateralId?: string) => {
    const actorName = currentUser?.name || 'Chief Credit Approver';
    const actorRole = currentUser?.designation || 'Credit Risk Approver';

    const targetApp = applications.find((a) => a.id === appId);
    if (targetApp) {
      const effectiveTargetColId = targetCollateralId || targetApp.collateralId;
      const targetColObj = (targetApp.collateralsList || targetApp.collaterals || []).find(
        (c) => c.collateralId === effectiveTargetColId
      );
      if (targetColObj && (targetColObj.isWaivedOff || targetColObj.status === 'WAIVED_OFF')) {
        showToast(`Action Restricted: Collateral ${effectiveTargetColId} is Waived Off.`);
        return;
      }
      const auth = isActionPermittedForServiceBranch(
        targetApp,
        currentUser,
        branches,
        targetColObj || effectiveTargetColId
      );
      if (!auth.allowed) {
        showToast(
          auth.reason ||
            `Action restricted: Valuation approval can only be performed by officers assigned to the Service Branch (${auth.serviceBranchCode}).`
        );
        return;
      }
    }

    let assignedUniqueSetRef = '';

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const todayDateStr = new Date().toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          });

          const effectiveColId =
            targetCollateralId ||
            app.collateralId ||
            app.collaterals?.[0]?.collateralId ||
            'COL-001';

          // Target Collateral Entry
          const targetCol =
            (app.collaterals || []).find((c) => c.collateralId === effectiveColId) ||
            app.collateral;

          // All agency assignments for this collateral security
          const rawColVendors =
            targetCol?.assignedVendors && targetCol.assignedVendors.length > 0
              ? targetCol.assignedVendors
              : (app.assignedVendors || []).filter(
                  (v) => !v.collateralId || v.collateralId === effectiveColId
                );

          // Canonical benchmark values
          const submittedVendor = rawColVendors.find(
            (v) => v.valuationAssessment?.fairMarketValue || v.fairMarketValue
          );
          const fmv =
            submittedVendor?.valuationAssessment?.fairMarketValue ||
            submittedVendor?.fairMarketValue ||
            targetCol?.financials?.fairMarketValue ||
            app.collateral?.financials?.fairMarketValue ||
            targetCol?.estimatedFmv ||
            app.collateral?.estimatedFmv ||
            8500000;
          const rv =
            submittedVendor?.valuationAssessment?.realizableValue ||
            submittedVendor?.realizableValue ||
            targetCol?.financials?.realizableValue ||
            app.collateral?.financials?.realizableValue ||
            Math.round(fmv * 0.9);
          const guidance =
            submittedVendor?.valuationAssessment?.governmentGuidanceValue ||
            targetCol?.financials?.governmentGuidanceValue ||
            app.collateral?.financials?.governmentGuidanceValue ||
            Math.round(fmv * 0.75);
          const distress =
            submittedVendor?.valuationAssessment?.distressValue ||
            targetCol?.financials?.distressValue ||
            app.collateral?.financials?.distressValue ||
            Math.round(fmv * 0.78);
          const ratePerSqFt =
            submittedVendor?.valuationAssessment?.ratePerSqFt ||
            targetCol?.financials?.ratePerSqFt ||
            app.collateral?.financials?.ratePerSqFt ||
            5800;

          // Unique Reference Number generation for Valuation Trail
          const existingSetsCount = (app.previousInitiations || []).filter(
            (p) => !p.collateralId || p.collateralId === effectiveColId
          ).length;
          const nextSequence = existingSetsCount + 1;
          const cleanCaseRef = (app.caseReferenceNumber || app.id).replace(/[^a-zA-Z0-9]/g, '');
          const cleanCol = effectiveColId.replace(/[^a-zA-Z0-9]/g, '');
          const uniqueSetRefNumber = `SET-VTR-${cleanCaseRef.slice(-6)}-${cleanCol}-${String(nextSequence).padStart(2, '0')}`;
          assignedUniqueSetRef = uniqueSetRefNumber;

          // Build complete set of agency requests & transactions
          const setAgencyRequests: PreviousInitiationVendorSummary[] = rawColVendors.map((v, vIdx) => {
            const canonicalReqId =
              v.requestId ||
              getAssignmentRequestId(v, app.id, vIdx, app, targetCol);

            return {
              assignmentId: v.assignmentId,
              requestId: canonicalReqId,
              parentVendorId: v.parentVendorId,
              agencyName: v.agencyName || v.vendorName || 'Empanelled Valuer Agency',
              vendorName: v.vendorName || v.agencyName,
              valuerName: v.valuerName || 'Empanelled Valuer',
              valuerContact: v.valuerContact,
              valuerEmail: v.valuerEmail,
              status: v.vendorStatus || 'Report Submitted',
              fairMarketValue: v.valuationAssessment?.fairMarketValue || v.fairMarketValue || fmv,
              realizableValue: v.valuationAssessment?.realizableValue || v.realizableValue || rv,
              submissionDate: v.valuationAssessment?.submittedAt || v.reportSubmittedDate || todayDateStr,
              inspectionDate: v.inspectionDate,
              slaTargetHours: v.slaTargetHours || 24,
              vendorFee: v.vendorFee || 7500,
              reportRefNumber: v.reportRefNumber || (app?.id ? `RPT-ACC-${app.id.slice(-4)}-${vIdx + 1}` : 'RPT-ACC-001'),
              remarks: v.valuationAssessment?.remarks || v.remarks || 'Valuation report accepted and parked in Valuation Trail',
              valuationAssessment: v.valuationAssessment || {
                fairMarketValue: fmv,
                realizableValue: rv,
                governmentGuidanceValue: guidance,
                distressValue: distress,
                ratePerSqFt: ratePerSqFt,
                builtUpAreaSqFt: targetCol?.builtUpAreaSqFt || app.collateral?.builtUpAreaSqFt,
                carpetAreaSqFt: targetCol?.carpetAreaSqFt || app.collateral?.carpetAreaSqFt,
                boundariesCheck: 'Boundaries verified with registered title deed schedule',
                physicalInspectionRemarks: 'Physical ground inspection completed with photographic evidence.',
                deviationRemarks: 'No major unauthorized deviations observed.',
                remarks: 'Approved by Credit Desk and parked in Valuation Trail',
                submittedAt: todayDateStr,
              },
              sitePhotos: v.sitePhotos,
              journeyMilestones: v.journeyMilestones,
              isCancelled: v.isCancelled,
              cancelledAt: v.cancelledAt,
              cancelledBy: v.cancelledBy,
              cancellationReason: v.cancellationReason,
            };
          });

          // Queries for this collateral / set
          const setQueries = (app.queries || []).filter(
            (q) => !q.collateralId || q.collateralId === effectiveColId || q.collateralId === 'ALL'
          );

          // Documents for this collateral / set
          const setDocuments = (app.documents || []).filter(
            (d) => !d.collateralId || d.collateralId === effectiveColId || d.collateralId === 'ALL'
          );

          // Invoices for this collateral / set
          const setInvoices = (app.billingInvoices || []).filter(
            (inv) => !inv.collateralId || inv.collateralId === effectiveColId
          );

          // Parked Set Record for Valuation Trail with assigned unique reference number
          const parkedCycleRecord: PreviousInitiationRecord = {
            id: `${app.id}-${effectiveColId}-${String(nextSequence).padStart(2, '0')}`,
            requestSetRefNumber: uniqueSetRefNumber,
            caseReferenceNumber: app.caseReferenceNumber,
            sourceLosAppId: app.sourceLosAppId,
            requestType: app.requestType || 'INITIAL',
            initiationPurpose:
              app.initiationPurpose ||
              app.reappraisalReason ||
              (app.requestType === 'SUBSEQUENT' ? 'Subsequent Tranche Valuation' : 'Initial Valuation for Loan Sanction'),
            trancheNumber: app.trancheNumber || 'Initial Sanction',
            initiatedDate: app.createdAt || todayDateStr,
            completedDate: todayDateStr,
            stage: 'ACCEPTED' as any,
            losStatus: app.losStatus || 'WIP',
            benchmarkValue: fmv,
            fairMarketValue: fmv,
            realizableValue: rv,
            governmentGuidanceValue: guidance,
            distressValue: distress,
            ratePerSqFt: ratePerSqFt,
            builtUpAreaSqFt: targetCol?.builtUpAreaSqFt || app.collateral?.builtUpAreaSqFt,
            carpetAreaSqFt: targetCol?.carpetAreaSqFt || app.collateral?.carpetAreaSqFt,
            collateralId: effectiveColId,
            propertyType: targetCol?.propertyType || app.collateral?.propertyType || 'Residential Apartment',
            propertyAddress: targetCol?.propertyAddress || app.collateral?.propertyAddress,
            constructionMilestone:
              app.constructionMilestone || 'Valuation accepted at verified construction milestone',
            trancheDisbursementAmount: app.trancheDisbursementAmount,
            tatHoursElapsed: app.tatHoursElapsed || 24,
            assignedVendors: setAgencyRequests,
            queries: setQueries,
            documents: setDocuments,
            invoices: setInvoices.map((inv) => ({
              invoiceId: inv.invoiceId,
              invoiceNumber: inv.invoiceNumber,
              vendorName: inv.vendorName,
              baseFee: inv.baseFee,
              totalAmount: inv.totalAmount,
              status: inv.status,
              initiationPurpose: inv.initiationPurpose,
            })),
            auditLogs: [
              {
                id: `LOG-APPR-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: 'Valuation Approved & Moved to Valuation Trail',
                stageFrom: app.currentStage,
                stageTo: 'ACCEPTED',
                details: `Valuation approved. Complete set of current requests moved to Valuation Trail under Unique Reference: ${uniqueSetRefNumber}. All agency mandates, valuation reports, queries, and billing transactions archived.`,
                collateralId: effectiveColId,
              },
              ...(app.auditLogs || []),
            ],
            bankReviewRemarks: `Valuation report reviewed and accepted under Unique Set Reference: ${uniqueSetRefNumber}. All transactions archived in Valuation Trail.`,
            bankReviewer: `${actorName} (${actorRole})`,
            approvalDate: todayDateStr,
            approvedBy: actorName,
          };

          const updatedCollaterals = (app.collaterals || []).map((col) => {
            if (col.collateralId === effectiveColId || !col.collateralId) {
              return {
                ...col,
                status: 'Valuation Accepted',
                valuationStatus: 'Valuation Accepted',
                isValuationAccepted: true,
                lastApprovedSetRef: uniqueSetRefNumber,
                financials: {
                  ...(col.financials || {}),
                  fairMarketValue: fmv,
                  realizableValue: rv,
                  governmentGuidanceValue: guidance,
                  distressValue: distress,
                  ratePerSqFt: ratePerSqFt,
                },
              };
            }
            return col;
          });

          const updatedCollateral = app.collateral
            ? {
                ...app.collateral,
                status: 'Valuation Accepted',
                valuationStatus: 'Valuation Accepted',
                isValuationAccepted: true,
                lastApprovedSetRef: uniqueSetRefNumber,
                financials: {
                  ...(app.collateral.financials || {}),
                  fairMarketValue: fmv,
                  realizableValue: rv,
                  governmentGuidanceValue: guidance,
                  distressValue: distress,
                  ratePerSqFt: ratePerSqFt,
                },
              }
            : app.collateral;

          const existingPrevious = (app.previousInitiations || []).filter(
            (p) => p.requestSetRefNumber !== uniqueSetRefNumber && p.id !== parkedCycleRecord.id
          );

          const updatedApp: ValuationApplication = {
            ...app,
            status: 'Final Acceptance',
            stage: 'Final Acceptance',
            currentStage: 'ACCEPTED',
            isPermanentlyClosed: true,
            isReportAccepted: true,
            isValuationAccepted: true,
            lastApprovedSetRef: uniqueSetRefNumber,
            lastUpdatedAt: nowStr,
            collaterals: updatedCollaterals,
            collateralsList: updatedCollaterals,
            collateral: updatedCollateral,
            previousInitiations: [parkedCycleRecord, ...existingPrevious],
            auditLogs: [
              {
                id: `LOG-APPR-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: 'Final Acceptance Approved & Mandate Closed',
                stageFrom: app.currentStage,
                stageTo: 'ACCEPTED',
                details: `Collateral valuation received Final Acceptance by Bank Desk. Request permanently closed (Reopening locked). Complete set archived to Valuation Trail under Unique Reference: ${uniqueSetRefNumber}.`,
                collateralId: effectiveColId,
              },
              ...(app.auditLogs || []),
            ],
          };

          // Table 3: Mark latest ReportVersion as Accepted
          setReportVersionsList((prev) =>
            prev.map((v) => {
              if (v.applicationId === appId || v.requestId?.includes(appId.replace(/[^a-zA-Z0-9]/g, '').slice(-6))) {
                if (v.status === 'Under Review' || v.status !== 'Superseded') {
                  return {
                    ...v,
                    status: 'Accepted' as const,
                    acceptedAt: todayDateStr,
                    acceptedBy: `${actorName} (${actorRole})`,
                  };
                }
              }
              return v;
            })
          );

          // Table 4: Record SLA STOP in SLA_Event_History
          const newSlaStopEvent: SlaEventHistory = {
            id: generateSlaEventId(appId),
            eventId: generateSlaEventId(appId),
            requestId: targetCol?.assignedVendors?.[0]?.requestId || appId,
            applicationId: appId,
            cycleNumber: app.cycleNumber || 1,
            eventType: 'STOP',
            timestamp: new Date().toLocaleString('en-IN'),
            actorName: actorName,
            actorRole: actorRole,
            remarks: `Final Acceptance completed. Case permanently closed. Further reopening disabled.`,
            durationMinutesElapsed: 1440,
          };
          setSlaEventsList((prev) => [newSlaStopEvent, ...prev]);

          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(
      assignedUniqueSetRef
        ? `Final Acceptance Approved! Mandate permanently closed (Reference: ${assignedUniqueSetRef}). Reopening disabled.`
        : 'Final Acceptance approved and mandate permanently closed.'
    );
  };

  // Request ID level Final Acceptance
  const handleApproveRequestValuation = (
    appId: string,
    requestId: string,
    assignmentId?: string,
    collateralId?: string
  ) => {
    const targetApp = applications.find((a) => a.id === appId);
    if (targetApp) {
      const effectiveColId = collateralId || targetApp.collateralId;
      const targetColObj = (targetApp.collateralsList || targetApp.collaterals || []).find(
        (c) => c.collateralId === effectiveColId
      );
      if (targetColObj && (targetColObj.isWaivedOff || targetColObj.status === 'WAIVED_OFF')) {
        showToast(`Action Restricted: Collateral ${effectiveColId} is Waived Off and ineligible for acceptance.`);
        return;
      }
      const auth = isActionPermittedForServiceBranch(
        targetApp,
        currentUser,
        branches,
        targetColObj || effectiveColId
      );
      if (!auth.allowed) {
        showToast(
          auth.reason ||
            `Action restricted: Request acceptance can only be performed by officers assigned to the Service Branch (${auth.serviceBranchCode}).`
        );
        return;
      }
    }

    const actorName = currentUser?.name || 'Bank Operations';
    const actorRole = currentUser?.designation || 'Credit Risk / Ops';
    const todayDateStr = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    let wasAllAccepted = false;

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const effectiveColId = collateralId || app.collateralId || 'COL-001';
          let targetVendor: VendorAssignment | undefined;

          const updatedVendors = (app.assignedVendors || []).map((v) => {
            if ((v.requestId && v.requestId === requestId) || (assignmentId && v.assignmentId === assignmentId)) {
              targetVendor = v;
              return {
                ...v,
                vendorStatus: 'Accepted' as const,
                isAccepted: true,
                acceptedAt: todayDateStr,
                acceptedBy: actorName,
              };
            }
            return v;
          });

          const updatedCollateralsList = (app.collateralsList || []).map((col) => {
            if (col.collateralId === effectiveColId || !col.collateralId) {
              const updatedColVendors = (col.assignedVendors || []).map((v) => {
                if ((v.requestId && v.requestId === requestId) || (assignmentId && v.assignmentId === assignmentId)) {
                  return {
                    ...v,
                    vendorStatus: 'Accepted' as const,
                    isAccepted: true,
                    acceptedAt: todayDateStr,
                    acceptedBy: actorName,
                  };
                }
                return v;
              });

              const fmv =
                targetVendor?.valuationAssessment?.fairMarketValue ||
                targetVendor?.fairMarketValue ||
                col.financials?.fairMarketValue;
              const rv =
                targetVendor?.valuationAssessment?.realizableValue ||
                targetVendor?.realizableValue ||
                (fmv ? Math.round(fmv * 0.9) : undefined);

              return {
                ...col,
                assignedVendors: updatedColVendors,
                financials: {
                  ...(col.financials || {}),
                  ...(fmv ? { fairMarketValue: fmv } : {}),
                  ...(rv ? { realizableValue: rv } : {}),
                },
              };
            }
            return col;
          });

          // Check if all active requests are now accepted
          const activeMandates = updatedVendors.filter((v) => !isAssignmentCancelled(v));
          const allAccepted =
            activeMandates.length > 0 &&
            activeMandates.every((v) => v.vendorStatus === 'Accepted' || (v as any).isAccepted);

          wasAllAccepted = allAccepted;

          const updatedAuditLogs = [
            {
              id: `LOG-APPR-${Date.now()}`,
              timestamp: new Date().toLocaleString(),
              actor: actorName,
              actorRole: actorRole,
              action: `Request ${requestId} Final Acceptance Approved`,
              stageFrom: app.currentStage,
              stageTo: allAccepted ? 'ACCEPTED' : app.currentStage,
              details: `Final acceptance granted for Request ID ${requestId} (${targetVendor?.agencyName || 'Agency'}). Assessed FMV: ₹${(targetVendor?.valuationAssessment?.fairMarketValue || targetVendor?.fairMarketValue || 0).toLocaleString('en-IN')}.${allAccepted ? ' Entire mandate permanently closed.' : ''}`,
              collateralId: effectiveColId,
            },
            ...(app.auditLogs || []),
          ];

          const updatedApp: ValuationApplication = {
            ...app,
            assignedVendors: updatedVendors,
            collateralsList: updatedCollateralsList,
            currentStage: allAccepted ? 'ACCEPTED' : app.currentStage,
            status: allAccepted ? 'Final Acceptance' : app.status,
            stage: allAccepted ? 'Final Acceptance' : app.stage,
            isPermanentlyClosed: allAccepted ? true : app.isPermanentlyClosed,
            isReportAccepted: allAccepted ? true : app.isReportAccepted,
            auditLogs: updatedAuditLogs,
            lastUpdatedAt: 'Just now',
          };

          // Table 3: Mark this request's latest ReportVersion as Accepted
          setReportVersionsList((prev) =>
            prev.map((v) => {
              if (v.requestId === requestId || v.applicationId === appId) {
                if (v.status === 'Under Review' || v.status !== 'Superseded') {
                  return {
                    ...v,
                    status: 'Accepted' as const,
                    acceptedAt: todayDateStr,
                    acceptedBy: `${actorName} (${actorRole})`,
                  };
                }
              }
              return v;
            })
          );

          // Table 4: Record SLA STOP in SLA_Event_History
          if (allAccepted) {
            const newSlaStopEvent: SlaEventHistory = {
              id: generateSlaEventId(requestId || appId),
              eventId: generateSlaEventId(requestId || appId),
              requestId: requestId || appId,
              applicationId: appId,
              cycleNumber: app.cycleNumber || 1,
              eventType: 'STOP',
              timestamp: new Date().toLocaleString('en-IN'),
              actorName: actorName,
              actorRole: actorRole,
              remarks: `Final Acceptance approved for Request ${requestId}. Case permanently closed. Further reopening disabled.`,
              durationMinutesElapsed: 1440,
            };
            setSlaEventsList((prev) => [newSlaStopEvent, ...prev]);
          }

          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(`Request ID ${requestId} Final Acceptance approved.${wasAllAccepted ? ' Mandate permanently closed.' : ''}`);
  };

  // Raise Query (Supports vendor channel and collateral tagging)
  const handleRaiseQuery = (
    appId: string,
    subject: string,
    category: any,
    message: string,
    recipient: string,
    priority: Priority,
    targetVendorId?: string,
    targetVendorName?: string,
    collateralId?: string
  ) => {
    const actorName = currentUser?.name || 'Authorized User';
    const actorRole = currentUser?.designation || currentUser?.role || 'Staff';
    const queryNum = `QRY-${Date.now().toString().slice(-4)}`;

    const isAgencySender =
      currentUser?.userType === 'VENDOR_USER' ||
      currentUser?.role === 'VENDOR_PARENT_ADMIN' ||
      currentUser?.role === 'VENDOR_FIELD_VALUER' ||
      actorRole.toLowerCase().includes('valuer') ||
      actorRole.toLowerCase().includes('agency') ||
      Boolean(currentUser?.parentVendorId);

    const effectiveVendorId = isAgencySender
      ? currentUser?.parentVendorId || targetVendorId || 'PVEN-CBRE-01'
      : targetVendorId || 'ALL';

    const effectiveVendorName = isAgencySender
      ? currentUser?.agencyName || targetVendorName || 'Valuation Agency'
      : targetVendorName || 'All Assigned Valuers';

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const newQuery: QueryThread = {
            id: queryNum,
            queryNo: queryNum,
            subject: subject || (isAgencySender ? 'Agency Clarification Request' : 'Valuation Clarification'),
            category: category || 'General',
            raisedBy: actorName,
            raisedByRole: actorRole,
            raisedTo: isAgencySender ? 'Bank Operations & Credit Team' : (recipient || effectiveVendorName),
            raisedToRole: isAgencySender ? 'Bank Credit Operations' : 'Valuation Agency Lead',
            createdAt: new Date().toLocaleString(),
            status: isAgencySender ? 'Query Raised' : 'Open',
            priority: priority || 'HIGH',
            targetVendorId: effectiveVendorId,
            targetVendorName: effectiveVendorName,
            raisingVendorId: isAgencySender ? effectiveVendorId : undefined,
            vendorId: effectiveVendorId,
            vendorName: effectiveVendorName,
            collateralId: collateralId || 'ALL',
            isBroadcast: !effectiveVendorId || effectiveVendorId === 'ALL',
            messages: [
              {
                id: `MSG-${Date.now()}`,
                sender: actorName,
                senderRole: actorRole,
                timestamp: new Date().toLocaleString(),
                message: message,
              },
            ],
          };

          // If raised by agency, update that agency's vendorStatus to 'Query Raised' across all structures
          let updatedAssignedVendors = app.assignedVendors || [];
          if (isAgencySender) {
            updatedAssignedVendors = updatedAssignedVendors.map((v) => {
              const isMatch =
                effectiveVendorId === 'ALL' ||
                v.parentVendorId === effectiveVendorId ||
                (v as any).vendorId === effectiveVendorId ||
                updatedAssignedVendors.length === 1;
              if (isMatch && v.vendorStatus !== 'Cancelled') {
                return {
                  ...v,
                  vendorStatus: 'Query Raised' as const,
                };
              }
              return v;
            });
          }

          const updatedVendor =
            isAgencySender && app.vendor && app.vendor.vendorStatus !== 'Cancelled'
              ? { ...app.vendor, vendorStatus: 'Query Raised' as const }
              : app.vendor;

          const updatedCollateralsList = (app.collateralsList || []).map((col) => {
            if (!col.assignedVendors) return col;
            return {
              ...col,
              assignedVendors: col.assignedVendors.map((v) => {
                const isMatch =
                  effectiveVendorId === 'ALL' ||
                  v.parentVendorId === effectiveVendorId ||
                  (v as any).vendorId === effectiveVendorId ||
                  (col.assignedVendors || []).length === 1;
                if (isAgencySender && isMatch && v.vendorStatus !== 'Cancelled') {
                  return { ...v, vendorStatus: 'Query Raised' as const };
                }
                return v;
              }),
            };
          });

          const updatedApp: ValuationApplication = {
            ...app,
            vendor: updatedVendor,
            assignedVendors: updatedAssignedVendors,
            collateralsList: updatedCollateralsList.length > 0 ? updatedCollateralsList : app.collateralsList,
            queries: [newQuery, ...(app.queries || [])],
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: isAgencySender ? 'Agency Query Raised' : 'Clarification Query Raised',
                details: isAgencySender
                  ? `[${queryNum}] ${subject}: Raised by ${effectiveVendorName} to Bank. Valuation report submission blocked until Bank revert and agency closure.`
                  : `[${queryNum}] ${subject}: Directed to ${effectiveVendorName}`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    setQueryModalAppId(null);
    setQueryModalDefaultVendorId(undefined);

    if (isAgencySender) {
      showToast(
        `Query ${queryNum} raised by ${effectiveVendorName}. Visible on Bank User screen for revert.`
      );
    } else {
      showToast(`Query ${queryNum} submitted to ${effectiveVendorName}.`);
    }
  };

  // Bank User Revert Query to Agency
  const handleRevertQuery = (appId: string, queryId: string, revertText: string) => {
    const actorName = currentUser?.name || 'Bank Credit Operations';
    const actorRole = currentUser?.designation || currentUser?.role || 'Bank Operations';

    const targetApp = applications.find((a) => a.id === appId);
    if (targetApp) {
      const auth = isActionPermittedForServiceBranch(targetApp, currentUser, branches);
      if (!auth.allowed && currentUser?.role !== 'BANK_ADMIN' && currentUser?.userType !== 'BANK_USER') {
        showToast(
          auth.reason ||
            `Action restricted: Query reverts are permitted only by authorized bank officers.`
        );
        return;
      }
    }

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          let revertedVendorId: string | undefined;
          let revertedVendorName: string | undefined;

          const updatedQueries = (app.queries || []).map((q) => {
            if (q.id === queryId || q.queryNo === queryId) {
              revertedVendorId = q.raisingVendorId || q.targetVendorId || q.vendorId;
              revertedVendorName = q.vendorName || q.targetVendorName;

              const revertMsg = {
                id: `MSG-${Date.now()}`,
                sender: `${actorName} (Bank Revert)`,
                senderRole: actorRole,
                timestamp: new Date().toLocaleString(),
                message: revertText,
              };

              return {
                ...q,
                status: 'Query Reverted' as const,
                revertedBy: actorName,
                revertedAt: new Date().toLocaleString(),
                revertMessage: revertText,
                messages: [...(q.messages || []), revertMsg],
              };
            }
            return q;
          });

          // Update matching vendor's status to 'Query Reverted' across assignedVendors, vendor, collateralsList
          const updatedAssignedVendors = (app.assignedVendors || []).map((v) => {
            if (
              (v.parentVendorId === revertedVendorId || v.agencyName === revertedVendorName || !revertedVendorId) &&
              v.vendorStatus !== 'Cancelled'
            ) {
              return {
                ...v,
                vendorStatus: 'Query Reverted' as const,
              };
            }
            return v;
          });

          const updatedVendor =
            app.vendor &&
            (app.vendor.parentVendorId === revertedVendorId || app.vendor.agencyName === revertedVendorName || !revertedVendorId) &&
            app.vendor.vendorStatus !== 'Cancelled'
              ? { ...app.vendor, vendorStatus: 'Query Reverted' as const }
              : app.vendor;

          const updatedCollateralsList = (app.collateralsList || []).map((col) => {
            if (!col.assignedVendors) return col;
            return {
              ...col,
              assignedVendors: col.assignedVendors.map((v) => {
                if (
                  (v.parentVendorId === revertedVendorId || v.agencyName === revertedVendorName || !revertedVendorId) &&
                  v.vendorStatus !== 'Cancelled'
                ) {
                  return { ...v, vendorStatus: 'Query Reverted' as const };
                }
                return v;
              }),
            };
          });

          const updatedApp: ValuationApplication = {
            ...app,
            vendor: updatedVendor,
            assignedVendors: updatedAssignedVendors,
            collateralsList: updatedCollateralsList.length > 0 ? updatedCollateralsList : app.collateralsList,
            queries: updatedQueries,
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: 'Query Reverted by Bank',
                details: `Bank user reverted Query [${queryId}] to Agency [${revertedVendorName || 'Agency'}]. Revert remarks: "${revertText}". Agency must verify and close the query.`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(`Query ${queryId} reverted to agency. Awaiting agency verification and closure.`);
  };

  // Agency Verifies and Resolves / Closes Query
  const handleResolveQuery = (appId: string, queryId: string, remarks?: string) => {
    const actorName = currentUser?.name || 'Valuation Agency Lead';
    const actorRole = currentUser?.designation || currentUser?.role || 'Registered Valuer';

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          let resolvedVendorId: string | undefined;
          let resolvedVendorName: string | undefined;

          const updatedQueries = (app.queries || []).map((q) => {
            if (q.id === queryId || q.queryNo === queryId) {
              resolvedVendorId = q.raisingVendorId || q.targetVendorId || q.vendorId;
              resolvedVendorName = q.vendorName || q.targetVendorName;

              const resolveMsg = {
                id: `MSG-${Date.now()}`,
                sender: `${actorName} (Verified & Closed)`,
                senderRole: actorRole,
                timestamp: new Date().toLocaleString(),
                message: remarks || 'Agency has verified the bank revert. Query resolved and closed. Report submission unblocked.',
              };

              return {
                ...q,
                status: 'Query Resolved' as const,
                resolvedBy: actorName,
                resolvedAt: new Date().toLocaleString(),
                messages: [...(q.messages || []), resolveMsg],
              };
            }
            return q;
          });

          // Check if there are other open queries for this vendor
          const hasOtherOpenQueries = updatedQueries.some(
            (q) =>
              (q.targetVendorId === resolvedVendorId ||
                q.vendorId === resolvedVendorId ||
                q.raisingVendorId === resolvedVendorId) &&
              (q.status === 'Open' || q.status === 'Query Raised' || q.status === 'Query Reverted')
          );

          // Update vendor status to Query Resolved / Site Inspection Scheduled / Acknowledged
          const updatedAssignedVendors = (app.assignedVendors || []).map((v) => {
            if (
              (v.parentVendorId === resolvedVendorId || v.agencyName === resolvedVendorName) &&
              v.vendorStatus !== 'Cancelled'
            ) {
              const restoredStatus = hasOtherOpenQueries
                ? v.vendorStatus
                : v.inspectionDate
                ? ('Site Inspection Scheduled' as const)
                : ('Query Resolved' as const);

              return {
                ...v,
                vendorStatus: restoredStatus,
              };
            }
            return v;
          });

          const updatedVendor =
            app.vendor &&
            (app.vendor.parentVendorId === resolvedVendorId || app.vendor.agencyName === resolvedVendorName) &&
            app.vendor.vendorStatus !== 'Cancelled'
              ? {
                  ...app.vendor,
                  vendorStatus: hasOtherOpenQueries
                    ? app.vendor.vendorStatus
                    : app.vendor.inspectionDate
                    ? ('Site Inspection Scheduled' as const)
                    : ('Query Resolved' as const),
                }
              : app.vendor;

          const updatedCollateralsList = (app.collateralsList || []).map((col) => {
            if (!col.assignedVendors) return col;
            return {
              ...col,
              assignedVendors: col.assignedVendors.map((v) => {
                if (
                  (v.parentVendorId === resolvedVendorId || v.agencyName === resolvedVendorName) &&
                  v.vendorStatus !== 'Cancelled'
                ) {
                  return {
                    ...v,
                    vendorStatus: hasOtherOpenQueries
                      ? v.vendorStatus
                      : v.inspectionDate
                      ? ('Site Inspection Scheduled' as const)
                      : ('Query Resolved' as const),
                  };
                }
                return v;
              }),
            };
          });

          const updatedApp: ValuationApplication = {
            ...app,
            vendor: updatedVendor,
            assignedVendors: updatedAssignedVendors,
            collateralsList: updatedCollateralsList.length > 0 ? updatedCollateralsList : app.collateralsList,
            queries: updatedQueries,
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: 'Query Verified & Closed by Agency',
                details: `Agency [${resolvedVendorName || 'Agency'}] verified bank revert and resolved Query [${queryId}]. Valuation report submission is now unblocked.`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast(`Query ${queryId} verified and closed. Report submission is now unblocked.`);
  };

  // Add Query Reply (General reply / Revert fallback)
  const handleAddQueryReply = (appId: string, queryId: string, replyText: string) => {
    const actorName = currentUser?.name || 'Bank Operations';
    const actorRole = currentUser?.designation || currentUser?.role || 'User';

    const isBank =
      currentUser?.role === 'ADMIN' ||
      currentUser?.role === 'SUPER_ADMIN' ||
      currentUser?.role === 'BRANCH_OPS' ||
      currentUser?.role === 'CREDIT_APPROVER' ||
      currentUser?.role === 'HUB_OPS' ||
      actorRole.toLowerCase().includes('bank') ||
      actorRole.toLowerCase().includes('officer');

    const targetApp = applications.find((a) => a.id === appId);
    const targetQ = targetApp?.queries?.find((q) => q.id === queryId || q.queryNo === queryId);

    // If bank is replying to an agency query that is 'Query Raised' or 'Open', treat as Query Revert!
    if (isBank && (targetQ?.status === 'Query Raised' || targetQ?.status === 'Open')) {
      handleRevertQuery(appId, queryId, replyText);
      return;
    }

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const updatedQueries = (app.queries || []).map((q) => {
            if (q.id === queryId || q.queryNo === queryId) {
              const newMsg = {
                id: `MSG-${Date.now()}`,
                sender: actorName,
                senderRole: actorRole,
                timestamp: new Date().toLocaleString(),
                message: replyText,
              };

              return {
                ...q,
                status: 'Responded' as const,
                messages: [...(q.messages || []), newMsg],
              };
            }
            return q;
          });

          const updatedApp: ValuationApplication = {
            ...app,
            queries: updatedQueries,
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: 'Query Response Submitted',
                details: `Response posted on Query [${queryId}] by ${actorName}`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    showToast('Reply logged to query thread.');
  };

  // Upload Document (Collateral & Vendor tagged)
  const handleUploadDocument = (appId: string, docData: Partial<ApplicationDocument>) => {
    const actorName = currentUser?.name || 'Bank Operations';
    const actorRole = currentUser?.designation || 'Officer';

    const newDoc: ApplicationDocument = {
      id: `DOC-${Date.now()}`,
      title: docData.title || 'Supporting Legal/Technical Document',
      category: docData.category || 'Technical & Approvals',
      fileName: docData.fileName || 'Uploaded_Document.pdf',
      fileSize: docData.fileSize || '2.4 MB',
      fileType: docData.fileType || 'PDF',
      uploadedBy: actorName,
      uploadedRole: actorRole,
      uploadedAt: new Date().toLocaleString(),
      verificationStatus: 'Pending',
      isSharedWithVendor: docData.isSharedWithVendor ?? true,
      sharedWithVendors: docData.sharedWithVendors ?? true,
      collateralId: docData.collateralId || 'ALL',
      collateralName: docData.collateralName || 'All Collaterals',
      targetVendorIds: docData.targetVendorIds || ['ALL'],
      targetVendorNames: docData.targetVendorNames || ['All Assigned Valuers'],
      notes: docData.notes || '',
    };

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const updatedApp: ValuationApplication = {
            ...app,
            documents: [...app.documents, newDoc],
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: 'Document Uploaded',
                details: `Uploaded ${newDoc.title} (${newDoc.category}). Associated: ${newDoc.collateralName}. Target Valuers: ${newDoc.targetVendorNames?.join(', ')}.`,
              },
              ...app.auditLogs,
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    setUploadModalAppId(null);
    showToast(`Document '${newDoc.title}' uploaded successfully.`);
  };

  // Document verification
  const handleVerifyDocument = (appId: string, docId: string) => {
    const actorName = currentUser?.name || 'Authorized Bank Officer';

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const updatedDocs = app.documents.map((doc) => {
            if (doc.id === docId) {
              return {
                ...doc,
                verificationStatus: 'Verified' as const,
                verifiedBy: actorName,
                verifiedAt: new Date().toLocaleString(),
              };
            }
            return doc;
          });

          const updatedApp: ValuationApplication = {
            ...app,
            documents: updatedDocs,
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: currentUser?.designation || 'Officer',
                action: 'Document Verified',
                details: `Document [${docId}] marked Verified after scrutiny.`,
              },
              ...app.auditLogs,
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );
    showToast('Document verified successfully.');
  };

  // UAM Operations Handlers
  const handleOnboardBankEmployee = (employee: Partial<BankEmployee>) => {
    const newEmp: BankEmployee = {
      employeeId: employee.employeeId || `EMP-BNK-${Math.floor(Math.random() * 9000) + 1000}`,
      name: employee.name || 'New Employee',
      email: employee.email || 'employee@bank.com',
      mobile: employee.mobile || '+91 98000 00000',
      role: employee.role || 'BRANCH_OPS',
      designation: employee.designation || 'Operations Officer',
      department: employee.department || 'Branch Banking',
      branchScope: employee.branchScope || 'SINGLE',
      assignedBranchCodes: employee.assignedBranchCodes || ['BLR-HSR'],
      permissions: employee.permissions || {
        dashboard: true,
        valuationProcess: true,
        createRequest: true,
        approveValuation: false,
        documentCentre: true,
        queryWorkspace: true,
        exceptionWorkspace: false,
        auditTrail: true,
        vendorUamManagement: false,
        employeeUamManagement: false,
        mastersConfiguration: false,
      },
      status: 'ACTIVE',
      mfaEnabled: true,
      mfaMethod: 'SMS_OTP',
      lastLoginAt: 'Never',
      effectiveFrom: new Date().toISOString().split('T')[0],
      createdDate: new Date().toISOString().split('T')[0],
    };

    setBankEmployees((prev) => [newEmp, ...prev]);
    syncEmployeeDoc(newEmp);

    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: newEmp.name,
      targetType: 'BANK_EMPLOYEE',
      action: 'USER_CREATED',
      details: `Created new Bank Employee: ${newEmp.name} (${newEmp.role}) for branch(es) ${newEmp.assignedBranchCodes.join(', ')}`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`Bank employee ${newEmp.name} onboarded successfully.`);
  };

  const handleEmpanelParentVendor = (vendor: Partial<ParentVendor>) => {
    const uniqueId =
      vendor.parentVendorId?.trim() ||
      `PVEN-AGY-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 9000) + 1000}`;

    const newVendor: ParentVendor = {
      parentVendorId: uniqueId,
      agencyName: vendor.agencyName || 'New Valuation Agency',
      agencyType: vendor.agencyType || 'VALUER',
      agencyTypeName: vendor.agencyTypeName || 'Valuer',
      agreementId: vendor.agreementId || 'AGR-2026-001',
      agreementStatus: vendor.agreementStatus || 'Active',
      userId: vendor.userId || vendor.primaryEmail || 'agency.admin@valuation.com',
      role: vendor.role || 'VENDOR_PARENT_ADMIN',
      corporateCin: vendor.corporateCin || 'U74140KA2020PTC139822',
      ibbiFirmRegistration: vendor.ibbiFirmRegistration || 'IBBI/RV-E/02/2022/155',
      empanelmentDate: vendor.empanelmentDate || new Date().toISOString().split('T')[0],
      contractExpiryDate: vendor.contractExpiryDate || '2027-12-31',
      primaryEmail: vendor.primaryEmail || 'agency@valuation.com',
      primaryPhone: vendor.primaryPhone || '+91 98000 11111',
      contactPerson: vendor.contactPerson || 'Lead Appraiser',
      mappedBranchCodes: vendor.mappedBranchCodes || ['BLR-HSR', 'BLR-IND'],
      slaHours: vendor.slaHours || 24,
      baseFee: vendor.baseFee || 7500,
      performanceRating: 4.8,
      totalValuationsCompleted: 0,
      activeRequestsCount: 0,
      address: vendor.address || 'Corporate Tower, MG Road',
      city: vendor.city || 'Bengaluru',
      status: 'ACTIVE',
      childAccounts: vendor.childAccounts || [],
    };

    setParentVendors((prev) => [newVendor, ...prev.filter((p) => p.parentVendorId !== newVendor.parentVendorId)]);
    syncVendorDoc(newVendor);

    const userEmail = newVendor.userId || newVendor.primaryEmail;
    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: userEmail,
      targetType: 'VENDOR_PARENT',
      action: 'USER_CREATED',
      details: `Created Agency User ID: ${userEmail} (${newVendor.agencyName}) linked to Agreement ID: ${newVendor.agreementId} with Role: ${newVendor.role || 'VENDOR_PARENT_ADMIN'}.`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`Agency User ID '${userEmail}' created successfully under Agreement ${newVendor.agreementId}.`);
  };

  const handleUpdateParentVendor = (updatedVendor: ParentVendor) => {
    setParentVendors((prev) =>
      prev.map((pv) => (pv.parentVendorId === updatedVendor.parentVendorId ? updatedVendor : pv))
    );
    syncVendorDoc(updatedVendor);

    const userEmail = updatedVendor.userId || updatedVendor.primaryEmail;
    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'Bank Admin',
      performedBy: currentUser?.name || 'Bank Admin',
      targetUser: userEmail,
      targetType: 'VENDOR_PARENT',
      action: 'USER_MODIFIED',
      details: `Updated Agency User ID: ${userEmail} (${updatedVendor.agencyName}): Mobile=${updatedVendor.primaryPhone}, Role=${updatedVendor.role}, Status=${updatedVendor.status}.`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    syncMasterDoc('uamLogs', { list: [newLog, ...uamLogs] });
    showToast(`Agency User ID '${userEmail}' updated successfully.`);
  };

  const handleAddChildValuer = (parentVendorId: string, child: Partial<VendorChildAccount>) => {
    const assignedCodes =
      child.mappedBranchCodes && child.mappedBranchCodes.length > 0
        ? child.mappedBranchCodes
        : [child.mappedBranchCode || 'BLR-HSR'];
    const assignedNames =
      child.mappedBranchNames && child.mappedBranchNames.length > 0
        ? child.mappedBranchNames
        : [child.mappedBranchName || 'Bengaluru - HSR Layout'];

    const newChild: VendorChildAccount = {
      childId: child.childId || `CH-VAL-${Math.floor(Math.random() * 9000) + 1000}`,
      parentVendorId,
      valuerName: child.valuerName || 'New Valuer',
      designation: child.designation || 'Senior Field Valuer',
      email: child.email || 'valuer@agency.com',
      phone: child.phone || '+91 98000 22222',
      ibbiRegNo: child.ibbiRegNo || 'IBBI/RV/02/2026/1001',
      qualification: child.qualification || 'B.E. Civil, FIV',
      status: 'ACTIVE',
      mappedBranchCode: assignedCodes[0],
      mappedBranchName: assignedNames[0],
      mappedBranchCodes: assignedCodes,
      mappedBranchNames: assignedNames,
      assignedDate: new Date().toISOString().split('T')[0],
      activeAssignments: 0,
      completedValuations: 0,
      agreementId: child.agreementId,
    };

    setParentVendors((prev) =>
      prev.map((pv) => {
        if (pv.parentVendorId === parentVendorId) {
          const updatedPv: ParentVendor = {
            ...pv,
            childAccounts: [...(pv.childAccounts || []), newChild],
          };
          syncVendorDoc(updatedPv);
          return updatedPv;
        }
        return pv;
      })
    );

    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: newChild.valuerName,
      targetType: 'VENDOR_CHILD',
      action: 'USER_CREATED',
      details: `Added field valuer ${newChild.valuerName} under agency ${parentVendorId} with ${assignedCodes.length} service branches (${assignedCodes.join(', ')})`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`Valuer ${newChild.valuerName} registered with ${assignedCodes.length} branch jurisdiction(s).`);
  };

  const handleUpdateChildValuerBranches = (
    parentVendorId: string,
    childId: string,
    branchCodes: string[],
    branchNames: string[]
  ) => {
    setParentVendors((prev) =>
      prev.map((pv) => {
        if (pv.parentVendorId === parentVendorId) {
          const updatedChildren = (pv.childAccounts || []).map((ch) => {
            if (ch.childId === childId) {
              const primaryCode = branchCodes[0] || ch.mappedBranchCode;
              const primaryName = branchNames[0] || ch.mappedBranchName;
              return {
                ...ch,
                mappedBranchCode: primaryCode,
                mappedBranchName: primaryName,
                mappedBranchCodes: branchCodes,
                mappedBranchNames: branchNames,
              };
            }
            return ch;
          });
          const updatedPv: ParentVendor = {
            ...pv,
            childAccounts: updatedChildren,
          };
          syncVendorDoc(updatedPv);
          return updatedPv;
        }
        return pv;
      })
    );
    showToast(`Assigned ${branchCodes.length} branch jurisdiction(s) to field valuer.`);
  };

  const handleUpdateBranchMapping = (parentVendorId: string, updatedBranches: string[]) => {
    let targetVendor: ParentVendor | undefined;
    setParentVendors((prev) =>
      prev.map((pv) => {
        if (pv.parentVendorId === parentVendorId) {
          const updatedPv: ParentVendor = { ...pv, mappedBranchCodes: updatedBranches };
          targetVendor = updatedPv;
          syncVendorDoc(updatedPv);
          return updatedPv;
        }
        return pv;
      })
    );
    // Keep linked AgencyAgreement.serviceBranchCodes aligned with updated branch mapping
    setAgencyAgreements((prev) => {
      let changed = false;
      const updated = prev.map((agr) => {
        const isMatch =
          agr.parentVendorId === parentVendorId ||
          (agr as any).linkedVendorId === parentVendorId ||
          (targetVendor?.agreementId && agr.agreementId === targetVendor.agreementId);
        if (isMatch) {
          changed = true;
          const nextAgr: AgencyAgreement = { ...agr, serviceBranchCodes: updatedBranches };
          syncAgreementDoc(nextAgr).catch(() => {});
          return nextAgr;
        }
        return agr;
      });
      if (changed) {
        try {
          localStorage.setItem('mybank_agency_agreements', JSON.stringify(updated));
        } catch (e) {}
        syncMasterDoc('agencyAgreements', { list: updated }).catch(() => {});
      }
      return changed ? updated : prev;
    });
    showToast('Branch empanelment jurisdiction updated.');
  };

  const handleToggleEmployeeStatus = (empId: string) => {
    setBankEmployees((prev) =>
      prev.map((emp) => {
        if (emp.employeeId === empId) {
          const nextStatus = emp.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
          const updatedEmp: BankEmployee = { ...emp, status: nextStatus };
          syncEmployeeDoc(updatedEmp);
          return updatedEmp;
        }
        return emp;
      })
    );
    showToast(`Employee ${empId} status updated.`);
  };

  const handleResetEmployeeMfa = (empId: string) => {
    showToast(`MFA reset token generated and sent to employee ${empId}.`);
  };

  const handleUpdateEmployee = (updatedEmp: BankEmployee) => {
    setBankEmployees((prev) =>
      prev.map((e) => (e.employeeId === updatedEmp.employeeId ? updatedEmp : e))
    );
    syncEmployeeDoc(updatedEmp);
    showToast(`Employee profile & permissions updated for ${updatedEmp.name}.`);
  };

  const handleToggleVendorStatus = (parentVendorId: string) => {
    setParentVendors((prev) =>
      prev.map((pv) => {
        if (pv.parentVendorId === parentVendorId) {
          const nextStatus = pv.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
          const updatedPv: ParentVendor = { ...pv, status: nextStatus };
          syncVendorDoc(updatedPv);
          return updatedPv;
        }
        return pv;
      })
    );
    showToast(`Agency status updated.`);
  };

  const handleToggleChildStatus = (
    parentVendorId: string,
    childId: string,
    newStatus?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
  ) => {
    setParentVendors((prev) =>
      prev.map((pv) => {
        if (pv.parentVendorId === parentVendorId) {
          const updatedPv: ParentVendor = {
            ...pv,
            childAccounts: (pv.childAccounts || []).map((ch) => {
              if (ch.childId === childId) {
                const targetStatus: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' =
                  newStatus !== undefined
                    ? newStatus
                    : ch.status === 'ACTIVE'
                    ? 'INACTIVE'
                    : ch.status === 'INACTIVE'
                    ? 'SUSPENDED'
                    : 'ACTIVE';
                return { ...ch, status: targetStatus };
              }
              return ch;
            }),
          };
          syncVendorDoc(updatedPv);
          return updatedPv;
        }
        return pv;
      })
    );
    showToast(newStatus ? `Valuer marked as ${newStatus}.` : 'Valuer access status updated.');
  };

  const handleUpdateVendorEmail = (parentVendorId: string, newEmail: string) => {
    setParentVendors((prev) =>
      prev.map((pv) => {
        if (pv.parentVendorId === parentVendorId) {
          const updatedPv: ParentVendor = {
            ...pv,
            primaryEmail: newEmail,
            userId: newEmail,
          };
          syncVendorDoc(updatedPv);
          return updatedPv;
        }
        return pv;
      })
    );
    showToast(`Agency email and login User ID updated to ${newEmail}.`);
  };

  // Masters Management Handlers
  const handleUpdateSlaRule = (updatedRule: SlaMasterRule) => {
    setSlaRules((prev) => {
      const updated = prev.map((r) => (r.ruleId === updatedRule.ruleId ? updatedRule : r));
      syncMasterDoc('slaRules', { list: updated });
      return updated;
    });
    showToast(`SLA Rule for ${updatedRule.propertyType} updated.`);
  };

  const handleAddSlaRule = (newRule: SlaMasterRule) => {
    setSlaRules((prev) => {
      const updated = [...prev, newRule];
      syncMasterDoc('slaRules', { list: updated });
      return updated;
    });
    showToast(`New SLA tier for ${newRule.propertyType} added.`);
  };

  const handleAddReasonCode = (newReason: ReasonCodeMaster) => {
    setReasonCodes((prev) => {
      const updated = [...prev, newReason];
      syncMasterDoc('reasonCodes', { list: updated });
      return updated;
    });
    showToast(`Reason code ${newReason.code} registered.`);
  };

  const handleUpdateReasonCode = (updatedReason: ReasonCodeMaster) => {
    setReasonCodes((prev) => {
      const updated = prev.map((r) => (r.code === updatedReason.code ? updatedReason : r));
      syncMasterDoc('reasonCodes', { list: updated });
      return updated;
    });
    showToast(`Reason code ${updatedReason.code} updated.`);
  };

  const handleAddLosSystem = (newSystem: SourceLosSystem) => {
    setLosSystems((prev) => {
      const updated = [...prev, newSystem];
      syncMasterDoc('losSystems', { list: updated });
      return updated;
    });
    showToast(`LOS System ${newSystem.systemName} (${newSystem.systemCode}) connected.`);
  };

  const handleUpdateLosSystem = (updatedSystem: SourceLosSystem) => {
    setLosSystems((prev) => {
      const updated = prev.map((s) => (s.systemId === updatedSystem.systemId ? updatedSystem : s));
      syncMasterDoc('losSystems', { list: updated });
      return updated;
    });
    showToast(`LOS System ${updatedSystem.systemName} configuration saved.`);
  };

  const handleToggleBranchStatus = (branchCode: string) => {
    setBranches((prev) => {
      const updated = prev.map((b) => {
        if (b.branchCode === branchCode) {
          const nextStatus = (b.status ?? 'ACTIVE') === 'ACTIVE' ? ('INACTIVE' as const) : ('ACTIVE' as const);
          const updatedB = { ...b, status: nextStatus };
          syncBranchDoc(updatedB);
          return updatedB;
        }
        return b;
      });
      return updated;
    });
    showToast(`Branch ${branchCode} status updated.`);
  };

  // Geographic Master Handlers
  const handleAddState = (newState: StateMaster) => {
    setStates((prev) => {
      const updated = [newState, ...prev];
      try {
        localStorage.setItem('mybank_state_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('stateMasters', { list: updated });
      return updated;
    });
    showToast(`State ${newState.stateName} (${newState.stateCode}) registered.`);
  };

  const handleUpdateState = (updatedState: StateMaster) => {
    setStates((prev) => {
      const updated = prev.map((s) => (s.stateCode === updatedState.stateCode ? updatedState : s));
      try {
        localStorage.setItem('mybank_state_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('stateMasters', { list: updated });
      return updated;
    });
    showToast(`State ${updatedState.stateName} updated.`);
  };

  const handleToggleStateStatus = (stateCode: string) => {
    setStates((prev) => {
      const updated = prev.map((s) => {
        if (s.stateCode === stateCode) {
          const nextStatus = s.status === 'ACTIVE' ? ('INACTIVE' as const) : ('ACTIVE' as const);
          return { ...s, status: nextStatus };
        }
        return s;
      });
      try {
        localStorage.setItem('mybank_state_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('stateMasters', { list: updated });
      return updated;
    });
    showToast(`State status updated.`);
  };

  const handleAddRegion = (newRegion: RegionMaster) => {
    setRegions((prev) => {
      const updated = [newRegion, ...prev];
      try {
        localStorage.setItem('mybank_region_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('regionMasters', { list: updated });
      return updated;
    });
    showToast(`Region ${newRegion.regionName} (${newRegion.regionCode}) registered.`);
  };

  const handleUpdateRegion = (updatedRegion: RegionMaster) => {
    setRegions((prev) => {
      const updated = prev.map((r) => (r.regionCode === updatedRegion.regionCode ? updatedRegion : r));
      try {
        localStorage.setItem('mybank_region_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('regionMasters', { list: updated });
      return updated;
    });
    showToast(`Region ${updatedRegion.regionName} updated.`);
  };

  const handleToggleRegionStatus = (regionCode: string) => {
    setRegions((prev) => {
      const updated = prev.map((r) => {
        if (r.regionCode === regionCode) {
          const nextStatus = r.status === 'ACTIVE' ? ('INACTIVE' as const) : ('ACTIVE' as const);
          return { ...r, status: nextStatus };
        }
        return r;
      });
      try {
        localStorage.setItem('mybank_region_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('regionMasters', { list: updated });
      return updated;
    });
    showToast(`Region status updated.`);
  };

  const handleAddCity = (newCity: CityMaster) => {
    setCities((prev) => {
      const updated = [newCity, ...prev];
      try {
        localStorage.setItem('mybank_city_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('cityMasters', { list: updated });
      return updated;
    });
    showToast(`City ${newCity.cityName} (${newCity.cityCode}) registered.`);
  };

  const handleUpdateCity = (updatedCity: CityMaster) => {
    setCities((prev) => {
      const updated = prev.map((c) => (c.cityCode === updatedCity.cityCode ? updatedCity : c));
      try {
        localStorage.setItem('mybank_city_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('cityMasters', { list: updated });
      return updated;
    });
    showToast(`City ${updatedCity.cityName} updated.`);
  };

  const handleToggleCityStatus = (cityCode: string) => {
    setCities((prev) => {
      const updated = prev.map((c) => {
        if (c.cityCode === cityCode) {
          const nextStatus = c.status === 'ACTIVE' ? ('INACTIVE' as const) : ('ACTIVE' as const);
          return { ...c, status: nextStatus };
        }
        return c;
      });
      try {
        localStorage.setItem('mybank_city_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('cityMasters', { list: updated });
      return updated;
    });
    showToast(`City status updated.`);
  };

  const handleDeleteState = (stateCode: string) => {
    const stateToDelete = states.find((s) => s.stateCode === stateCode);
    setStates((prev) => {
      const updated = prev.filter((s) => s.stateCode !== stateCode);
      try {
        localStorage.setItem('mybank_state_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('stateMasters', { list: updated });
      return updated;
    });
    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: stateToDelete?.stateName || stateCode,
      targetType: 'SYSTEM_CONFIG',
      action: 'STATE_DELETED' as any,
      details: `Deleted State Master: ${stateToDelete?.stateName || stateCode} (${stateCode})`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`State ${stateToDelete?.stateName || stateCode} removed from master.`);
  };

  const handleDeleteCity = (cityCode: string) => {
    const cityToDelete = cities.find((c) => c.cityCode === cityCode);
    setCities((prev) => {
      const updated = prev.filter((c) => c.cityCode !== cityCode);
      try {
        localStorage.setItem('mybank_city_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('cityMasters', { list: updated });
      return updated;
    });
    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: cityToDelete?.cityName || cityCode,
      targetType: 'SYSTEM_CONFIG',
      action: 'CITY_DELETED' as any,
      details: `Deleted City Master: ${cityToDelete?.cityName || cityCode} (${cityCode})`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`City ${cityToDelete?.cityName || cityCode} removed from master.`);
  };

  const handleDeleteRegion = (regionCode: string) => {
    const regionToDelete = regions.find((r) => r.regionCode === regionCode);
    setRegions((prev) => {
      const updated = prev.filter((r) => r.regionCode !== regionCode);
      try {
        localStorage.setItem('mybank_region_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('regionMasters', { list: updated });
      return updated;
    });
    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: regionToDelete?.regionName || regionCode,
      targetType: 'SYSTEM_CONFIG',
      action: 'REGION_DELETED' as any,
      details: `Deleted Region Master: ${regionToDelete?.regionName || regionCode} (${regionCode})`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`Region ${regionToDelete?.regionName || regionCode} removed from master.`);
  };

  // Service Tier Category Master Handlers
  const handleAddServiceTier = (newTier: ServiceTierMaster) => {
    setServiceTiers((prev) => {
      const updated = [newTier, ...prev];
      try {
        localStorage.setItem('mybank_service_tier_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('serviceTierMasters', { list: updated });
      return updated;
    });
    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: newTier.tierName,
      targetType: 'SYSTEM_CONFIG',
      action: 'SERVICE_TIER_CREATED' as any,
      details: `Created new Service Tier Master: ${newTier.tierName} (${newTier.tierCode}) with base fee ₹${newTier.standardBaseFee.toLocaleString('en-IN')}`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`Service Tier '${newTier.tierName}' registered in Master.`);
  };

  const handleUpdateServiceTier = (updatedTier: ServiceTierMaster) => {
    setServiceTiers((prev) => {
      const updated = prev.map((t) => (t.id === updatedTier.id || t.tierCode === updatedTier.tierCode ? updatedTier : t));
      try {
        localStorage.setItem('mybank_service_tier_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('serviceTierMasters', { list: updated });
      return updated;
    });
    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: updatedTier.tierName,
      targetType: 'SYSTEM_CONFIG',
      action: 'SERVICE_TIER_UPDATED' as any,
      details: `Updated Service Tier Master: ${updatedTier.tierName} (${updatedTier.tierCode})`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`Service Tier '${updatedTier.tierName}' updated.`);
  };

  const handleToggleServiceTierStatus = (tierCodeOrId: string) => {
    setServiceTiers((prev) => {
      const updated = prev.map((t) => {
        if (t.id === tierCodeOrId || t.tierCode === tierCodeOrId) {
          const nextStatus = !t.isActive;
          showToast(`Service Tier '${t.tierName}' ${nextStatus ? 'Activated' : 'Deactivated'}.`);
          return { ...t, isActive: nextStatus, updatedAt: new Date().toISOString().split('T')[0] };
        }
        return t;
      });
      try {
        localStorage.setItem('mybank_service_tier_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('serviceTierMasters', { list: updated });
      return updated;
    });
  };

  const handleDeleteServiceTier = (tierCodeOrId: string) => {
    setServiceTiers((prev) => {
      const updated = prev.filter((t) => t.id !== tierCodeOrId && t.tierCode !== tierCodeOrId);
      try {
        localStorage.setItem('mybank_service_tier_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('serviceTierMasters', { list: updated });
      return updated;
    });
    showToast('Service Tier removed from master.');
  };

  // Agency Type Master Handlers
  const handleAddAgencyType = (newType: AgencyTypeMaster) => {
    setAgencyTypes((prev) => {
      const updated = [newType, ...prev];
      try {
        localStorage.setItem('mybank_agency_type_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('agencyTypeMasters', { list: updated });
      return updated;
    });
    showToast(`Agency Type '${newType.typeName}' (${newType.typeCode}) added.`);
  };

  const handleUpdateAgencyType = (updatedType: AgencyTypeMaster) => {
    setAgencyTypes((prev) => {
      const updated = prev.map((t) => (t.id === updatedType.id || t.typeCode === updatedType.typeCode ? updatedType : t));
      try {
        localStorage.setItem('mybank_agency_type_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('agencyTypeMasters', { list: updated });
      return updated;
    });
    showToast(`Agency Type '${updatedType.typeName}' updated.`);
  };

  const handleToggleAgencyTypeStatus = (typeCodeOrId: string) => {
    setAgencyTypes((prev) => {
      const updated = prev.map((t) => {
        if (t.id === typeCodeOrId || t.typeCode === typeCodeOrId) {
          const nextStatus = !t.isActive;
          showToast(`Agency Type '${t.typeName}' ${nextStatus ? 'Activated' : 'Deactivated'}.`);
          return { ...t, isActive: nextStatus, updatedAt: new Date().toISOString().split('T')[0] };
        }
        return t;
      });
      try {
        localStorage.setItem('mybank_agency_type_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('agencyTypeMasters', { list: updated });
      return updated;
    });
  };

  const handleDeleteAgencyType = (typeCodeOrId: string) => {
    setAgencyTypes((prev) => {
      const updated = prev.filter((t) => t.id !== typeCodeOrId && t.typeCode !== typeCodeOrId);
      try {
        localStorage.setItem('mybank_agency_type_masters', JSON.stringify(updated));
      } catch (e) {}
      syncMasterDoc('agencyTypeMasters', { list: updated });
      return updated;
    });
    showToast('Agency Type removed from master.');
  };

  const handleUpdateAgencyTypeMapping = (parentVendorId: string, agencyTypeCode: string) => {
    const matchedType = agencyTypes.find((at) => at.typeCode === agencyTypeCode);
    setParentVendors((prev) =>
      prev.map((pv) => {
        if (pv.parentVendorId === parentVendorId) {
          const updated: ParentVendor = {
            ...pv,
            agencyType: agencyTypeCode,
            agencyTypeName: matchedType?.typeName || agencyTypeCode,
          };
          syncVendorDoc(updated);
          return updated;
        }
        return pv;
      })
    );
    showToast(`Agency ${parentVendorId} mapped to Agency Type: ${matchedType?.typeName || agencyTypeCode}`);
  };

  const handleUpdateVendorServiceTiers = (
    parentVendorId: string,
    assignedTiers: string[],
    assignedServiceTierRates?: AgencyServiceTierRate[]
  ) => {
    setParentVendors((prev) =>
      prev.map((pv) => {
        if (pv.parentVendorId === parentVendorId) {
          const updatedPv: ParentVendor = {
            ...pv,
            assignedServiceTiers: assignedTiers,
            assignedServiceTierRates: assignedServiceTierRates !== undefined ? assignedServiceTierRates : pv.assignedServiceTierRates,
          };
          syncVendorDoc(updatedPv);
          return updatedPv;
        }
        return pv;
      })
    );
    const vendorObj = parentVendors.find((v) => v.parentVendorId === parentVendorId);
    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'System Admin',
      performedBy: currentUser?.name || 'System Admin',
      targetUser: vendorObj?.agencyName || parentVendorId,
      targetType: 'PARENT_VENDOR',
      action: 'SERVICE_TIERS_MODIFIED' as any,
      details: `Modified assigned service tiers and rate matrix for ${vendorObj?.agencyName || parentVendorId}: [${assignedTiers.join(', ')}]`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    showToast(`Service tiers & rate matrix updated for ${vendorObj?.agencyName || parentVendorId} (${assignedTiers.length} tier(s) authorized).`);
  };

  // Agency ID Record Purge & Deletion Handlers
  const handleDeleteApplicationRecord = (appId: string, reason: string, notes: string) => {
    setApplications((prev) => prev.filter((a) => a.id !== appId));
    deleteApplicationDoc(appId);

    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'Bank Admin',
      performedBy: currentUser?.name || 'Bank Admin',
      targetUser: appId,
      targetType: 'VALUATION_RECORD',
      action: 'RECORD_PURGED',
      details: `Valuation application record ${appId} permanently purged. Reason: ${reason}. Notes: ${notes}`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    syncMasterDoc('uamLogs', { list: [newLog, ...uamLogs] });
    showToast(`Valuation record ${appId} deleted successfully.`);
  };

  const handleRemoveAgencyAssignment = (
    appId: string,
    parentVendorId: string,
    reason: string,
    notes: string
  ) => {
    const actorName = currentUser?.name || 'Bank Admin';
    const actorRole = currentUser?.designation || 'Collateral Super Admin';

    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === appId) {
          const updatedVendors = (app.assignedVendors || []).filter(
            (v) => v.parentVendorId !== parentVendorId
          );
          const wasDirectVendor = app.vendorId === parentVendorId;

          const updatedApp: ValuationApplication = {
            ...app,
            assignedVendors: updatedVendors,
            vendorId: wasDirectVendor ? (updatedVendors[0]?.parentVendorId || undefined) : app.vendorId,
            vendorName: wasDirectVendor ? (updatedVendors[0]?.agencyName || undefined) : app.vendorName,
            auditLogs: [
              {
                id: `LOG-${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: actorRole,
                action: 'Agency Allocation De-allocated',
                details: `Agency ID ${parentVendorId} removed from valuation application. Reason: ${reason}. Notes: ${notes}`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: actorName,
      performedBy: actorName,
      targetUser: parentVendorId,
      targetType: 'VENDOR_ASSIGNMENT',
      action: 'AGENCY_DEALLOCATED',
      details: `De-allocated agency ${parentVendorId} from case ${appId}. Reason: ${reason}. Notes: ${notes}`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    syncMasterDoc('uamLogs', { list: [newLog, ...uamLogs] });
    showToast(`Agency ${parentVendorId} de-allocated from application ${appId}.`);
  };

  const handleDeleteChildAccount = (
    parentVendorId: string,
    childId: string,
    reason: string,
    notes: string
  ) => {
    const actorName = currentUser?.name || 'Bank Admin';

    setParentVendors((prev) =>
      prev.map((pv) => {
        if (pv.parentVendorId === parentVendorId) {
          const updatedChildren = (pv.childAccounts || []).filter((c) => c.childId !== childId);
          const updatedPv: ParentVendor = {
            ...pv,
            childAccounts: updatedChildren,
          };
          syncVendorDoc(updatedPv);
          return updatedPv;
        }
        return pv;
      })
    );

    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: actorName,
      performedBy: actorName,
      targetUser: childId,
      targetType: 'VENDOR_CHILD',
      action: 'USER_DELETED',
      details: `Field valuer child ID ${childId} deleted from agency ${parentVendorId}. Reason: ${reason}. Notes: ${notes}`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    syncMasterDoc('uamLogs', { list: [newLog, ...uamLogs] });
    showToast(`Field valuer child ID ${childId} deleted.`);
  };

  const handleDeleteAgency = (
    parentVendorId: string,
    reason: string,
    notes: string,
    cascade: boolean
  ) => {
    const actorName = currentUser?.name || 'Bank Admin';

    // Always de-allocate deleted agency from all valuation application cases
    setApplications((prev) =>
      prev.map((app) => {
        const hasVendor =
          app.vendorId === parentVendorId ||
          (app.assignedVendors || []).some((v) => v.parentVendorId === parentVendorId);
        if (hasVendor) {
          const updatedVendors = (app.assignedVendors || []).filter(
            (v) => v.parentVendorId !== parentVendorId
          );
          const wasDirectVendor = app.vendorId === parentVendorId;
          const updatedApp: ValuationApplication = {
            ...app,
            assignedVendors: updatedVendors,
            vendorId: wasDirectVendor ? (updatedVendors[0]?.parentVendorId || undefined) : app.vendorId,
            vendorName: wasDirectVendor ? (updatedVendors[0]?.agencyName || undefined) : app.vendorName,
            currentStage:
              updatedVendors.length === 0 && app.currentStage === 'ASSIGNED_TO_VENDOR'
                ? 'VENDOR_ASSIGNMENT_PENDING'
                : app.currentStage,
            auditLogs: [
              {
                id: `LOG-${Date.now()}-PURGE`,
                timestamp: new Date().toLocaleString(),
                actor: actorName,
                actorRole: 'Bank Admin',
                action: 'Agency Purged / De-allocated',
                details: `Agency ID ${parentVendorId} permanently purged. De-allocated from application. Reason: ${reason}. Notes: ${notes}`,
              },
              ...(app.auditLogs || []),
            ],
          };
          syncApplicationDoc(updatedApp);
          return updatedApp;
        }
        return app;
      })
    );

    setParentVendors((prev) => {
      const updated = prev.filter((pv) => pv.parentVendorId !== parentVendorId);
      try {
        localStorage.setItem('mybank_vendors', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    deleteVendorDoc(parentVendorId);

    // If active session belongs to this deleted agency, terminate session immediately
    if (currentUser?.parentVendorId === parentVendorId) {
      const fallbackAdmin = bankEmployees.find((e) => e.role === 'BANK_ADMIN');
      if (fallbackAdmin) {
        setCurrentUser({
          id: `USR-${fallbackAdmin.employeeId}`,
          employeeId: fallbackAdmin.employeeId,
          name: fallbackAdmin.name,
          email: fallbackAdmin.email,
          role: fallbackAdmin.role,
          userType: 'BANK_USER',
          designation: fallbackAdmin.designation,
          department: fallbackAdmin.department,
          avatarInitials: 'BA',
          mfaVerified: true,
        });
      } else {
        setCurrentUser(DEMO_USERS[0]);
      }
      showToast(`Active session revoked: Agency ${parentVendorId} has been purged.`);
    }

    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: actorName,
      performedBy: actorName,
      targetUser: parentVendorId,
      targetType: 'PARENT_VENDOR',
      action: 'AGENCY_PURGED',
      details: `Agency ID ${parentVendorId} permanently purged from empanelment. Reason: ${reason}. Notes: ${notes}`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    syncMasterDoc('uamLogs', { list: [newLog, ...uamLogs] });
    showToast(`Agency ID ${parentVendorId} permanently purged.`);
  };

  const handleDeleteInvoiceRecord = (invoiceId: string, reason: string, notes: string) => {
    setInvoices((prev) => prev.filter((inv) => inv.invoiceId !== invoiceId));
    deleteInvoiceDoc(invoiceId);

    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'Bank Admin',
      performedBy: currentUser?.name || 'Bank Admin',
      targetUser: invoiceId,
      targetType: 'BILLING_INVOICE',
      action: 'INVOICE_DELETED',
      details: `Invoice record ${invoiceId} deleted. Reason: ${reason}. Notes: ${notes}`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    syncMasterDoc('uamLogs', { list: [newLog, ...uamLogs] });
    showToast(`Invoice ${invoiceId} deleted.`);
  };

  const handleDeleteEmployee = (employeeId: string, reason: string, notes: string) => {
    const isAdmin =
      currentUser?.role === 'BANK_ADMIN' ||
      Boolean(currentUser?.designation?.toLowerCase().includes('admin'));

    if (!isAdmin) {
      showToast('Permission Denied: Only Bank Administrators can delete employee UAM records.');
      return;
    }

    const targetEmp = bankEmployees.find((e) => e.employeeId === employeeId);
    if (
      (currentUser?.employeeId && employeeId === currentUser.employeeId) ||
      (currentUser?.email && targetEmp?.email?.toLowerCase() === currentUser.email.toLowerCase())
    ) {
      showToast('Action Blocked: Cannot delete the currently logged-in administrator account.');
      return;
    }

    setBankEmployees((prev) => {
      const updated = prev.filter((e) => e.employeeId !== employeeId);
      try {
        localStorage.setItem('mybank_employees', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    deleteEmployeeDoc(employeeId);

    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'Bank Admin',
      performedBy: currentUser?.name || 'Bank Admin',
      targetUser: employeeId,
      targetType: 'BANK_EMPLOYEE',
      action: 'EMPLOYEE_DELETED',
      details: `Bank employee UAM record ${employeeId} (${targetEmp?.name || 'Staff'}) deleted. Reason: ${reason}. Notes: ${notes}`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    syncMasterDoc('uamLogs', { list: [newLog, ...uamLogs] });
    showToast(`Bank employee ${employeeId} deleted successfully.`);
  };

  const handleResetDatabaseData = async () => {
    try {
      setIsSyncing(true);
      await resetDatabase({
        applications: INITIAL_APPLICATIONS,
        vendors: INITIAL_EMPANELLED_VENDORS,
        employees: INITIAL_BANK_EMPLOYEES,
        branches: BANK_BRANCHES,
        invoices: INITIAL_BILLING_INVOICES,
        slaRules: INITIAL_SLA_MASTER_RULES,
        reasonCodes: INITIAL_REASON_CODES,
        losSystems: SOURCE_LOS_SYSTEMS,
        uamLogs: INITIAL_UAM_AUDIT_LOGS,
      });
      setIsSyncing(false);
      showToast('Live database reset and refreshed with fresh canonical data.');
    } catch (err) {
      console.error(err);
      setIsSyncing(false);
      showToast('Failed to reset database.');
    }
  };

  // Agency Agreement Handlers (Div 1 - Div 6 Architecture)
  const handleSaveAgencyAgreement = (agreement: AgencyAgreement) => {
    let updatedList: AgencyAgreement[] = [];
    setAgencyAgreements((prev) => {
      const exists = prev.some((a) => a.agreementId === agreement.agreementId);
      const updated = exists
        ? prev.map((a) => (a.agreementId === agreement.agreementId ? agreement : a))
        : [agreement, ...prev];
      updatedList = updated;
      try {
        localStorage.setItem('mybank_agency_agreements', JSON.stringify(updated));
      } catch (e) {
        console.warn('Storage sync failed:', e);
      }
      return updated;
    });

    // 1. Persist directly to canonical /agreements/{agreementId} document
    syncAgreementDoc(agreement).catch((err) => {
      console.warn('Agreement doc sync failed:', err);
    });

    // 2. Also keep master doc updated with complete list
    syncMasterDoc('agencyAgreements', { list: updatedList.length > 0 ? updatedList : [agreement] }).catch(() => {});

    // 3. Sync agreement's Service Branch codes back to linked ParentVendor records
    if (Array.isArray(agreement.serviceBranchCodes)) {
      const normalizedAgrName = (agreement.agencyName || '').trim().toLowerCase();
      setParentVendors((prev) =>
        prev.map((pv) => {
          const isLinked =
            (pv.agreementId && pv.agreementId === agreement.agreementId) ||
            (agreement.parentVendorId && pv.parentVendorId === agreement.parentVendorId) ||
            ((agreement as any).linkedVendorId && pv.parentVendorId === (agreement as any).linkedVendorId) ||
            (normalizedAgrName && (pv.agencyName || '').trim().toLowerCase() === normalizedAgrName);
          if (!isLinked) return pv;
          const syncedPv: ParentVendor = {
            ...pv,
            mappedBranchCodes: [...agreement.serviceBranchCodes],
            agreementId: pv.agreementId || agreement.agreementId,
            agreementStatus: agreement.status || pv.agreementStatus,
          };
          syncVendorDoc(syncedPv);
          return syncedPv;
        })
      );
    }

    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'Bank Admin',
      performedBy: currentUser?.name || 'Bank Admin',
      targetUser: `${agreement.agencyName} (${agreement.agreementId})`,
      targetType: 'AGENCY_AGREEMENT' as any,
      action: 'AGREEMENT_MODIFIED' as any,
      details: `Agency Agreement ${agreement.agreementId} updated: Status=${agreement.status}, Mapped Branches=${agreement.serviceBranchCodes.join(', ')}, Tariffs=${agreement.tariffs.length} defined, Geo Limit=${agreement.serviceGeoLimit}`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    syncMasterDoc('uamLogs', { list: [newLog, ...uamLogs] });

    showToast(`Agency Agreement ${agreement.agreementId} (${agreement.agencyName}) saved successfully.`);
  };

  const handleDeleteAgencyAgreement = (agreementId: string) => {
    let updatedList: AgencyAgreement[] = [];
    setAgencyAgreements((prev) => {
      const updated = prev.filter((a) => a.agreementId !== agreementId);
      updatedList = updated;
      try {
        localStorage.setItem('mybank_agency_agreements', JSON.stringify(updated));
      } catch (e) {
        console.warn('Storage sync failed:', e);
      }
      return updated;
    });

    // 1. Delete from canonical /agreements/{agreementId}
    deleteAgreementDoc(agreementId).catch((err) => {
      console.warn('Agreement doc delete failed:', err);
    });

    // 2. Also keep master doc updated
    syncMasterDoc('agencyAgreements', { list: updatedList }).catch(() => {});

    const newLog: UamAuditLog = {
      id: `UAM-${Date.now()}`,
      logId: `UAM-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      adminActor: currentUser?.name || 'Bank Admin',
      performedBy: currentUser?.name || 'Bank Admin',
      targetUser: agreementId,
      targetType: 'AGENCY_AGREEMENT' as any,
      action: 'AGREEMENT_DELETED' as any,
      details: `Agency Agreement ${agreementId} permanently removed.`,
      ipAddress: '10.24.110.12',
    };
    setUamLogs((prev) => [newLog, ...prev]);
    syncMasterDoc('uamLogs', { list: [newLog, ...uamLogs] });

    showToast(`Agency Agreement ${agreementId} deleted.`);
  };

  // Agency Agreement Execution Workflow Handlers (8-Stage Pipeline)
  const handleSaveAgreementWorkflow = (
    request: AgencyAgreementWorkflowRequest,
    customToast?: string
  ) => {
    setAgreementWorkflows((prev) => {
      const exists = prev.some((r) => r.requestId === request.requestId);
      const updated = exists
        ? prev.map((r) => (r.requestId === request.requestId ? request : r))
        : [request, ...prev];
      try {
        localStorage.setItem('mybank_agreement_workflows', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    syncAgreementWorkflowDoc(request).catch((err) => {
      console.warn('Agreement workflow doc sync failed:', err);
    });
    if (customToast) {
      showToast(customToast);
    }
  };

  const handleDeleteAgreementWorkflow = (requestId: string) => {
    setAgreementWorkflows((prev) => {
      const updated = prev.filter((r) => r.requestId !== requestId);
      try {
        localStorage.setItem('mybank_agreement_workflows', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    deleteAgreementWorkflowDoc(requestId).catch((err) => {
      console.warn('Agreement workflow doc delete failed:', err);
    });
    showToast(`Agreement workflow request ${requestId} removed.`);
  };

  const handleSaveDraftDocChecklistMaster = (items: AgreementDraftChecklistMasterItem[]) => {
    setDraftDocChecklistMaster(items);
    try {
      localStorage.setItem('mybank_agreement_draft_doc_checklist', JSON.stringify(items));
    } catch (e) {}
    syncMasterDoc('agreementDraftDocChecklist', items).catch((err) => {
      console.warn('Draft checklist master sync failed:', err);
    });
    showToast(`Draft Stage Document Checklist saved (${items.filter((i) => i.isActive).length} active items).`);
  };

  const handleSaveVerificationCheckConfigs = (configs: AgreementVerificationCheckConfig[]) => {
    setVerificationCheckConfigs(configs);
    try {
      localStorage.setItem('mybank_agreement_verification_config', JSON.stringify(configs));
    } catch (e) {}
    syncMasterDoc('agreementVerificationConfig', configs).catch((err) => {
      console.warn('Verification API config sync failed:', err);
    });
    showToast(
      `Verification checks & API endpoints saved (${configs.filter((c) => c.isActive).length} active check${
        configs.filter((c) => c.isActive).length === 1 ? '' : 's'
      }).`
    );
  };

  const handleSaveAgreementTemplates = (templates: AgreementTemplateMaster[]) => {
    setAgreementTemplates(templates);
    try {
      localStorage.setItem('mybank_agreement_templates_master', JSON.stringify(templates));
    } catch (e) {}
    syncMasterDoc('agreementTemplates', templates).catch((err) => {
      console.warn('Agreement templates master sync failed:', err);
    });
    showToast(
      `Agreement Templates saved (${templates.filter((t) => t.isActive !== false).length} active template${
        templates.filter((t) => t.isActive !== false).length === 1 ? '' : 's'
      }).`
    );
  };

  const handleCompleteExecutionAndCreateAgreement = (
    request: AgencyAgreementWorkflowRequest
  ): string => {
    const todayIso = new Date().toISOString().split('T')[0];
    const startDate = request.draftFinal.contractStartDate || request.proposedStartDate || todayIso;
    const expiryDate = request.draftFinal.contractExpiryDate || request.proposedExpiryDate || todayIso;
    const liveStatus = deriveAgreementStatus(startDate, expiryDate);
    const requestType = request.requestType || 'NEW';
    const actorName = currentUser?.name || 'System Registry';

    const existingParent =
      requestType !== 'NEW' && request.parentAgreementId
        ? agencyAgreements.find((a) => a.agreementId === request.parentAgreementId)
        : undefined;

    if (existingParent) {
      const changeLabel = requestType === 'RENEWAL' ? 'Renewal' : 'Amendment';
      const versioned = buildNextChargeMatrixVersion({
        existingAgreement: existingParent,
        changeType: requestType,
        contractStartDate: startDate,
        contractExpiryDate: expiryDate,
        effectiveFrom: startDate,
        serviceGeoLimit:
          request.draftFinal.finalServiceGeoLimit ||
          request.serviceGeoLimit ||
          existingParent.serviceGeoLimit,
        serviceBranchCodes:
          request.serviceBranchCodes && request.serviceBranchCodes.length > 0
            ? [...request.serviceBranchCodes]
            : [...(existingParent.serviceBranchCodes || [])],
        serviceBranchNames:
          request.serviceBranchNames && request.serviceBranchNames.length > 0
            ? [...request.serviceBranchNames]
            : [...(existingParent.serviceBranchNames || [])],
        tariffs: [...(request.draftFinal.tariffs || [])],
        extraCharges: [...(request.draftFinal.extraCharges || [])],
        workflowRequestId: request.requestId,
        approvedBy: request.legalReview?.reviewerName || actorName,
        remarks:
          request.amendmentReason ||
          `${changeLabel} activated via Workflow ${request.requestId} (Legal Review: ${
            request.legalReview?.legalReviewRefNo || 'Cleared'
          })`,
      });

      const updatedAgreement: AgencyAgreement = {
        ...existingParent,
        agencyName: request.agencyName || existingParent.agencyName,
        agencyPrincipalName: request.agencyPrincipalName || existingParent.agencyPrincipalName,
        mobileNo: request.mobileNo || existingParent.mobileNo,
        emailId: request.emailId || existingParent.emailId,
        registrationNo:
          request.registrationNo ||
          request.kycDetails?.cinOrFirmRegNo ||
          existingParent.registrationNo,
        corporateCin: request.kycDetails?.cinOrFirmRegNo || existingParent.corporateCin,
        ibbiFirmRegistration: request.registrationNo || existingParent.ibbiFirmRegistration,
        contractStartDate: startDate,
        contractExpiryDate: expiryDate,
        status: liveStatus,
        isActive: liveStatus === 'Active' || liveStatus === 'Expiring Soon',
        serviceBranchCodes:
          request.serviceBranchCodes && request.serviceBranchCodes.length > 0
            ? [...request.serviceBranchCodes]
            : [...(existingParent.serviceBranchCodes || [])],
        serviceBranchNames:
          request.serviceBranchNames && request.serviceBranchNames.length > 0
            ? [...request.serviceBranchNames]
            : [...(existingParent.serviceBranchNames || [])],
        serviceGeoLimit:
          request.draftFinal.finalServiceGeoLimit ||
          request.serviceGeoLimit ||
          existingParent.serviceGeoLimit,
        tariffs: versioned.stampedTariffs,
        extraCharges: versioned.stampedExtraCharges,
        currentVersion: versioned.versionNumber,
        currentVersionLabel: versioned.versionLabel,
        lastChangeType: requestType,
        chargeMatrixVersions: versioned.chargeMatrixVersions,
        updatedAt: todayIso,
        updatedBy: actorName,
        remarks: `${changeLabel} ${versioned.versionLabel} activated via Workflow ${request.requestId} | Committee Ref: ${
          request.committeeApproval?.committeeRefNo || request.ncmApproval.approvalRefNo || 'N/A'
        } | Legal Concurrence: ${request.legalConcurrence.legalRefNo || 'N/A'} | Legal Sign-Off: ${
          request.legalReview?.legalReviewRefNo || 'N/A'
        } | Stamp Cert: ${request.executionDetails.stampPaperNumber || 'N/A'}`,
        workflowRequestId: request.requestId,
        ncmApprovalRefNo:
          request.committeeApproval?.committeeRefNo ||
          request.ncmApproval.approvalRefNo ||
          existingParent.ncmApprovalRefNo,
        legalConcurrenceRefNo:
          request.legalConcurrence.legalRefNo || existingParent.legalConcurrenceRefNo,
        stampPaperNumber:
          request.executionDetails.stampPaperNumber || existingParent.stampPaperNumber,
        executionDate: request.executionDetails.executionDate || existingParent.executionDate,
        executedDocumentName:
          request.executionDetails.executedDocumentName || existingParent.executedDocumentName,
      };

      handleSaveAgencyAgreement(updatedAgreement);
      return existingParent.agreementId;
    }

    const year = new Date().getFullYear();
    const existingNums = agencyAgreements
      .map((a) => {
        const match = (a.agreementId || '').match(/AGR-\d+-(\d+)/);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter((n) => !isNaN(n));
    const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 0;
    const generatedAgreementId = `AGR-${year}-${String(maxNum + 1).padStart(3, '0')}`;

    const versioned = buildNextChargeMatrixVersion({
      changeType: 'NEW',
      contractStartDate: startDate,
      contractExpiryDate: expiryDate,
      effectiveFrom: startDate,
      serviceGeoLimit: request.draftFinal.finalServiceGeoLimit || request.serviceGeoLimit,
      serviceBranchCodes: [...(request.serviceBranchCodes || [])],
      serviceBranchNames: [...(request.serviceBranchNames || [])],
      tariffs: [...(request.draftFinal.tariffs || [])],
      extraCharges: [...(request.draftFinal.extraCharges || [])],
      workflowRequestId: request.requestId,
      approvedBy: request.legalReview?.reviewerName || actorName,
      remarks: `Initial executed agreement via Workflow ${request.requestId}`,
    });

    const newAgreement: AgencyAgreement = {
      agreementId: generatedAgreementId,
      agreementTitle: `${request.agencyName} Master Empanelment Agreement`,
      agencyType: request.agencyType,
      agencyTypeName: request.agencyTypeName,
      registrationNo: request.registrationNo || request.kycDetails.cinOrFirmRegNo,
      agencyName: request.agencyName,
      agencyPrincipalName: request.agencyPrincipalName,
      mobileNo: request.mobileNo,
      emailId: request.emailId,
      corporateCin: request.kycDetails.cinOrFirmRegNo,
      ibbiFirmRegistration: request.registrationNo,
      contractStartDate: startDate,
      contractExpiryDate: expiryDate,
      status: liveStatus,
      isActive: liveStatus === 'Active' || liveStatus === 'Expiring Soon',
      serviceBranchCodes: [...(request.serviceBranchCodes || [])],
      serviceBranchNames: [...(request.serviceBranchNames || [])],
      serviceGeoLimit: request.draftFinal.finalServiceGeoLimit || request.serviceGeoLimit,
      tariffs: versioned.stampedTariffs,
      extraCharges: versioned.stampedExtraCharges,
      currentVersion: versioned.versionNumber,
      currentVersionLabel: versioned.versionLabel,
      lastChangeType: 'NEW',
      chargeMatrixVersions: versioned.chargeMatrixVersions,
      createdAt: todayIso,
      createdBy: actorName,
      updatedAt: todayIso,
      updatedBy: actorName,
      remarks: `Created via Agreement Execution Workflow ${request.requestId} | Committee Ref: ${
        request.committeeApproval?.committeeRefNo || request.ncmApproval.approvalRefNo || 'N/A'
      } | Legal Concurrence: ${request.legalConcurrence.legalRefNo || 'N/A'} | Legal Sign-Off: ${
        request.legalReview?.legalReviewRefNo || 'N/A'
      } | Stamp Cert: ${request.executionDetails.stampPaperNumber || 'N/A'}`,
      workflowRequestId: request.requestId,
      ncmApprovalRefNo:
        request.committeeApproval?.committeeRefNo || request.ncmApproval.approvalRefNo,
      legalConcurrenceRefNo: request.legalConcurrence.legalRefNo,
      stampPaperNumber: request.executionDetails.stampPaperNumber,
      executionDate: request.executionDetails.executionDate,
      executedDocumentName: request.executionDetails.executedDocumentName,
    };

    handleSaveAgencyAgreement(newAgreement);
    return generatedAgreementId;
  };

  const handleInitiateAgreementLifecycleWorkflow = (
    agreement: AgencyAgreement,
    requestType: 'RENEWAL' | 'AMENDMENT',
    reason?: string
  ) => {
    const existingOpen = agreementWorkflows.find(
      (r) =>
        r.workflowStatus === 'IN_PROGRESS' &&
        (r.requestType === 'RENEWAL' || r.requestType === 'AMENDMENT') &&
        (r.parentAgreementId === agreement.agreementId ||
          r.generatedAgreementId === agreement.agreementId)
    );
    if (existingOpen) {
      setActiveWorkflowRequestIdToOpen(existingOpen.requestId);
      setCurrentMenu('agency_agreements');
      setCurrentAgreementSubmenu('EXECUTION_WORKFLOW');
      return;
    }
    const newWorkflowReq = createLifecycleWorkflowRequestFromAgreement({
      agreement,
      requestType,
      existingWorkflows: agreementWorkflows,
      draftChecklistMaster: draftDocChecklistMaster,
      verificationConfigs: verificationCheckConfigs,
      requestedBy: currentUser?.name || 'Bank Officer',
      requestedByRole: currentUser?.role || 'BANK_ADMIN',
      reason,
    });
    const label = requestType === 'RENEWAL' ? 'Renewal' : 'Amendment';
    handleSaveAgreementWorkflow(
      newWorkflowReq,
      `${label} request ${newWorkflowReq.requestId} initiated for ${agreement.agreementId} (v${newWorkflowReq.baseVersionNumber}.0 → v${newWorkflowReq.targetVersionNumber}.0).`
    );
    setActiveWorkflowRequestIdToOpen(newWorkflowReq.requestId);
    setCurrentMenu('agency_agreements');
    setCurrentAgreementSubmenu('EXECUTION_WORKFLOW');
  };

  // Extra Charges & Surcharges Master Handlers
  const handleAddExtraChargeMaster = (newCharge: ExtraChargeMaster) => {
    setExtraChargeMasters((prev) => {
      const updated = [newCharge, ...prev];
      try {
        localStorage.setItem('mybank_extra_charge_masters', JSON.stringify(updated));
        syncMasterDoc('extraChargeMasters', { list: updated });
      } catch (e) {
        console.warn('Storage sync failed:', e);
      }
      return updated;
    });
    showToast(`Extra Charge [${newCharge.chargeCode}] registered in Master.`);
  };

  const handleUpdateExtraChargeMaster = (updatedCharge: ExtraChargeMaster) => {
    setExtraChargeMasters((prev) => {
      const updated = prev.map((c) => (c.id === updatedCharge.id ? updatedCharge : c));
      try {
        localStorage.setItem('mybank_extra_charge_masters', JSON.stringify(updated));
        syncMasterDoc('extraChargeMasters', { list: updated });
      } catch (e) {
        console.warn('Storage sync failed:', e);
      }
      return updated;
    });
    showToast(`Extra Charge [${updatedCharge.chargeCode}] updated.`);
  };

  const handleToggleExtraChargeMasterStatus = (chargeId: string) => {
    setExtraChargeMasters((prev) => {
      const updated = prev.map((c) => {
        if (c.id === chargeId) {
          const nextStatus = !c.isActive;
          showToast(`Extra Charge '${c.chargeCode}' ${nextStatus ? 'Activated' : 'Deactivated'}.`);
          return { ...c, isActive: nextStatus, updatedAt: new Date().toISOString().split('T')[0] };
        }
        return c;
      });
      try {
        localStorage.setItem('mybank_extra_charge_masters', JSON.stringify(updated));
        syncMasterDoc('extraChargeMasters', { list: updated });
      } catch (e) {
        console.warn('Storage sync failed:', e);
      }
      return updated;
    });
  };

  const handleDeleteExtraChargeMaster = (chargeId: string) => {
    setExtraChargeMasters((prev) => {
      const updated = prev.filter((c) => c.id !== chargeId);
      try {
        localStorage.setItem('mybank_extra_charge_masters', JSON.stringify(updated));
        syncMasterDoc('extraChargeMasters', { list: updated });
      } catch (e) {
        console.warn('Storage sync failed:', e);
      }
      return updated;
    });
    showToast('Extra charge removed from master.');
  };

  const isVendorRole = isVendorProfile(currentUser);
  const isFiVendor = isFiVendorUser(currentUser, parentVendors);
  const canAccessDashboard = hasOperationalPermission(currentUser, 'dashboard', rbacMatrix);
  const canAccessValuationProcess = hasOperationalPermission(currentUser, 'valuationProcess', rbacMatrix);
  const canAccessFiProcess = hasOperationalPermission(currentUser, 'fiProcess', rbacMatrix);
  const canCreateFiRequest = hasOperationalPermission(currentUser, 'createFiRequest', rbacMatrix);
  const canAccessAgencyAgreements = hasOperationalPermission(currentUser, 'agencyAgreements', rbacMatrix);
  const canAccessEmployeeUam = !isVendorRole && hasOperationalPermission(currentUser, 'employeeUam', rbacMatrix);
  const canAccessVendorUam = !isVendorRole && hasOperationalPermission(currentUser, 'vendorUam', rbacMatrix);
  const canAccessMastersConfig = !isVendorRole && hasOperationalPermission(currentUser, 'mastersConfig', rbacMatrix);
  const canAccessAnyUam = canAccessEmployeeUam || canAccessVendorUam || canAccessMastersConfig;
  const canAccessBillingInvoices = isVendorRole
    ? hasBillingPermission(currentUser, 'viewInvoices', billingRbacMatrix)
    : currentUser?.role !== 'VIEW_ONLY';
  const canAccessBillingUnbilled = isVendorRole
    ? hasBillingPermission(currentUser, 'generateInvoice', billingRbacMatrix)
    : false;
  const canAccessBillingHub = canAccessBillingInvoices || canAccessBillingUnbilled;
  const canAckVendorTask = hasOperationalPermission(currentUser, 'ackTask', rbacMatrix);
  const canSubmitVendorValuation = hasOperationalPermission(currentUser, 'submitValuation', rbacMatrix);
  const canAccessQueryWorkspace = hasOperationalPermission(currentUser, 'queryWorkspace', rbacMatrix);
  const canAccessDocumentCentre = hasOperationalPermission(currentUser, 'documentCentre', rbacMatrix);
  const canApproveBankValuation = hasOperationalPermission(currentUser, 'approveValuation', rbacMatrix);

  const renderRbacRestrictedScreen = (moduleTitle: string, description: string) => (
    <div className="p-8 max-w-2xl mx-auto mt-10">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">{moduleTitle} — Access Restricted</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">{description}</p>
      </div>
    </div>
  );

  if (!isLoggedIn) {
    return (
      <LoginView
        onLogin={handleLogin}
        vendors={parentVendors}
        employees={bankEmployees}
        branches={branches}
      />
    );
  }

  return (
    <div className="flex h-screen bg-slate-100/70 font-sans text-slate-900 antialiased overflow-hidden">
      {/* 1. SIDEBAR NAVIGATION */}
      <Sidebar
        currentMenu={currentMenu}
        currentUamSubmenu={currentUamSubmenu}
        currentBillingSubmenu={currentBillingSubmenu}
        currentAgreementSubmenu={currentAgreementSubmenu}
        onSelectMenu={handleSelectMenu}
        currentUser={currentUser}
        isFiVendor={isFiVendor}
        rbacMatrix={rbacMatrix}
        billingRbacMatrix={billingRbacMatrix}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        onOpenWorkflowManual={() => setIsWorkflowManualOpen(true)}
      />

      {/* 2. MAIN APPLICATION CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <Header
          currentMenu={currentMenu}
          currentAgreementSubmenu={currentAgreementSubmenu}
          applicationId={selectedAppId || selectedFiAppId}
          onBackToList={() => {
            setSelectedAppId(null);
            setSelectedFiAppId(null);
          }}
          currentUser={currentUser}
          isFiVendor={isFiVendor}
          branches={branches}
          applications={applications}
          fiApplications={fiApplications}
          onSelectApplication={handleOpenApplication}
          onSelectFiApplication={(fiAppId) => {
            setSelectedFiAppId(fiAppId);
            setSelectedAppId(null);
            setCurrentMenu('fi_process');
          }}
          selectedBranch={selectedScope}
          selectedScope={selectedScope}
          isLiveDbConnected={isLiveDbConnected}
          isSyncing={isSyncing}
          onResetDatabase={handleResetDatabaseData}
          onOpenWorkflowManual={() => setIsWorkflowManualOpen(true)}
          onOpenJourneyTracker={() => setIsQuickTrackerOpen(true)}
          onBranchChange={(scope) => {
            setSelectedScope(scope);
            showToast(scope === 'ALL' ? 'Showing all branches' : `Operating branch set to ${scope}`);
          }}
          onScopeChange={(scope) => {
            setSelectedScope(scope);
            showToast(scope === 'ALL' ? 'Showing all branches' : `Operating branch set to ${scope}`);
          }}
          onChangeScope={(scope) => {
            setSelectedScope(scope);
            showToast(scope === 'ALL' ? 'Showing all branches' : `Operating branch set to ${scope}`);
          }}
          onSwitchUser={() => {
            // Build dynamic list of active personas including all live employees and vendors
            const livePersonas: UserProfile[] = [
              ...bankEmployees.map((emp) => {
                const primaryBranch = emp.assignedBranchCodes?.[0] || 'BLR-HSR';
                const branchObj = branches.find((b) => b.branchCode === primaryBranch);
                return {
                  id: `USR-${emp.employeeId}`,
                  employeeId: emp.employeeId,
                  name: emp.name,
                  email: emp.email,
                  role: emp.role,
                  userType: 'BANK_USER' as const,
                  designation: emp.designation,
                  department: emp.department,
                  branchCode: primaryBranch,
                  branchName: branchObj ? branchObj.branchName : 'Bengaluru - HSR Layout',
                  assignedBranchCodes: emp.assignedBranchCodes,
                  avatarInitials: emp.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase(),
                  phone: emp.mobile,
                  permissions: emp.permissions,
                  mfaVerified: true,
                };
              }),
              ...parentVendors.flatMap((pv) => [
                {
                  id: `USR-VEND-${pv.parentVendorId}`,
                  name: pv.contactPerson || pv.agencyName,
                  email: pv.primaryEmail,
                  role: 'VENDOR_PARENT_ADMIN' as const,
                  userType: 'VENDOR_USER' as const,
                  designation: 'Agency Principal',
                  parentVendorId: pv.parentVendorId,
                  agencyName: pv.agencyName,
                  avatarInitials: (pv.agencyName || 'AG').slice(0, 2).toUpperCase(),
                  phone: pv.primaryPhone,
                  mfaVerified: true,
                },
                ...(pv.childAccounts || []).map((ch) => ({
                  id: `USR-VEND-${ch.childId}`,
                  name: ch.valuerName,
                  email: ch.email,
                  role: 'VENDOR_FIELD_VALUER' as const,
                  userType: 'VENDOR_USER' as const,
                  designation: ch.designation || 'Registered Valuer',
                  parentVendorId: pv.parentVendorId,
                  vendorChildId: ch.childId,
                  agencyName: pv.agencyName,
                  branchCode: ch.mappedBranchCode,
                  branchName: ch.mappedBranchName,
                  avatarInitials: (ch.valuerName || 'VA')
                    .split(' ')
                    .filter(Boolean)
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase(),
                  phone: ch.phone,
                  mfaVerified: true,
                })),
              ]),
            ];

            const pool = livePersonas.length > 0 ? livePersonas : DEMO_USERS;
            const currentIndex = pool.findIndex(
              (u) => u.id === currentUser?.id || u.email === currentUser?.email
            );
            const nextIndex = (currentIndex + 1) % pool.length;
            const nextUser = pool[nextIndex] || pool[0];

            handleLogin(nextUser);
          }}
          onLogout={handleLogout}
        />

        <main className="flex-1 pb-12">
          {/* Dedicated Field Investigation (FI) Report Submission Full Page */}
          {isVendorRole && isFiVendor && fiReportTarget && canSubmitVendorValuation ? (
            <SubmitFiReportPage
              key={`${fiReportTarget.app.id}-${fiReportTarget.assignment.assignmentId}`}
              application={fiReportTarget.app}
              borrower={fiReportTarget.borrower}
              address={fiReportTarget.address}
              unit={fiReportTarget.unit}
              assignment={fiReportTarget.assignment}
              currentUser={currentUser}
              onBack={() => setFiReportTarget(null)}
              onSubmitReport={handleFiVendorSubmitReport}
            />
          ) : isVendorRole && vendorActionTarget?.actionType === 'SUBMIT_VALUATION' && canSubmitVendorValuation ? (
            <SubmitValuationPage
              key={`${vendorActionTarget.app.id}-${vendorActionTarget.assignmentId || ''}-${vendorActionTarget.collateralId || ''}`}
              application={vendorActionTarget.app}
              currentUser={currentUser}
              vendors={parentVendors}
              assignmentId={vendorActionTarget.assignmentId}
              collateralId={vendorActionTarget.collateralId}
              onBack={() => setVendorActionTarget(null)}
              onConfirmSubmitValuation={handleVendorSubmitValuation}
            />
          ) : currentMenu === 'fi_process' ? (
            !canAccessFiProcess ? (
              renderRbacRestrictedScreen(
                'Field Investigation (FI) Process',
                'Field Investigation access is currently restricted for your role in the RBAC Authorization Matrix.'
              )
            ) : isVendorRole ? (
              <FiAgencyPortalView
                mode="queue"
                fiApplications={fiApplications}
                invoices={invoices}
                currentUser={currentUser}
                selectedAppId={fiVendorSelectedAppId}
                onSelectAppId={setFiVendorSelectedAppId}
                onAcknowledgeMandate={handleFiVendorAcknowledge}
                onAcknowledgeApplication={handleFiVendorAcknowledgeApplication}
                onScheduleVisit={handleFiVendorScheduleVisit}
                onOpenSubmitReport={(app, borrower, address, assignment, unit) => {
                  if (!canSubmitVendorValuation) {
                    showToast('Access Restricted: Report submission is disabled for your role.');
                    return;
                  }
                  setFiReportTarget({ app, borrower, address, assignment, unit });
                }}
                onBatchSubmitReports={(appId, entries) => {
                  if (!canSubmitVendorValuation) {
                    showToast('Access Restricted: Report submission is disabled for your role.');
                    return;
                  }
                  handleFiVendorBatchSubmitReports(appId, entries);
                }}
                onReplyQuery={handleFiVendorReplyQuery}
                onNavigateToQueue={() => {
                  setFiVendorSelectedAppId(null);
                  handleSelectMenu('fi_process');
                }}
                onNavigateToBilling={(tab) => handleNavigateFromVendorBilling(tab, 'ALL')}
              />
            ) : selectedFiApplication ? (
              <FiApplicationDetailView
                application={selectedFiApplication}
                currentUser={currentUser}
                rbacMatrix={rbacMatrix}
                vendors={parentVendors}
                agreements={agencyAgreements}
                branches={branches}
                serviceTiers={serviceTiers}
                initiationCodes={initiationCodes}
                onBack={() => setSelectedFiAppId(null)}
                onOpenValuationCase={
                  applications.some((v) => v.id === selectedFiApplication.id)
                    ? (appId) => handleOpenApplication(appId, 'VALUATION')
                    : undefined
                }
                onUpdateApplication={(updated) => handleUpdateFiApplication(updated)}
                onUpdateServiceBranch={handleUpdateFiServiceBranch}
                onPreviewDocument={(doc) => setPreviewDoc(doc)}
              />
            ) : (
              <FiProcessListView
                fiApplications={fiApplications}
                branches={branches}
                currentUser={currentUser}
                rbacMatrix={rbacMatrix}
                onSelectApplication={(fiId) => setSelectedFiAppId(fiId)}
                onCreateNewRequest={() => handleOpenCreateFiModal()}
                onSimulateLosInbound={handleSimulateLosFiInbound}
                onDeleteApplication={handleDeleteFiApplication}
              />
            )
          ) : currentMenu === 'agency_agreements' ? (
            canAccessAgencyAgreements ? (
              <div className="p-6 max-w-7xl mx-auto">
                {currentAgreementSubmenu === 'EXECUTION_WORKFLOW' ? (
                  <AgencyAgreementWorkflowView
                    workflowRequests={agreementWorkflows}
                    agreements={agencyAgreements}
                    branches={branches}
                    agencyTypes={agencyTypes}
                    serviceTiers={serviceTiers}
                    extraChargeMasters={extraChargeMasters}
                    initiationCodes={initiationCodes}
                    currentUser={currentUser}
                    rbacMatrix={rbacMatrix}
                    draftDocChecklistMaster={draftDocChecklistMaster}
                    onSaveDraftDocChecklistMaster={handleSaveDraftDocChecklistMaster}
                    verificationCheckConfigs={verificationCheckConfigs}
                    onSaveVerificationCheckConfigs={handleSaveVerificationCheckConfigs}
                    agreementTemplates={agreementTemplates}
                    onSaveWorkflowRequest={handleSaveAgreementWorkflow}
                    onDeleteWorkflowRequest={handleDeleteAgreementWorkflow}
                    onCompleteExecutionAndCreateAgreement={handleCompleteExecutionAndCreateAgreement}
                    onNavigateToAgreementRegister={() => setCurrentAgreementSubmenu('AGREEMENTS_LIST')}
                    onSwitchUser={() => setIsLoggedIn(false)}
                    initialOpenRequestId={activeWorkflowRequestIdToOpen}
                    onConsumeInitialOpenRequestId={() => setActiveWorkflowRequestIdToOpen(null)}
                  />
                ) : (
                  <AgencyAgreementManagement
                    agreements={agencyAgreements}
                    workflowRequests={agreementWorkflows}
                    branches={branches}
                    agencyTypes={agencyTypes}
                    serviceTiers={serviceTiers}
                    extraChargeMasters={extraChargeMasters}
                    initiationCodes={initiationCodes}
                    vendors={parentVendors}
                    currentUser={currentUser}
                    onSaveAgreement={handleSaveAgencyAgreement}
                    onDeleteAgreement={handleDeleteAgencyAgreement}
                    onAddExtraChargeMaster={handleAddExtraChargeMaster}
                    onUpdateExtraChargeMaster={handleUpdateExtraChargeMaster}
                    onInitiateLifecycleWorkflow={handleInitiateAgreementLifecycleWorkflow}
                    onOpenWorkflowRequest={(requestId) => {
                      setActiveWorkflowRequestIdToOpen(requestId);
                      setCurrentMenu('agency_agreements');
                      setCurrentAgreementSubmenu('EXECUTION_WORKFLOW');
                    }}
                    onNavigateToAgreementRequests={() => {
                      setCurrentMenu('agency_agreements');
                      setCurrentAgreementSubmenu('EXECUTION_WORKFLOW');
                    }}
                  />
                )}
              </div>
            ) : (
              renderRbacRestrictedScreen(
                'Agency Agreements',
                'Your active role permissions in the RBAC Authorization Matrix do not permit viewing or managing empanelled agency agreements and tariff schedules.'
              )
            )
          ) : currentMenu === 'billing_hub' ? (
            canAccessBillingHub ? (
              <div className="p-6 max-w-7xl mx-auto">
                <BillingManagementHub
                  invoices={invoices}
                  applications={applications}
                  fiApplications={fiApplications}
                  vendors={parentVendors}
                  branches={branches}
                  serviceTiers={serviceTiers}
                  agencyAgreements={agencyAgreements}
                  extraChargeMasters={extraChargeMasters}
                  initiationCodes={initiationCodes}
                  currentUser={currentUser}
                  rbacMatrix={rbacMatrix}
                  billingRbacMatrix={billingRbacMatrix}
                  activeSubmenuTab={currentBillingSubmenu}
                  initialStatusFilter={billingInitialStatusFilter}
                  onSubmenuChange={(tab) => setCurrentBillingSubmenu(tab)}
                  onValidateInvoice={handleValidateInvoice}
                  onSubmitInvoice={handleSubmitInvoice}
                  onDeleteInvoice={handleDeleteInvoice}
                  onSaveUnbilledCharges={handleSaveUnbilledCharges}
                  onNavigateToApp={handleOpenApplicationInModal}
                />
              </div>
            ) : (
              renderRbacRestrictedScreen(
                'Billing & Invoices',
                'Your current role authorization does not permit access to Billing & Invoice workspaces.'
              )
            )
          ) : currentMenu === 'uam_management' ? (
            /* UAM View for Bank Admin & Authorized Roles */
            canAccessAnyUam ? (
              <div className="p-6 max-w-7xl mx-auto">
                <UserAccessManagementHub
                  initialTab={currentUamSubmenu}
                  currentUser={currentUser}
                  rbacMatrix={rbacMatrix}
                  onSavePermissions={(newMatrix) => setRbacMatrix(newMatrix)}
                  onSaveBillingPermissions={(newBillingMatrix) => setBillingRbacMatrix(newBillingMatrix)}
                  employees={bankEmployees}
                  vendors={parentVendors}
                  branches={branches}
                  applications={applications}
                  invoices={invoices}
                  states={states}
                  regions={regions}
                  cities={cities}
                  agencyTypes={agencyTypes}
                  serviceTiers={serviceTiers}
                  agreements={agencyAgreements}
                  extraChargeMasters={extraChargeMasters}
                  initiationCodes={initiationCodes}
                  onAddInitiationCode={handleAddInitiationCode}
                  onUpdateInitiationCode={handleUpdateInitiationCode}
                  onToggleInitiationCodeStatus={handleToggleInitiationCodeStatus}
                  onDeleteInitiationCode={handleDeleteInitiationCode}
                  onSaveAgreement={handleSaveAgencyAgreement}
                  onDeleteAgreement={handleDeleteAgencyAgreement}
                  onAddExtraChargeMaster={handleAddExtraChargeMaster}
                  onUpdateExtraChargeMaster={handleUpdateExtraChargeMaster}
                  onToggleExtraChargeMasterStatus={handleToggleExtraChargeMasterStatus}
                  onDeleteExtraChargeMaster={handleDeleteExtraChargeMaster}
                  slaRules={slaRules}
                  reasonCodes={reasonCodes}
                  losSystems={losSystems}
                  uamLogs={uamLogs}
                  onOpenOnboardEmployeeModal={() => setIsOnboardEmployeeModalOpen(true)}
                  onOpenOnboardVendorModal={() => setIsOnboardVendorModalOpen(true)}
                  onOpenAddChildModal={(parentVendorId) => setAddChildParentVendorId(parentVendorId)}
                  onToggleEmployeeStatus={handleToggleEmployeeStatus}
                  onResetMfa={handleResetEmployeeMfa}
                  onToggleVendorStatus={handleToggleVendorStatus}
                  onToggleChildStatus={handleToggleChildStatus}
                  onOpenEditBranchMapping={(parentVendor) => setEditBranchParentVendor(parentVendor)}
                  onAddBranch={handleAddBranch}
                  onUpdateBranch={handleUpdateBranch}
                  onToggleBranchStatus={handleToggleBranchStatus}
                  onDeleteBranch={handleDeleteBranch}
                  onAddState={handleAddState}
                  onUpdateState={handleUpdateState}
                  onToggleStateStatus={handleToggleStateStatus}
                  onDeleteState={handleDeleteState}
                  onAddRegion={handleAddRegion}
                  onUpdateRegion={handleUpdateRegion}
                  onToggleRegionStatus={handleToggleRegionStatus}
                  onDeleteRegion={handleDeleteRegion}
                  onAddCity={handleAddCity}
                  onUpdateCity={handleUpdateCity}
                  onToggleCityStatus={handleToggleCityStatus}
                  onDeleteCity={handleDeleteCity}
                  onAddAgencyType={handleAddAgencyType}
                  onUpdateAgencyType={handleUpdateAgencyType}
                  onToggleAgencyTypeStatus={handleToggleAgencyTypeStatus}
                  onDeleteAgencyType={handleDeleteAgencyType}
                  onUpdateAgencyTypeMapping={handleUpdateAgencyTypeMapping}
                  onAddServiceTier={handleAddServiceTier}
                  onUpdateServiceTier={handleUpdateServiceTier}
                  onToggleServiceTierStatus={handleToggleServiceTierStatus}
                  onDeleteServiceTier={handleDeleteServiceTier}
                  onUpdateVendorServiceTiers={handleUpdateVendorServiceTiers}
                  onUpdateChildBranches={handleUpdateChildValuerBranches}
                  onUpdateVendorEmail={handleUpdateVendorEmail}
                  onUpdateVendor={handleUpdateParentVendor}
                  onUpdateSlaRule={handleUpdateSlaRule}
                  onAddSlaRule={handleAddSlaRule}
                  onAddReasonCode={handleAddReasonCode}
                  onUpdateReasonCode={handleUpdateReasonCode}
                  onAddLosSystem={handleAddLosSystem}
                  onUpdateLosSystem={handleUpdateLosSystem}
                  onUpdateEmployee={handleUpdateEmployee}
                  onDeleteEmployee={handleDeleteEmployee}
                  onDeleteApplicationRecord={handleDeleteApplicationRecord}
                  onRemoveAgencyAssignment={handleRemoveAgencyAssignment}
                  onDeleteChildAccount={handleDeleteChildAccount}
                  onDeleteAgency={handleDeleteAgency}
                  onDeleteInvoiceRecord={handleDeleteInvoiceRecord}
                  draftDocChecklistMaster={draftDocChecklistMaster}
                  onSaveDraftDocChecklistMaster={handleSaveDraftDocChecklistMaster}
                  verificationCheckConfigs={verificationCheckConfigs}
                  onSaveVerificationCheckConfigs={handleSaveVerificationCheckConfigs}
                  agreementTemplates={agreementTemplates}
                  onSaveAgreementTemplates={handleSaveAgreementTemplates}
                  onNavigateToAgreementRequests={() => {
                    setCurrentMenu('agency_agreements');
                    setCurrentAgreementSubmenu('EXECUTION_WORKFLOW');
                  }}
                />
              </div>
            ) : (
              renderRbacRestrictedScreen(
                'User Access Management & Masters',
                'Your active role authorization does not allow accessing User Access Management or System Masters configuration.'
              )
            )
          ) : currentMenu === 'dashboard' ? (
            !canAccessDashboard ? (
              renderRbacRestrictedScreen(
                isVendorRole ? 'Agency Operations Dashboard' : 'Control Tower Dashboard',
                'Dashboard access is currently restricted for your role in the RBAC Authorization Matrix.'
              )
            ) : isVendorRole && isFiVendor ? (
              <FiAgencyPortalView
                mode="dashboard"
                fiApplications={fiApplications}
                invoices={invoices}
                currentUser={currentUser}
                selectedAppId={fiVendorSelectedAppId}
                onSelectAppId={(appId) => {
                  setFiVendorSelectedAppId(appId);
                  if (appId) handleSelectMenu('fi_process');
                }}
                onAcknowledgeMandate={handleFiVendorAcknowledge}
                onAcknowledgeApplication={handleFiVendorAcknowledgeApplication}
                onScheduleVisit={handleFiVendorScheduleVisit}
                onOpenSubmitReport={(app, borrower, address, assignment, unit) => {
                  if (!canSubmitVendorValuation) {
                    showToast('Access Restricted: Report submission is disabled for your role.');
                    return;
                  }
                  setFiReportTarget({ app, borrower, address, assignment, unit });
                }}
                onBatchSubmitReports={(appId, entries) => {
                  if (!canSubmitVendorValuation) {
                    showToast('Access Restricted: Report submission is disabled for your role.');
                    return;
                  }
                  handleFiVendorBatchSubmitReports(appId, entries);
                }}
                onReplyQuery={handleFiVendorReplyQuery}
                onNavigateToQueue={() => {
                  setFiVendorSelectedAppId(null);
                  handleSelectMenu('fi_process');
                }}
                onNavigateToBilling={(tab) => handleNavigateFromVendorBilling(tab, 'ALL')}
              />
            ) : isVendorRole ? (
              // Vendor Dashboard: Tiled Control Overview
              <VendorPortalView
                mode="dashboard"
                currentUser={currentUser}
                rbacMatrix={rbacMatrix}
                billingRbacMatrix={billingRbacMatrix}
                applications={applications}
                invoices={invoices}
                empanelledVendors={parentVendors}
                branches={branches}
                agencyAgreements={agencyAgreements}
                extraChargeMasters={extraChargeMasters}
                serviceTiers={serviceTiers}
                initiationCodes={initiationCodes}
                onSelectApplication={(app) => {
                  // Handled via separate window inside VendorPortalView
                }}
                onNavigateToQueue={(stageFilter) => handleNavigateFromVendorDashboard(stageFilter || 'ALL')}
                onNavigateToBilling={(tab, statusFilter) =>
                  handleNavigateFromVendorBilling(tab, statusFilter || 'ALL')
                }
                onOpenVendorAction={(app, actionType, assignmentId, collateralId) => {
                  if (actionType === 'SUBMIT_VALUATION' && !canSubmitVendorValuation) {
                    showToast('Access Restricted: Submit Valuation Report & Photos is disabled for your role.');
                    return;
                  }
                  if ((actionType === 'ACKNOWLEDGE' || actionType === 'SCHEDULE_INSPECTION') && !canAckVendorTask) {
                    showToast('Access Restricted: Acknowledge Valuation Mandate is disabled for your role.');
                    return;
                  }
                  setVendorActionTarget({
                    app,
                    actionType,
                    assignmentId,
                    collateralId,
                  });
                }}
                onOpenQueryModal={(app) => {
                  if (!canAccessQueryWorkspace) {
                    showToast('Access Restricted: Discrepancy Query Workspace is disabled for your role.');
                    return;
                  }
                  setQueryModalAppId(app.id);
                  setQueryModalDefaultVendorId(currentUser?.parentVendorId);
                }}
                onPreviewDoc={(doc) => setPreviewDoc(doc)}
                onResolveQuery={handleResolveQuery}
                onSubmitInvoice={handleSubmitInvoice}
                onDeleteInvoice={handleDeleteInvoice}
                onReplyInvoiceQuery={handleReplyInvoiceQuery}
              />
            ) : (
              // Bank Dashboard: Control Tower
              <DashboardView
                applications={applications}
                vendors={parentVendors}
                branches={branches}
                currentUser={currentUser}
                rbacMatrix={rbacMatrix}
                selectedBranch={selectedScope}
                reopenHistoryList={reopenHistoryList}
                reportVersionsList={reportVersionsList}
                slaEventsList={slaEventsList}
                onSelectBranch={(b) => setSelectedScope(b)}
                onNavigateToValuationList={handleNavigateFromDashboardToList}
                onOpenApplication={handleOpenApplication}
                onCreateNewRequest={handleOpenCreateModal}
                onOpenUploadModal={() => {
                  if (!canAccessDocumentCentre) {
                    showToast('Access Restricted: Document Management is disabled for your role.');
                    return;
                  }
                  setUploadModalAppId(applications[0]?.id || 'APP-100012');
                }}
                onOpenQueryModal={() => {
                  if (!canAccessQueryWorkspace) {
                    showToast('Access Restricted: Discrepancy Query Workspace is disabled for your role.');
                    return;
                  }
                  setQueryModalAppId(applications[0]?.id || 'APP-100012');
                }}
                onOpenBranchMaster={() => {
                  if (!canAccessMastersConfig) {
                    showToast('Access Restricted: System Masters Configuration is disabled for your role.');
                    return;
                  }
                  setCurrentMenu('uam_management');
                  setCurrentUamSubmenu('BRANCH_MASTER');
                }}
              />
            )
          ) : !canAccessValuationProcess ? (
            renderRbacRestrictedScreen(
              isVendorRole ? 'Valuation Worklist' : 'Valuation Process Queue',
              'Valuation Queue / Process access is currently restricted for your role in the RBAC Authorization Matrix.'
            )
          ) : isVendorRole ? (
            // Vendor Valuation Queue Desk: Dropdown Control & High-Density Queue Data Table
            <VendorPortalView
              mode="queue"
              initialFilter={vendorQueueInitialFilter}
              resetKey={vendorNavResetKey}
              currentUser={currentUser}
              rbacMatrix={rbacMatrix}
              billingRbacMatrix={billingRbacMatrix}
              applications={applications}
              invoices={invoices}
              empanelledVendors={parentVendors}
              branches={branches}
              agencyAgreements={agencyAgreements}
              extraChargeMasters={extraChargeMasters}
              serviceTiers={serviceTiers}
              initiationCodes={initiationCodes}
              onSelectApplication={(app) => {
                // Handled via separate window inside VendorPortalView
              }}
              onOpenVendorAction={(app, actionType, assignmentId, collateralId) => {
                if (actionType === 'SUBMIT_VALUATION' && !canSubmitVendorValuation) {
                  showToast('Access Restricted: Submit Valuation Report & Photos is disabled for your role.');
                  return;
                }
                if ((actionType === 'ACKNOWLEDGE' || actionType === 'SCHEDULE_INSPECTION') && !canAckVendorTask) {
                  showToast('Access Restricted: Acknowledge Valuation Mandate is disabled for your role.');
                  return;
                }
                setVendorActionTarget({
                  app,
                  actionType,
                  assignmentId,
                  collateralId,
                });
              }}
              onOpenQueryModal={(app) => {
                if (!canAccessQueryWorkspace) {
                  showToast('Access Restricted: Discrepancy Query Workspace is disabled for your role.');
                  return;
                }
                setQueryModalAppId(app.id);
                setQueryModalDefaultVendorId(currentUser?.parentVendorId);
              }}
              onPreviewDoc={(doc) => setPreviewDoc(doc)}
              onResolveQuery={handleResolveQuery}
              onSubmitInvoice={handleSubmitInvoice}
              onDeleteInvoice={handleDeleteInvoice}
              onReplyInvoiceQuery={handleReplyInvoiceQuery}
            />
          ) : selectedApplication ? (
            // Bank Detail View
            <ApplicationDetailView
              application={selectedApplication}
              currentUser={currentUser}
              rbacMatrix={rbacMatrix}
              invoices={invoices}
              empanelledVendors={parentVendors}
              agencyAgreements={agencyAgreements}
              branches={branches}
              serviceTiers={serviceTiers}
              initiationCodes={initiationCodes}
              reopenHistoryList={reopenHistoryList}
              reportVersionsList={reportVersionsList}
              slaEventsList={slaEventsList}
              onBack={() => setSelectedAppId(null)}
              onUpdateStage={handleUpdateStage}
              onOpenRaiseQuery={(id, defaultVendorId) => {
                if (!canAccessQueryWorkspace) {
                  showToast('Access Restricted: Discrepancy Query Workspace is disabled for your role.');
                  return;
                }
                setQueryModalAppId(id);
                setQueryModalDefaultVendorId(defaultVendorId);
              }}
              onOpenUploadDoc={(id, colId) => {
                if (!canAccessDocumentCentre) {
                  showToast('Access Restricted: Document Management is disabled for your role.');
                  return;
                }
                setUploadModalAppId(id);
                setUploadModalCollateralId(colId);
              }}
              onOpenShareAdditionalDoc={(id) => {
                if (!canAccessDocumentCentre) {
                  showToast('Access Restricted: Document Management is disabled for your role.');
                  return;
                }
                setShareAdditionalDocAppId(id);
              }}
              onPreviewDoc={(doc) => setPreviewDoc(doc)}
              onApproveValuation={(appId, collateralId) => {
                if (!canApproveBankValuation) {
                  showToast('Access Restricted: Approve & Sanction Valuation is disabled for your role.');
                  return;
                }
                handleApproveValuation(appId, collateralId);
              }}
              onApproveRequestValuation={(appId, requestId, assignmentId, collateralId) => {
                if (!canApproveBankValuation) {
                  showToast('Access Restricted: Approve & Sanction Valuation is disabled for your role.');
                  return;
                }
                handleApproveRequestValuation(appId, requestId, assignmentId, collateralId);
              }}
              onRequestReportRevision={handleRequestReportRevision}
              onAddQueryReply={handleAddQueryReply}
              onRevertQuery={handleRevertQuery}
              onResolveQuery={handleResolveQuery}
              onVerifyDocument={handleVerifyDocument}
              onRevokeApplication={handleRevokeApplication}
              onCancelVendor={handleCancelVendor}
              onValidateInvoice={handleValidateInvoice}
              onSubmitInvoice={handleSubmitInvoice}
              onAddExtraCharge={handleAddExtraCharge}
              onGenerateInvoice={handleGenerateInvoice}
              onAssignValuers={handleAssignValuers}
              onUpdateServiceBranch={handleUpdateServiceBranch}
              onInitiateReappraisal={handleInitiateReappraisal}
              onEditApplication={handleEditApplication}
              onEditCollateral={handleEditCollateral}
              onSaveApplication={handleSaveEditedApplication}
              onDeleteApplication={handleDeleteApplication}
              onAddAnotherCollateral={(app) => setAddCollateralAppId(app.id)}
              onCancelCollateral={handleCancelCollateral}
              onReactivateCollateral={handleReactivateCollateral}
              onWaiveOffCollateral={handleWaiveOffCollateral}
              applications={applications}
              onSelectApplication={handleOpenApplication}
              linkedFiApplication={
                fiApplications.find(
                  (f) => f.id === selectedApplication.id || f.applicationId === selectedApplication.id
                ) || null
              }
              onInitiateFiForApp={(app) => handleOpenCreateFiModal(app.id)}
              onOpenLinkedFiCase={(fiId) => handleOpenApplication(fiId, 'FI')}
            />
          ) : (
            // Bank Valuation List View
            <ValuationListView
              applications={applications}
              branches={branches}
              currentUser={currentUser}
              rbacMatrix={rbacMatrix}
              onSelectApplication={handleOpenApplication}
              onCreateNewRequest={handleOpenCreateModal}
              onSimulateLosInbound={handleSimulateLosInbound}
              onEditApplication={handleEditApplication}
              onDeleteApplication={handleDeleteApplication}
              onRevertQuery={handleRevertQuery}
              initialFilter={listInitialFilter}
            />
          )}
        </main>
      </div>

      {/* 3. MODALS */}
      {/* Full-Screen Read-Only Application Detail Modal (triggered from Billing / Invoice App No click) */}
      {billingAppDetailModal && isVendorRole && modalValApplication && (
        <VendorCaseDetailModal
          isOpen={true}
          readOnly={true}
          onClose={() => setBillingAppDetailModal(null)}
          application={modalValApplication}
          currentUser={currentUser}
          collateralId={billingAppDetailModal.collateralId}
          onPreviewDoc={(doc) => setPreviewDoc(doc)}
        />
      )}

      {billingAppDetailModal &&
        ((!isVendorRole && modalValApplication) || modalFiApplication) && (
          <div className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
            <div className="bg-slate-50 w-full h-full max-w-[1600px] rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
              {/* Sticky Modal Top Bar */}
              <div className="px-5 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 leading-tight truncate">
                      Application Detail ·{' '}
                      <span className="font-mono">
                        {modalValApplication?.id || modalFiApplication?.id}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {modalValApplication
                        ? `${modalValApplication.borrowerName || modalValApplication.customerName || 'Applicant'} · ${modalValApplication.branchName || modalValApplication.branch || 'Branch'} · Valuation · Read-Only`
                        : `${modalFiApplication?.applicantName || 'Applicant'} · ${modalFiApplication?.branchName || 'Branch'} · Field Investigation · Read-Only`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setBillingAppDetailModal(null)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    aria-label="Close application detail modal"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Read-Only Application Detail Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                {modalFiApplication ? (
                  <FiApplicationDetailView
                    readOnly={true}
                    onlyUnitsTab={true}
                    application={modalFiApplication}
                    currentUser={currentUser}
                    rbacMatrix={rbacMatrix}
                    vendors={parentVendors}
                    agreements={agencyAgreements}
                    branches={branches}
                    serviceTiers={serviceTiers}
                    initiationCodes={initiationCodes}
                    onBack={() => setBillingAppDetailModal(null)}
                    onUpdateApplication={() => {}}
                    onPreviewDocument={(doc) => setPreviewDoc(doc)}
                  />
                ) : modalValApplication ? (
                  <ApplicationDetailView
                    readOnly={true}
                    application={modalValApplication}
                    currentUser={currentUser}
                    rbacMatrix={rbacMatrix}
                    invoices={invoices}
                    empanelledVendors={parentVendors}
                    agencyAgreements={agencyAgreements}
                    branches={branches}
                    serviceTiers={serviceTiers}
                    initiationCodes={initiationCodes}
                    reopenHistoryList={reopenHistoryList}
                    reportVersionsList={reportVersionsList}
                    slaEventsList={slaEventsList}
                    onBack={() => setBillingAppDetailModal(null)}
                    onUpdateStage={() => {}}
                    onOpenRaiseQuery={() => {}}
                    onOpenUploadDoc={() => {}}
                    onPreviewDoc={(doc) => setPreviewDoc(doc)}
                    onApproveValuation={() => {}}
                    onAddQueryReply={() => {}}
                    onVerifyDocument={() => {}}
                    applications={applications}
                  />
                ) : null}
              </div>
            </div>
          </div>
        )}

      {/* Admin Record Modification Modal */}
      <EditValuationRecordModal
        isOpen={!!editingApplication}
        onClose={() => setEditingApplication(null)}
        application={editingApplication}
        branches={branches}
        serviceTiers={serviceTiers}
        currentUser={currentUser}
        onSave={handleSaveEditedApplication}
        initialTab={editModalInitialTab}
        initialCollateralIdx={editModalInitialCollateralIdx}
      />

      {/* Dedicated Edit Collateral Modal */}
      <EditCollateralModal
        isOpen={!!editingCollateralState}
        onClose={() => setEditingCollateralState(null)}
        application={editingCollateralState?.app || null}
        collateralIndex={editingCollateralState?.collateralIdx ?? 0}
        serviceTiers={serviceTiers}
        currentUser={currentUser}
        onSave={handleSaveEditedCollateral}
      />

      <CreateValuationModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateApplication}
        branches={branches}
        empanelledVendors={parentVendors}
        serviceTiers={serviceTiers}
        existingApplications={applications}
        existingFiApplications={fiApplications}
        currentUser={currentUser}
        onOpenAddCollateral={(appId) => setAddCollateralAppId(appId)}
      />

      <CreateFiRequestModal
        isOpen={isCreateFiModalOpen}
        onClose={() => {
          setIsCreateFiModalOpen(false);
          setPreselectedFiAppId(null);
        }}
        branches={branches}
        vendors={parentVendors}
        agreements={agencyAgreements}
        serviceTiers={serviceTiers}
        currentUser={currentUser}
        existingAppsCount={fiApplications.length}
        valuationApplications={applications}
        existingFiApplications={fiApplications}
        preselectedAppId={preselectedFiAppId}
        onOpenExistingFiCase={(fiAppId) => {
          setIsCreateFiModalOpen(false);
          setPreselectedFiAppId(null);
          handleOpenApplication(fiAppId, 'FI');
        }}
        onCreateFiApplication={handleCreateFiApplication}
      />

      {addCollateralAppId && (
        <AddAnotherCollateralModal
          application={
            applications.find((a) => a.id === addCollateralAppId) ||
            selectedApplication ||
            ({ id: addCollateralAppId } as ValuationApplication)
          }
          isOpen={!!addCollateralAppId}
          onClose={() => setAddCollateralAppId(null)}
          onAddCollateral={handleAddAnotherCollateral}
          empanelledVendors={parentVendors}
          serviceTiers={serviceTiers}
          existingApplications={applications}
        />
      )}

      <OnboardEmployeeModal
        branches={branches}
        isOpen={isOnboardEmployeeModalOpen}
        onClose={() => setIsOnboardEmployeeModalOpen(false)}
        onSave={handleOnboardBankEmployee}
      />

      <OnboardVendorModal
        branches={branches}
        serviceTiers={serviceTiers}
        agencyTypes={agencyTypes}
        agreements={agencyAgreements}
        existingVendors={parentVendors}
        employees={bankEmployees}
        isOpen={isOnboardVendorModalOpen}
        onClose={() => setIsOnboardVendorModalOpen(false)}
        onSave={handleEmpanelParentVendor}
      />

      <AddChildValuerModal
        parentVendor={parentVendors.find((v) => v.parentVendorId === addChildParentVendorId) || null}
        branches={branches}
        agreements={agencyAgreements}
        existingVendors={parentVendors}
        isOpen={!!addChildParentVendorId}
        onClose={() => setAddChildParentVendorId(null)}
        onSave={handleAddChildValuer}
      />

      <EditBranchMappingModal
        parentVendor={editBranchParentVendor}
        branches={branches}
        isOpen={!!editBranchParentVendor}
        onClose={() => setEditBranchParentVendor(null)}
        onSave={handleUpdateBranchMapping}
      />

      <RaiseQueryModal
        isOpen={!!queryModalAppId}
        onClose={() => {
          setQueryModalAppId(null);
          setQueryModalDefaultVendorId(undefined);
        }}
        appId={queryModalAppId || ''}
        application={applications.find((a) => a.id === queryModalAppId)}
        currentUser={currentUser}
        defaultVendorId={queryModalDefaultVendorId}
        onRaise={handleRaiseQuery}
      />

      <UploadDocModal
        isOpen={!!uploadModalAppId}
        onClose={() => {
          setUploadModalAppId(null);
          setUploadModalCollateralId(undefined);
        }}
        appId={uploadModalAppId || ''}
        application={applications.find((a) => a.id === uploadModalAppId)}
        defaultCollateralId={uploadModalCollateralId}
        onUpload={handleUploadDocument}
      />

      {/* Share Additional Documents Post-Submission Modal */}
      <ShareAdditionalDocModal
        isOpen={!!shareAdditionalDocAppId}
        onClose={() => setShareAdditionalDocAppId(null)}
        application={applications.find((a) => a.id === shareAdditionalDocAppId) || null}
        currentUser={currentUser}
        onShare={(appId, doc) => {
          setApplications((prev) =>
            prev.map((app) => {
              if (app.id === appId) {
                return {
                  ...app,
                  documents: [...app.documents, doc],
                  auditLogs: [
                    {
                      id: `LOG-${Date.now()}`,
                      timestamp: new Date().toLocaleString(),
                      actor: currentUser ? currentUser.name : 'Bank User',
                      actorRole: currentUser?.designation || 'Operations User',
                      action: 'Additional Document Shared Post-Submission',
                      details: `Document '${doc.title}' shared with ${
                        doc.targetVendorIds?.includes('ALL')
                          ? 'All Empanelled Valuers'
                          : doc.targetVendorNames?.join(', ') || 'Selected Valuer'
                      }. Notes: ${doc.additionalRequirementNotes || 'N/A'}`,
                    },
                    ...app.auditLogs,
                  ],
                };
              }
              return app;
            })
          );
          showToast(`Additional document '${doc.title}' shared with valuer(s).`);
          setShareAdditionalDocAppId(null);
        }}
      />

      <DocumentPreviewModal
        isOpen={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        document={previewDoc}
      />

      {/* Vendor Action Modal (Acknowledge / Site Visit Schedule) */}
      <VendorActionModal
        isOpen={!!vendorActionTarget && vendorActionTarget.actionType !== 'SUBMIT_VALUATION'}
        onClose={() => setVendorActionTarget(null)}
        application={vendorActionTarget?.app || null}
        currentUser={currentUser}
        vendors={parentVendors}
        actionType={vendorActionTarget?.actionType || null}
        assignmentId={vendorActionTarget?.assignmentId}
        collateralId={vendorActionTarget?.collateralId}
        onConfirmAcknowledge={handleVendorAcknowledge}
        onConfirmSchedule={handleVendorSchedule}
        onConfirmSubmitValuation={handleVendorSubmitValuation}
      />

      {/* System Workflow Manual & Architectural Guide Modal */}
      <WorkflowManualModal
        isOpen={isWorkflowManualOpen}
        onClose={() => setIsWorkflowManualOpen(false)}
      />

      {/* Quick Request Journey Tracker Modal */}
      <QuickRequestTrackerModal
        isOpen={isQuickTrackerOpen}
        onClose={() => setIsQuickTrackerOpen(false)}
        applications={applications}
        onSelectJourney={(assignment, application, collateral) => {
          setGlobalJourneyTarget({ assignment, application, collateral });
        }}
        onOpenApplication={(appId) => {
          setSelectedAppId(appId);
        }}
      />

      {/* Agency Request Journey Life Cycle Modal */}
      {globalJourneyTarget && (
        <AgencyRequestJourneyModal
          isOpen={!!globalJourneyTarget}
          onClose={() => setGlobalJourneyTarget(null)}
          assignment={globalJourneyTarget.assignment}
          application={globalJourneyTarget.application}
          collateral={globalJourneyTarget.collateral}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-800 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

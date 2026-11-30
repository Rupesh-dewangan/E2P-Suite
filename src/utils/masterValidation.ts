import { StateMaster, RegionMaster, CityMaster, BankBranch, ParentVendor, BankEmployee } from '../types';

export interface DependencyGroup {
  type: string;
  count: number;
  items: string[];
}

export interface DeactivationValidationResult {
  canDeactivate: boolean;
  itemType: 'Region' | 'State' | 'City' | 'Branch' | 'Agency';
  itemName: string;
  itemCode: string;
  reason?: string;
  dependencies: DependencyGroup[];
}

/**
 * Validates whether a Region Master record can be marked as INACTIVE.
 * A Region CANNOT be deactivated if active States, active Cities, or active Branches are mapped to it.
 */
export function validateRegionDeactivation(
  region: RegionMaster,
  states: StateMaster[],
  cities: CityMaster[],
  branches: BankBranch[]
): DeactivationValidationResult {
  const activeStates = (states || []).filter(
    (s) =>
      s.status === 'ACTIVE' &&
      (s.defaultRegionCode === region.regionCode ||
        (region.mappedStateCodes || []).includes(s.stateCode))
  );

  const activeCities = (cities || []).filter(
    (c) =>
      c.status === 'ACTIVE' &&
      (c.regionCode === region.regionCode ||
        (region.regionName && c.regionName?.toLowerCase() === region.regionName.toLowerCase()))
  );

  const activeBranches = (branches || []).filter(
    (b) =>
      (b.status ?? 'ACTIVE') === 'ACTIVE' &&
      (b.regionCode === region.regionCode ||
        (region.regionName && b.region?.toLowerCase() === region.regionName.toLowerCase()))
  );

  const dependencies: DependencyGroup[] = [];

  if (activeBranches.length > 0) {
    dependencies.push({
      type: 'Active Operating Branches',
      count: activeBranches.length,
      items: activeBranches.map((b) => `${b.branchName} (${b.branchCode})`),
    });
  }

  if (activeCities.length > 0) {
    dependencies.push({
      type: 'Active Jurisdiction Cities',
      count: activeCities.length,
      items: activeCities.map((c) => `${c.cityName} (${c.cityCode})`),
    });
  }

  if (activeStates.length > 0) {
    dependencies.push({
      type: 'Active Jurisdiction States',
      count: activeStates.length,
      items: activeStates.map((s) => `${s.stateName} (${s.stateCode})`),
    });
  }

  const canDeactivate = dependencies.length === 0;
  const reason = canDeactivate
    ? undefined
    : `Region '${region.regionName}' (${region.regionCode}) cannot be deactivated because it has active underlying records mapped to it (${dependencies
        .map((d) => `${d.count} ${d.type.toLowerCase()}`)
        .join(', ')}). Deactivate or reassign underlying records first.`;

  return {
    canDeactivate,
    itemType: 'Region',
    itemName: region.regionName,
    itemCode: region.regionCode,
    reason,
    dependencies,
  };
}

/**
 * Validates whether a State Master record can be marked as INACTIVE.
 * A State CANNOT be deactivated if active Cities or active Branches are mapped to it.
 */
export function validateStateDeactivation(
  state: StateMaster,
  cities: CityMaster[],
  branches: BankBranch[]
): DeactivationValidationResult {
  const activeBranches = (branches || []).filter(
    (b) =>
      (b.status ?? 'ACTIVE') === 'ACTIVE' &&
      (b.stateCode === state.stateCode ||
        (state.stateName && b.state?.toLowerCase() === state.stateName.toLowerCase()))
  );

  const activeCities = (cities || []).filter(
    (c) =>
      c.status === 'ACTIVE' &&
      (c.stateCode === state.stateCode ||
        (state.stateName && c.stateName?.toLowerCase() === state.stateName.toLowerCase()))
  );

  const dependencies: DependencyGroup[] = [];

  if (activeBranches.length > 0) {
    dependencies.push({
      type: 'Active Operating Branches',
      count: activeBranches.length,
      items: activeBranches.map((b) => `${b.branchName} (${b.branchCode})`),
    });
  }

  if (activeCities.length > 0) {
    dependencies.push({
      type: 'Active Municipal Cities',
      count: activeCities.length,
      items: activeCities.map((c) => `${c.cityName} (${c.cityCode})`),
    });
  }

  const canDeactivate = dependencies.length === 0;
  const reason = canDeactivate
    ? undefined
    : `State '${state.stateName}' (${state.stateCode}) cannot be deactivated because it has active underlying records mapped to it (${dependencies
        .map((d) => `${d.count} ${d.type.toLowerCase()}`)
        .join(', ')}). Deactivate or reassign underlying branches and cities first.`;

  return {
    canDeactivate,
    itemType: 'State',
    itemName: state.stateName,
    itemCode: state.stateCode,
    reason,
    dependencies,
  };
}

/**
 * Validates whether a City Master record can be marked as INACTIVE.
 * A City CANNOT be deactivated if active Branches are mapped to it.
 */
export function validateCityDeactivation(
  city: CityMaster,
  branches: BankBranch[]
): DeactivationValidationResult {
  const activeBranches = (branches || []).filter(
    (b) =>
      (b.status ?? 'ACTIVE') === 'ACTIVE' &&
      (b.cityCode === city.cityCode ||
        (city.cityName && b.city?.toLowerCase() === city.cityName.toLowerCase()))
  );

  const dependencies: DependencyGroup[] = [];

  if (activeBranches.length > 0) {
    dependencies.push({
      type: 'Active Operating Branches',
      count: activeBranches.length,
      items: activeBranches.map((b) => `${b.branchName} (${b.branchCode})`),
    });
  }

  const canDeactivate = dependencies.length === 0;
  const reason = canDeactivate
    ? undefined
    : `City '${city.cityName}' (${city.cityCode}) cannot be deactivated because it has ${activeBranches.length} active branch(es) mapped to it. Deactivate or reassign underlying branches first.`;

  return {
    canDeactivate,
    itemType: 'City',
    itemName: city.cityName,
    itemCode: city.cityCode,
    reason,
    dependencies,
  };
}

/**
 * Validates whether a Bank Branch Master record can be marked as INACTIVE.
 * A Branch CANNOT be deactivated if active Empanelled Agencies or active Bank Employees are assigned to it.
 */
export function validateBranchDeactivation(
  branch: BankBranch,
  vendors: ParentVendor[],
  employees?: BankEmployee[]
): DeactivationValidationResult {
  const activeVendors = (vendors || []).filter(
    (v) =>
      (v.status ?? 'ACTIVE') === 'ACTIVE' &&
      (v.mappedBranchCodes || []).includes(branch.branchCode)
  );

  const activeEmployees = (employees || []).filter(
    (e) =>
      e.status === 'ACTIVE' &&
      (e.assignedBranchCodes || []).includes(branch.branchCode)
  );

  const dependencies: DependencyGroup[] = [];

  if (activeVendors.length > 0) {
    dependencies.push({
      type: 'Active Empanelled Agencies',
      count: activeVendors.length,
      items: activeVendors.map((v) => `${v.agencyName} (${v.parentVendorId})`),
    });
  }

  if (activeEmployees.length > 0) {
    dependencies.push({
      type: 'Active Branch Personnel',
      count: activeEmployees.length,
      items: activeEmployees.map((e) => `${e.name} (${e.employeeId})`),
    });
  }

  const canDeactivate = dependencies.length === 0;
  const reason = canDeactivate
    ? undefined
    : `Branch '${branch.branchName}' (${branch.branchCode}) cannot be deactivated because it has active underlying records mapped to it (${dependencies
        .map((d) => `${d.count} ${d.type.toLowerCase()}`)
        .join(', ')}). Deactivate or reassign empanelled agencies and staff first.`;

  return {
    canDeactivate,
    itemType: 'Branch',
    itemName: branch.branchName,
    itemCode: branch.branchCode,
    reason,
    dependencies,
  };
}

/**
 * Validates whether an Agency / Parent Vendor can be marked as INACTIVE / SUSPENDED.
 * A Vendor CANNOT be deactivated if active Child Valuer IDs exist under it.
 */
export function validateVendorDeactivation(
  vendor: ParentVendor
): DeactivationValidationResult {
  const activeChildren = (vendor.childAccounts || []).filter(
    (ch) => ch.status === 'ACTIVE'
  );

  const dependencies: DependencyGroup[] = [];

  if (activeChildren.length > 0) {
    dependencies.push({
      type: 'Active Field Valuer Accounts',
      count: activeChildren.length,
      items: activeChildren.map((ch) => `${ch.valuerName} (${ch.childId})`),
    });
  }

  const canDeactivate = dependencies.length === 0;
  const reason = canDeactivate
    ? undefined
    : `Agency '${vendor.agencyName}' (${vendor.parentVendorId}) cannot be deactivated because it has ${activeChildren.length} active field valuer account(s) registered under it. Deactivate all child accounts first.`;

  return {
    canDeactivate,
    itemType: 'Agency',
    itemName: vendor.agencyName,
    itemCode: vendor.parentVendorId,
    reason,
    dependencies,
  };
}

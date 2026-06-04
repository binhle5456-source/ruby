import type { Policy } from '../types/policy';
import { MOCK_VEHICLES, MOCK_INSURANCE_PACKAGES } from './vehicles';

const now = new Date();
const fiveDaysAgo = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString();
const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
const oneYearFromNow = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString();

export const MOCK_ACTIVE_POLICY: Policy = {
  id: 'pol-001',
  userId: 'usr-001',
  vehicleId: 'v001',
  packageId: 'ip001-prem',
  tier: 'premium',
  startDate: fiveDaysAgo,
  endDate: oneYearFromNow,
  status: 'active',
  vehicleCost: 23900,
  insurancePremiumPaid: 199,
  taxAmount: 2409,
  totalPaid: 26508,
  vehicle: MOCK_VEHICLES[0],
  package: MOCK_INSURANCE_PACKAGES[2], // premium package for v001
  policyDocumentUrl: '#',
};

export const MOCK_EXPIRED_POLICY: Policy = {
  id: 'pol-002',
  userId: 'usr-001',
  vehicleId: 'v002',
  packageId: 'ip002-comp',
  tier: 'comprehensive',
  startDate: thirtyDaysAgo,
  endDate: oneYearFromNow,
  status: 'active',
  vehicleCost: 17500,
  insurancePremiumPaid: 119,
  taxAmount: 1762,
  totalPaid: 19381,
  vehicle: MOCK_VEHICLES[1],
  package: MOCK_INSURANCE_PACKAGES[4], // comprehensive package for v002
  policyDocumentUrl: '#',
};

// Helper: days remaining in return window
export function getDaysRemainingInReturnWindow(policy: Policy): number {
  if (!policy.package.includesReturnPolicy) return 0;
  const start = new Date(policy.startDate).getTime();
  const now = Date.now();
  const elapsedDays = (now - start) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.floor(policy.package.returnWindowDays - elapsedDays));
}

// Simulate km driven (would come from odometer API in production)
export const MOCK_CURRENT_ODOMETER = 42642; // 342 km driven since purchase of v001 (42300 + 342)

export function isReturnEligible(policy: Policy): boolean {
  if (!policy.package.includesReturnPolicy) return false;
  const daysRemaining = getDaysRemainingInReturnWindow(policy);
  if (daysRemaining <= 0) return false;
  const kmDriven = MOCK_CURRENT_ODOMETER - policy.vehicle.odometer;
  return kmDriven <= policy.package.returnMileageLimit;
}

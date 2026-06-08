import type { Policy } from '../types/policy';

export function getDaysRemainingInReturnWindow(policy: Policy): number {
  if (!policy.package || !policy.package.includesReturnPolicy) return 0;
  const start = new Date(policy.startDate).getTime();
  const now = Date.now();
  const elapsedDays = (now - start) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.floor(policy.package.returnWindowDays - elapsedDays));
}

export function isReturnEligible(policy: Policy): boolean {
  if (!policy.package || !policy.package.includesReturnPolicy) return false;
  const daysRemaining = getDaysRemainingInReturnWindow(policy);
  if (daysRemaining <= 0) return false;

  // Assuming an arbitrary current odometer value for demo purposes:
  // policy.vehicle.odometer + 100
  const kmDriven = 100;
  if (kmDriven > policy.package.returnMileageLimit) return false;

  return true;
}

// Simulate km driven (would come from odometer API in production)
export function getCurrentOdometer(policy: Policy): number {
  return policy.vehicle.odometer + 100;
}

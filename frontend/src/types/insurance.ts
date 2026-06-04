export type InsuranceTier = 'basic' | 'comprehensive' | 'premium';

export interface InsurancePackage {
  id: string;
  vehicleId: string;
  tier: InsuranceTier;
  monthlyPremium: number;
  coverageLimit: number;
  includesReturnPolicy: boolean;
  returnWindowDays: number;        // 0 for basic/comprehensive, 7 for premium
  returnMileageLimit: number;      // km allowed post-purchase for return eligibility
  features: string[];
  isEnabled: boolean;              // admin can toggle off per vehicle
}

export type InsuranceTier = 'basic' | 'comprehensive' | 'premium';

export interface InsurancePackage {
  id: string;
  vehicleId: string;
  tier: InsuranceTier;
  monthlyPremium: number;
  coverageLimit: number;
  includesReturnPolicy: boolean;
  returnWindowDays: number;
  returnMileageLimit: number;
  features: string[];
  isEnabled: boolean;
}

import type { InsuranceTier } from './insurance';
import type { Vehicle } from './vehicle';
import type { InsurancePackage } from './insurance';

export type PolicyStatus = 'active' | 'terminated' | 'expired';

export interface Policy {
  id: string;
  userId: string;
  vehicleId: string;
  packageId: string;
  tier: InsuranceTier;
  startDate: string;               // ISO 8601
  endDate: string;                 // ISO 8601
  status: PolicyStatus;
  vehicleCost: number;
  insurancePremiumPaid: number;    // monthly premium × months
  taxAmount: number;
  totalPaid: number;
  vehicle: Vehicle;
  package: InsurancePackage;
  policyDocumentUrl?: string;      // URL to generated PDF
}

export type ReturnStatus = 'submitted' | 'under_review' | 'approved' | 'rejected';
export type ReturnReason =
  | 'mechanical_issue'
  | 'change_of_mind'
  | 'performance_issues'
  | 'misrepresentation'
  | 'other';

export const RETURN_REASON_LABELS: Record<ReturnReason, string> = {
  mechanical_issue: 'Mechanical Issue',
  change_of_mind: 'Change of Mind',
  performance_issues: 'Performance Issues',
  misrepresentation: 'Misrepresentation',
  other: 'Other',
};

export interface ReturnPhoto {
  angle: 'front' | 'back' | 'left' | 'right';
  url: string;
  capturedAt: string;
}

export interface OdometerAudit {
  intakeOdometer: number;
  returnOdometer: number;
  kilometersDriven: number;
  withinLimit: boolean;
  limitKm: number;
}

export interface RefundCalculation {
  vehicleCost: number;
  restockingFee: number;
  proRataInsuranceRefund: number;
  totalRefund: number;
}

export interface ReturnRequest {
  id: string;
  policyId: string;
  userId: string;
  customerName: string;
  vehicleId: string;
  vehicleVin: string;
  vehicleLabel: string;           // e.g. "2021 Toyota Camry"
  reason: ReturnReason;
  comments: string;
  returnOdometer: number;
  submittedAt: string;
  status: ReturnStatus;
  urgencyScore: number;           // 1–10 for queue sort
  daysElapsed: number;
  odometerAudit: OdometerAudit;
  intakePhotos: ReturnPhoto[];    // 4 photos captured at intake
  returnPhotos: ReturnPhoto[];    // 4 photos uploaded by customer
  adminNotes?: string;
  rejectionReason?: string;
  refundCalculation?: RefundCalculation;
  resolvedAt?: string;
}

export interface ReturnHistory {
  historyId: number;
  userId: number;
  policyId: number;
  carVin: string;
  customerReason: string;
  currentOdometer: number;
  status: ReturnStatus;
  createdAt: string;
  requestId: number;
}

/**
 * returnRequestApi.ts
 * Return request calls go to be-ruby → Spring Boot (main schema).
 */
import axiosInstance from './axiosInstance';
import type { ReturnRequest, ReturnStatus, ReturnReason } from '../types/return-request';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptReturnRequest(raw: any): ReturnRequest {
  const statusMap: Record<string, ReturnStatus> = {
    PENDING:      'submitted',
    UNDER_REVIEW: 'under_review',
    APPROVED:     'approved',
    REJECTED:     'rejected',
    submitted:    'submitted',
    under_review: 'under_review',
    approved:     'approved',
    rejected:     'rejected',
  };

  return {
    id:            raw.id ?? String(raw.request_id ?? raw.requestId ?? ''),
    policyId:      String(raw.policyId ?? raw.policy_id ?? ''),
    userId:        String(raw.userId ?? raw.user_id ?? ''),
    customerName:  String(raw.customerName ?? raw.customer_name ?? ''),
    vehicleId:     String(raw.vehicleId ?? raw.vehicle_id ?? ''),
    vehicleVin:    String(raw.vehicleVin ?? raw.vehicle_vin ?? ''),
    vehicleLabel:  String(raw.vehicleLabel ?? raw.vehicle_label ?? ''),
    reason:        (raw.reason ?? 'other') as ReturnReason,
    comments:      raw.comments ?? '',
    returnOdometer: raw.returnOdometer ?? raw.return_odometer ?? 0,
    submittedAt:   raw.submittedAt ?? raw.submitted_at ?? '',
    status:        statusMap[raw.status ?? 'PENDING'] ?? 'submitted',
    urgencyScore:  raw.urgencyScore ?? raw.urgency_score ?? 5,
    daysElapsed:   raw.daysElapsed ?? raw.days_elapsed ?? 0,
    odometerAudit: raw.odometerAudit || raw.odometer_audit
      ? {
          intakeOdometer:   (raw.odometerAudit || raw.odometer_audit).intakeOdometer ?? (raw.odometerAudit || raw.odometer_audit).intake_odometer ?? 0,
          returnOdometer:   (raw.odometerAudit || raw.odometer_audit).returnOdometer ?? (raw.odometerAudit || raw.odometer_audit).return_odometer ?? 0,
          kilometersDriven: (raw.odometerAudit || raw.odometer_audit).kilometersDriven ?? (raw.odometerAudit || raw.odometer_audit).kilometers_driven ?? 0,
          withinLimit:      (raw.odometerAudit || raw.odometer_audit).withinLimit ?? (raw.odometerAudit || raw.odometer_audit).within_limit ?? true,
          limitKm:          (raw.odometerAudit || raw.odometer_audit).limitKm ?? (raw.odometerAudit || raw.odometer_audit).limit_km ?? 500,
        }
      : { intakeOdometer: 0, returnOdometer: 0, kilometersDriven: 0, withinLimit: true, limitKm: 500 },
    intakePhotos:  raw.intakePhotos ?? raw.intake_photos ?? [],
    returnPhotos:  raw.returnPhotos ?? raw.return_photos ?? [],
    adminNotes:    raw.adminNotes ?? raw.admin_notes,
    rejectionReason: raw.rejectionReason ?? raw.rejection_reason,
    refundCalculation: raw.refundCalculation || raw.refund_calculation
      ? {
          vehicleCost:           (raw.refundCalculation || raw.refund_calculation).vehicleCost ?? (raw.refundCalculation || raw.refund_calculation).vehicle_cost ?? 0,
          restockingFee:         (raw.refundCalculation || raw.refund_calculation).restockingFee ?? (raw.refundCalculation || raw.refund_calculation).restocking_fee ?? 0,
          proRataInsuranceRefund: (raw.refundCalculation || raw.refund_calculation).proRataInsuranceRefund ?? (raw.refundCalculation || raw.refund_calculation).pro_rata_insurance_refund ?? 0,
          totalRefund:           (raw.refundCalculation || raw.refund_calculation).totalRefund ?? (raw.refundCalculation || raw.refund_calculation).total_refund ?? 0,
        }
      : undefined,
    resolvedAt: raw.resolvedAt ?? raw.resolved_at,
  };
}

export interface QueueStats {
  pendingReviews: number;
  urgentExpiringSoon: number;
  totalRefundsThisMonth: number;
  totalRefundValueThisMonth: number;
}

export async function getQueueStats(): Promise<QueueStats> {
  const { data } = await axiosInstance.get('/api/v1/return_requests/stats');
  const raw = data.data ?? data;
  return {
    pendingReviews:            raw.pending_reviews ?? 0,
    urgentExpiringSoon:        raw.urgent_expiring_soon ?? 0,
    totalRefundsThisMonth:     raw.total_refunds_this_month ?? 0,
    totalRefundValueThisMonth: raw.total_refund_value_this_month ?? 0,
  };
}

export async function getReturnRequests(status?: string): Promise<ReturnRequest[]> {
  const params = status ? { status } : {};
  const { data } = await axiosInstance.get('/api/v1/return_requests', { params });
  const raw = data.data ?? data;
  return (Array.isArray(raw) ? raw : []).map(adaptReturnRequest);
}

export async function getReturnRequestById(id: string): Promise<ReturnRequest> {
  const { data } = await axiosInstance.get(`/api/v1/return_requests/${id}`);
  return adaptReturnRequest(data.data ?? data);
}

export interface SubmitReturnPayload {
  policyId: string;
  customerReason: string;
  returnOdometer: number;
  photoUrls?: string[];
}

export async function submitReturnRequest(payload: SubmitReturnPayload): Promise<{ message: string; requestId: string }> {
  const { data } = await axiosInstance.post('/api/v1/return_requests', {
    policy_id:       payload.policyId,
    customer_reason: payload.customerReason,
    return_odometer: payload.returnOdometer,
    photo_urls:      payload.photoUrls ?? [],
  });
  // Spring Boot now returns ApiResponse<ReturnRequestDto> — extract the real id
  const inner = data.data ?? data;
  return {
    message: data.message ?? 'Return request submitted',
    requestId: String(inner.id ?? inner.request_id ?? inner.requestId ?? ''),
  };
}

export async function recordDecision(id: string, status: 'APPROVED' | 'REJECTED', adminNotes?: string): Promise<{ message: string }> {
  const { data } = await axiosInstance.patch(`/api/v1/return_requests/${id}/decision`, {
    status,
    admin_notes: adminNotes,
  });
  return data;
}

export async function getReturnHistories(): Promise<import('../types/return-request').ReturnHistory[]> {
  const { data } = await axiosInstance.get('/api/v1/return_histories');
  const raw = data.data ?? data;
  return (Array.isArray(raw) ? raw : []).map((item: any) => ({
    historyId: item.history_id,
    userId: item.user_id,
    policyId: item.policy_id,
    carVin: item.car_vin,
    customerReason: item.customer_reason,
    currentOdometer: item.current_odometer,
    status: item.status,
    createdAt: item.created_at,
    requestId: item.request_id,
  }));
}


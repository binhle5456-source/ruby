/**
 * returnRequestApi.ts
 * Return request calls — queries the be-ruby GraphQL endpoint.
 * be-ruby proxies Spring Boot (main.return_requests) and
 * queries ruby.user_return_history directly.
 */
import { gql } from '@apollo/client';
import apolloClient from './apolloClient';
import type { ReturnRequest, ReturnStatus, ReturnReason, ReturnHistory } from '../types/return-request';

// ── GraphQL documents ─────────────────────────────────────────────────────────
const RETURN_REQUEST_FIELDS = gql`
  fragment ReturnRequestFields on ReturnRequest {
    id policyId customerReason returnOdometerReading
    status adminNotes processedAt createdAt urgencyScore daysElapsed
  }
`;

const GET_RETURN_REQUESTS = gql`
  ${RETURN_REQUEST_FIELDS}
  query GetReturnRequests($status: String) {
    returnRequests(status: $status) { ...ReturnRequestFields }
  }
`;

const GET_RETURN_REQUEST = gql`
  ${RETURN_REQUEST_FIELDS}
  query GetReturnRequest($id: ID!) {
    returnRequest(id: $id) { ...ReturnRequestFields }
  }
`;

const GET_RETURN_REQUEST_STATS = gql`
  query GetReturnRequestStats {
    returnRequestStats {
      pendingReviews urgentExpiringSoon
      totalRefundsThisMonth totalRefundValueThisMonth
    }
  }
`;

const GET_RETURN_HISTORIES = gql`
  query GetReturnHistories {
    returnHistories {
      historyId userId policyId carVin
      customerReason currentOdometer status createdAt requestId
    }
  }
`;

const SUBMIT_RETURN_REQUEST = gql`
  mutation SubmitReturnRequest($input: SubmitReturnRequestInput!) {
    submitReturnRequest(input: $input) {
      requestId
      message
    }
  }
`;

const RECORD_DECISION = gql`
  mutation RecordDecision($id: ID!, $status: String!, $adminNotes: String) {
    recordDecision(id: $id, status: $status, adminNotes: $adminNotes) {
      requestId status message
    }
  }
`;

// ── Adapter ───────────────────────────────────────────────────────────────────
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
    id:              String(raw.id ?? ''),
    policyId:        String(raw.policyId ?? ''),
    userId:          '',
    customerName:    '',
    vehicleId:       '',
    vehicleVin:      '',
    vehicleLabel:    '',
    reason:          (raw.customerReason ?? 'other') as ReturnReason,
    comments:        raw.customerReason ?? '',
    returnOdometer:  raw.returnOdometerReading ?? 0,
    submittedAt:     raw.createdAt ?? '',
    status:          statusMap[raw.status ?? 'PENDING'] ?? 'submitted',
    urgencyScore:    raw.urgencyScore ?? 5,
    daysElapsed:     raw.daysElapsed ?? 0,
    odometerAudit:   { intakeOdometer: 0, returnOdometer: raw.returnOdometerReading ?? 0, kilometersDriven: 0, withinLimit: true, limitKm: 500 },
    intakePhotos:    [],
    returnPhotos:    [],
    adminNotes:      raw.adminNotes ?? undefined,
    rejectionReason: undefined,
    refundCalculation: undefined,
    resolvedAt:      raw.processedAt ?? undefined,
  };
}

// ── API functions ─────────────────────────────────────────────────────────────
export interface QueueStats {
  pendingReviews:            number;
  urgentExpiringSoon:        number;
  totalRefundsThisMonth:     number;
  totalRefundValueThisMonth: number;
}

export async function getQueueStats(): Promise<QueueStats> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.query({ query: GET_RETURN_REQUEST_STATS }) as any;
  const s = data.returnRequestStats ?? {};
  return {
    pendingReviews:            s.pendingReviews            ?? 0,
    urgentExpiringSoon:        s.urgentExpiringSoon        ?? 0,
    totalRefundsThisMonth:     s.totalRefundsThisMonth     ?? 0,
    totalRefundValueThisMonth: s.totalRefundValueThisMonth ?? 0,
  };
}

export async function getReturnRequests(status?: string): Promise<ReturnRequest[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.query({
    query: GET_RETURN_REQUESTS,
    variables: status ? { status } : {},
  }) as any;
  return (data.returnRequests ?? []).map(adaptReturnRequest);
}

export async function getReturnRequestById(id: string): Promise<ReturnRequest> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.query({ query: GET_RETURN_REQUEST, variables: { id } }) as any;
  return adaptReturnRequest(data.returnRequest);
}

export interface SubmitReturnPayload {
  policyId:       string;
  customerReason: string;
  returnOdometer: number;
  photoUrls?:     string[];
}

export async function submitReturnRequest(
  payload: SubmitReturnPayload,
): Promise<{ message: string; requestId: string }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.mutate({
    mutation: SUBMIT_RETURN_REQUEST,
    variables: {
      input: {
        policyId:      payload.policyId,
        customerReason: payload.customerReason,
        returnOdometer: payload.returnOdometer,
        photoUrls:      payload.photoUrls ?? [],
      },
    },
  }) as any;
  const result = data.submitReturnRequest ?? {};
  return {
    message:   result.message   ?? 'Return request submitted',
    requestId: String(result.requestId ?? ''),
  };
}

export async function recordDecision(
  id: string,
  status: 'APPROVED' | 'REJECTED',
  adminNotes?: string,
): Promise<{ message: string }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.mutate({
    mutation: RECORD_DECISION,
    variables: { id, status, adminNotes },
  }) as any;
  return { message: data.recordDecision?.message ?? 'Decision recorded' };
}

export async function getReturnHistories(): Promise<ReturnHistory[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.query({ query: GET_RETURN_HISTORIES }) as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.returnHistories ?? []).map((item: any): ReturnHistory => ({
    historyId:       item.historyId,
    userId:          item.userId,
    policyId:        item.policyId,
    carVin:          item.carVin,
    customerReason:  item.customerReason,
    currentOdometer: item.currentOdometer,
    status:          item.status,
    createdAt:       item.createdAt,
    requestId:       item.requestId,
  }));
}

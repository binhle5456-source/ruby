/**
 * policyApi.ts
 * Policy calls — queries the be-ruby GraphQL endpoint.
 * be-ruby proxies Spring Boot (main.policies) via GraphQL resolvers.
 */
import { gql } from '@apollo/client';
import apolloClient from './apolloClient';
import type { Policy, PolicyStatus } from '../types/policy';
import type { InsuranceTier } from '../types/insurance';
import { getVehicleById, getPackagesForVehicle } from './vehicleApi';

// ── GraphQL documents ─────────────────────────────────────────────────────────
const POLICY_FIELDS = gql`
  fragment PolicyFields on Policy {
    id userId vehicleId packageId status
    coverageStartDate coverageEndDate totalAmountPaid
  }
`;

const GET_POLICIES = gql`
  ${POLICY_FIELDS}
  query GetPolicies($userId: ID) {
    policies(userId: $userId) { ...PolicyFields }
  }
`;

const GET_POLICY = gql`
  ${POLICY_FIELDS}
  query GetPolicy($id: ID!) {
    policy(id: $id) { ...PolicyFields }
  }
`;

const CREATE_POLICY = gql`
  ${POLICY_FIELDS}
  mutation CreatePolicy($input: CreatePolicyInput!) {
    createPolicy(input: $input) { ...PolicyFields }
  }
`;

// ── Adapter ───────────────────────────────────────────────────────────────────
// GraphQL returns camelCase field names matching the Ruby type definition.
// We still make secondary calls to enrich the policy with vehicle + package data
// (same behaviour as before — a future optimisation can use nested GraphQL fields).

const tierMap: Record<number, InsuranceTier> = {
  3: 'premium', 6: 'premium', 9: 'premium', 15: 'premium', 18: 'premium',
  2: 'comprehensive', 5: 'comprehensive', 8: 'comprehensive', 14: 'comprehensive', 17: 'comprehensive',
  1: 'basic', 4: 'basic', 7: 'basic', 10: 'basic', 13: 'basic', 16: 'basic',
  11: 'comprehensive',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function adaptPolicy(raw: any): Promise<Policy> {
  const statusMap: Record<string, PolicyStatus> = {
    ACTIVE: 'active', EXPIRED: 'expired', TERMINATED_BY_RETURN: 'terminated',
  };

  const carId     = String(raw.vehicleId ?? raw.vehicle_id ?? '');
  const packageId = String(raw.packageId ?? raw.package_id ?? '');
  const rawPkgId  = raw.packageId ?? raw.package_id;
  const totalPaid = parseFloat(String(raw.totalAmountPaid ?? raw.total_amount_paid ?? '0'));

  let vehicle;
  let pkg;
  try {
    if (carId) {
      vehicle = await getVehicleById(carId);
      const packages = await getPackagesForVehicle(carId);
      pkg = packages.find(p => String(p.id) === packageId) ?? packages[0];
    }
  } catch (err) {
    console.error('Failed to enrich policy with vehicle/package:', err);
  }

  const tier: InsuranceTier = (rawPkgId !== undefined && tierMap[Number(rawPkgId)]) ? tierMap[Number(rawPkgId)] : 'basic';

  return {
    id:                   String(raw.id ?? raw.policyId ?? ''),
    userId:               String(raw.userId ?? raw.user_id ?? ''),
    vehicleId:            carId,
    packageId,
    tier,
    startDate:            raw.coverageStartDate ?? raw.coverage_start_date ?? '',
    endDate:              raw.coverageEndDate   ?? raw.coverage_end_date   ?? '',
    status:               statusMap[raw.status ?? ''] ?? 'active',
    vehicleCost:          totalPaid * 0.9,
    insurancePremiumPaid: pkg?.monthlyPremium ?? 0,
    taxAmount:            totalPaid * 0.1,
    totalPaid,
    vehicle:              vehicle!,
    package:              pkg!,
    policyDocumentUrl:    '#',
  };
}

// ── API functions ─────────────────────────────────────────────────────────────
export async function getPolicies(userId?: string | number): Promise<Policy[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.query({
    query: GET_POLICIES,
    variables: userId ? { userId: String(userId) } : {},
  }) as any;
  return Promise.all((data.policies ?? []).map(adaptPolicy));
}

export async function getPolicyById(id: string): Promise<Policy> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.query({ query: GET_POLICY, variables: { id } }) as any;
  return adaptPolicy(data.policy);
}

export interface CreatePolicyPayload {
  userId:          string | number;
  carId:           string | number;
  packageId:       string | number;
  totalAmountPaid: number;
}

export async function createPolicy(
  payload: CreatePolicyPayload,
): Promise<{ message: string; data: { policy_id: string; policyNumber?: string } }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.mutate({
    mutation: CREATE_POLICY,
    variables: {
      input: {
        userId:         String(payload.userId),
        carId:          String(payload.carId),
        packageId:      String(payload.packageId),
        totalAmountPaid: payload.totalAmountPaid,
      },
    },
  }) as any;
  const inner = data.createPolicy ?? {};
  return {
    message: 'Policy created',
    data: { policy_id: String(inner.id ?? '') },
  };
}

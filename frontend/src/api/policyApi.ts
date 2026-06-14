/**
 * policyApi.ts
 * Policy calls go to be-ruby → Spring Boot (main schema).
 */
import axiosInstance from './axiosInstance';
import type { Policy, PolicyStatus } from '../types/policy';
import type { InsuranceTier } from '../types/insurance';
import { getVehicleById, getPackagesForVehicle } from './vehicleApi';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function adaptPolicy(raw: any): Promise<Policy> {
  const statusMap: Record<string, PolicyStatus> = {
    ACTIVE: 'active', EXPIRED: 'expired', TERMINATED_BY_RETURN: 'terminated',
  };
  const tierMap: Record<number, InsuranceTier> = {
    3: 'premium', 6: 'premium', 9: 'premium', 15: 'premium', 18: 'premium',
    2: 'comprehensive', 5: 'comprehensive', 8: 'comprehensive', 14: 'comprehensive', 17: 'comprehensive',
    1: 'basic', 4: 'basic', 7: 'basic', 10: 'basic', 13: 'basic', 16: 'basic',
    11: 'comprehensive',
  };

  // Attempt to fetch vehicle + package for enriched policy
  let vehicle;
  let pkg;
  try {
    vehicle = await getVehicleById(String(raw.car_id));
    const packages = await getPackagesForVehicle(String(raw.car_id));
    pkg = packages.find(p => p.id === String(raw.package_id)) ?? packages[0];
  } catch {
    // Fallback — vehicle/package not found
    vehicle = undefined as any;
    pkg = undefined as any;
  }

  const tier: InsuranceTier = tierMap[raw.package_id] ?? 'basic';

  return {
    id:                   String(raw.policy_id ?? raw.id ?? ''),
    userId:               String(raw.user_id ?? ''),
    vehicleId:            String(raw.car_id ?? ''),
    packageId:            String(raw.package_id ?? ''),
    tier,
    startDate:            raw.coverage_start_date ?? raw.start_date ?? '',
    endDate:              raw.coverage_end_date ?? raw.end_date ?? '',
    status:               statusMap[raw.status] ?? 'active',
    vehicleCost:          parseFloat(raw.total_amount_paid ?? '0') * 0.9, // approx
    insurancePremiumPaid: pkg?.monthlyPremium ?? 0,
    taxAmount:            parseFloat(raw.total_amount_paid ?? '0') * 0.1, // approx
    totalPaid:            parseFloat(raw.total_amount_paid ?? '0'),
    vehicle,
    package:              pkg,
    policyDocumentUrl:    '#',
  };
}

export async function getPolicies(userId?: string | number): Promise<Policy[]> {
  const params = userId ? { user_id: userId } : {};
  const { data } = await axiosInstance.get('/api/v1/policies', { params });
  const raw = data.data ?? data;
  const list = Array.isArray(raw) ? raw : [];
  return Promise.all(list.map(adaptPolicy));
}

export async function getPolicyById(id: string): Promise<Policy> {
  const { data } = await axiosInstance.get(`/api/v1/policies/${id}`);
  return adaptPolicy(data.data ?? data);
}

export interface CreatePolicyPayload {
  userId: string | number;
  carId: string | number;
  packageId: string | number;
  totalAmountPaid: number;
}

export async function createPolicy(payload: CreatePolicyPayload): Promise<{ message: string; data: { policy_id: string; policyNumber?: string } }> {
  const { data } = await axiosInstance.post('/api/v1/policies', {
    user_id:          payload.userId,
    car_id:           payload.carId,
    package_id:       payload.packageId,
    total_amount_paid: payload.totalAmountPaid,
  });
  // Spring Boot now returns ApiResponse<PolicyDto> — normalise to a consistent shape
  const inner = data.data ?? data;
  return {
    message: data.message ?? 'Policy created',
    data: {
      policy_id: String(inner.policy_id ?? inner.policyId ?? inner.id ?? ''),
      policyNumber: inner.policy_number ?? inner.policyNumber,
    },
  };
}


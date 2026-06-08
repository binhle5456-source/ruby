/**
 * vehicleApi.ts
 * All vehicle + insurance package calls go to be-ruby (port 3000),
 * which proxies to Spring Boot for main-schema data.
 *
 * Spring Boot returns snake_case; this layer adapts to the frontend Vehicle/InsurancePackage types.
 */
import axiosInstance from './axiosInstance';
import type { Vehicle, RiskLevel, VehicleStatus, EngineCondition } from '../types/vehicle';
import type { InsurancePackage, InsuranceTier } from '../types/insurance';

// ── Adapter: Spring Boot → frontend Vehicle ──────────────────────────────────
// Spring Boot shape: { car_id, vin, make, model, manufacture_year, odometer_reading,
//                      base_price, risk_level, thumbnail_url, ... }
// Frontend shape:   { id, vin, make, model, year, odometer, salePrice, riskLevel, ... }

const VEHICLE_IMAGES: Record<string, string[]> = {
  '1HGBH41JXMN109186': [
    'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=1200&q=80',
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1200&q=80',
    'https://images.unsplash.com/photo-1503736334544-29f27754b43a?w=1200&q=80',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=80',
  ],
  '2T1BURHE0JC026868': [
    'https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=1200&q=80',
    'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200&q=80',
    'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1200&q=80',
    'https://images.unsplash.com/photo-1542362567-b07e54358753?w=1200&q=80',
  ],
  '3VWF17AT5FM010981': [
    'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1200&q=80',
    'https://images.unsplash.com/photo-1503736334544-29f27754b43a?w=1200&q=80',
    'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1200&q=80',
    'https://images.unsplash.com/photo-1506542917970-b07d758b8e5b?w=1200&q=80',
  ],
  '5XXGN4A79FG437669': [
    'https://images.unsplash.com/photo-1581650107963-3e8c1f48241b?w=1200&q=80',
    'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=1200&q=80',
    'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=1200&q=80',
    'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&q=80',
  ],
  '7FARBH41JXMN109ZZ': [
    'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=1200&q=80',
    'https://images.unsplash.com/photo-1617814076668-67dba1f6b4ea?w=1200&q=80',
    'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=1200&q=80',
    'https://images.unsplash.com/photo-1502877338535-766e1452684a?w=1200&q=80',
  ],
  '9BWZZZ377VT004251': [
    'https://images.unsplash.com/photo-1546614042-7df3c24c9e5d?w=1200&q=80',
    'https://images.unsplash.com/photo-1502877338535-766e1452684a?w=1200&q=80',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=80',
    'https://images.unsplash.com/photo-1542362567-b07e54358753?w=1200&q=80',
  ],
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptVehicle(raw: any): Vehicle {
  const riskMap: Record<string, RiskLevel> = { LOW: 'low', MEDIUM: 'medium', HIGH: 'high' };
  const statusMap: Record<string, VehicleStatus> = {
    AVAILABLE: 'available', SOLD: 'sold', PENDING_RETURN: 'pending_return',
  };
  const vin = raw.vin ?? '';
  return {
    id:               String(raw.carId ?? raw.car_id ?? raw.id ?? ''),
    vin,
    make:             raw.make ?? '',
    model:            raw.model ?? '',
    year:             raw.manufactureYear ?? raw.manufacture_year ?? raw.year ?? 0,
    odometer:         raw.odometerReading ?? raw.odometer_reading ?? raw.odometer ?? 0,
    engineCondition:  (raw.engineCondition ?? raw.engine_condition ?? 'good') as EngineCondition,
    costPrice:        parseFloat(raw.basePrice ?? raw.base_price ?? '0') * 0.78, // approx cost
    salePrice:        parseFloat(raw.basePrice ?? raw.base_price ?? '0'),
    status:           statusMap[raw.status] ?? 'available',
    riskLevel:        riskMap[raw.riskLevel ?? raw.risk_level ?? 'LOW'] ?? 'low',
    thumbnailUrl:     raw.thumbnailUrl ?? raw.thumbnail_url ?? '',
    images:           VEHICLE_IMAGES[vin] ?? [raw.thumbnailUrl ?? raw.thumbnail_url ?? ''],
    specs: {
      transmission: raw.specs?.transmission ?? 'Automatic',
      fuelType:     raw.specs?.fuelType ?? raw.specs?.fuel_type ?? 'Petrol',
      bodyType:     raw.specs?.bodyType ?? raw.specs?.body_type ?? 'Sedan',
      color:        raw.specs?.color ?? 'White',
      seats:        raw.specs?.seats ?? 5,
      doors:        raw.specs?.doors ?? 4,
      engineSize:   raw.specs?.engineSize ?? raw.specs?.engine_size ?? '2.0L',
      horsepower:   raw.specs?.horsepower ?? 200,
    },
    description:          raw.description ?? raw.inspectionNotes ?? raw.inspection_notes ?? '',
    accidentHistoryCount: raw.accidentHistoryCount ?? raw.accident_history_count ?? 0,
    hasFloodDamage:       raw.hasFloodDamage ?? raw.has_flood_damage ?? false,
    inspectionNotes:      raw.inspectionNotes ?? raw.inspection_notes ?? '',
    serviceHistory:       raw.serviceHistory ?? raw.service_history ?? [],
    createdAt:            raw.createdAt ?? raw.created_at ?? '',
    updatedAt:            raw.updatedAt ?? raw.updated_at ?? '',
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptPackage(raw: any, vehicleId: string): InsurancePackage {
  const tierMap: Record<string, InsuranceTier> = {
    BASIC: 'basic', COMPREHENSIVE: 'comprehensive', PREMIUM: 'premium',
  };
  const tier = tierMap[raw.tier ?? 'BASIC'] ?? 'basic';
  const featureMap: Record<InsuranceTier, string[]> = {
    basic: ['Third-party liability up to $50,000', 'Property damage coverage', '24/7 roadside assistance', 'Emergency towing (up to 50km)'],
    comprehensive: ['All Basic features', 'Own collision damage', 'Theft & vandalism', 'Natural disaster coverage', 'Windscreen replacement'],
    premium: ['All Comprehensive features', 'Mechanical breakdown insurance', 'Hire car while in repair', 'Gap insurance', '7-Day Money-Back Return Policy', 'Priority claims processing'],
  };
  return {
    id:                 String(raw.packageId ?? raw.package_id ?? raw.id ?? ''),
    vehicleId,
    tier,
    monthlyPremium:     parseFloat(raw.premiumPrice ?? raw.premium_price ?? '0'),
    coverageLimit:      parseFloat(raw.coverageLimit ?? raw.coverage_limit ?? '0'),
    includesReturnPolicy: raw.hasReturnPolicyBenefit ?? raw.has_return_policy_benefit ?? false,
    returnWindowDays:   raw.allowedReturnDays ?? raw.allowed_return_days ?? 0,
    returnMileageLimit: raw.allowedReturnMaxKm ?? raw.allowed_return_max_km ?? 0,
    features:           raw.features ?? featureMap[tier] ?? [],
    isEnabled:          raw.isActive ?? raw.is_active ?? true,
  };
}

// ── API functions ─────────────────────────────────────────────────────────────

export async function getVehicles(): Promise<Vehicle[]> {
  const { data } = await axiosInstance.get('/api/v1/vehicles');
  const raw = data.data ?? data;
   return (Array.isArray(raw) ? raw : []).map(adaptVehicle);
}

export async function getVehicleById(id: string): Promise<Vehicle> {
  const { data } = await axiosInstance.get(`/api/v1/vehicles/${id}`);
  return adaptVehicle(data.data ?? data);
}

export async function getPackagesForVehicle(vehicleId: string): Promise<InsurancePackage[]> {
  const { data } = await axiosInstance.get(`/api/v1/vehicles/${vehicleId}/packages`);
  const raw = data.data ?? data;
  return (Array.isArray(raw) ? raw : []).map((p: unknown) => adaptPackage(p, vehicleId));
}

export interface CreateVehiclePayload {
  vin: string;
  make: string;
  model: string;
  year: number;
  odometer: number;
  salePrice: number;
  accidentHistoryCount?: number;
  hasFloodDamage?: boolean;
  inspectionNotes?: string;
  status?: string;
}

export async function createVehicle(payload: CreateVehiclePayload): Promise<Vehicle> {
  const { data } = await axiosInstance.post('/api/v1/vehicles', {
    vehicle: {
      vin:                    payload.vin,
      make:                   payload.make,
      model:                  payload.model,
      year:                   payload.year,
      odometer:               payload.odometer,
      sale_price:             payload.salePrice,
      accident_history_count: payload.accidentHistoryCount ?? 0,
      has_flood_damage:       payload.hasFloodDamage ?? false,
      inspection_notes:       payload.inspectionNotes,
      status:                 payload.status ?? 'AVAILABLE',
    },
  });
  // Spring Boot returns ApiResponse<VehicleDto> → ruby passes it through
  return adaptVehicle(data.data ?? data);
}

/**
 * vehicleApi.ts
 * Vehicles and insurance packages — queries the be-ruby GraphQL endpoint.
 * be-ruby proxies Spring Boot (main.cars + main.insurance_packages) and
 * transforms the data via GraphQL resolvers.
 */
import { gql } from '@apollo/client';
import apolloClient from './apolloClient';
import type { Vehicle, RiskLevel, VehicleStatus, EngineCondition } from '../types/vehicle';
import type { InsurancePackage, InsuranceTier } from '../types/insurance';

// ── Static image mapping (unchanged) ─────────────────────────────────────────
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

// ── GraphQL fragments ─────────────────────────────────────────────────────────
const VEHICLE_FIELDS = gql`
  fragment VehicleFields on Vehicle {
    id vin make model year odometer salePrice status riskLevel
    thumbnailUrl engineCondition accidentHistoryCount hasFloodDamage inspectionNotes
  }
`;

const PACKAGE_FIELDS = gql`
  fragment PackageFields on InsurancePackage {
    id vehicleId tier monthlyPremium coverageLimit
    includesReturnPolicy returnWindowDays returnMileageLimit isEnabled
  }
`;

// ── Queries ───────────────────────────────────────────────────────────────────
const GET_VEHICLES = gql`
  ${VEHICLE_FIELDS}
  query GetVehicles($status: String) {
    vehicles(status: $status) { ...VehicleFields }
  }
`;

const GET_VEHICLE = gql`
  ${VEHICLE_FIELDS}
  query GetVehicle($id: ID!) {
    vehicle(id: $id) { ...VehicleFields }
  }
`;

const GET_VEHICLE_PACKAGES = gql`
  ${PACKAGE_FIELDS}
  query GetVehiclePackages($vehicleId: ID!) {
    vehiclePackages(vehicleId: $vehicleId) { ...PackageFields }
  }
`;

const CREATE_VEHICLE = gql`
  ${VEHICLE_FIELDS}
  mutation CreateVehicle($input: CreateVehicleInput!) {
    createVehicle(input: $input) { ...VehicleFields }
  }
`;

// ── Adapters ──────────────────────────────────────────────────────────────────
// GraphQL returns camelCase field names matching the Ruby field definitions.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptVehicle(raw: any): Vehicle {
  const riskMap: Record<string, RiskLevel>   = { LOW: 'low', MEDIUM: 'medium', HIGH: 'high' };
  const statusMap: Record<string, VehicleStatus> = {
    AVAILABLE: 'available', SOLD: 'sold', PENDING_RETURN: 'pending_return', DRAFT: 'draft',
  };
  const vin = raw.vin ?? '';
  const salePrice = parseFloat(String(raw.salePrice ?? '0'));
  return {
    id:                   String(raw.id ?? ''),
    vin,
    make:                 raw.make ?? '',
    model:                raw.model ?? '',
    year:                 raw.year ?? 0,
    odometer:             raw.odometer ?? 0,
    engineCondition:      (raw.engineCondition ?? 'good') as EngineCondition,
    costPrice:            salePrice * 0.78,
    salePrice,
    status:               statusMap[raw.status ?? ''] ?? 'available',
    riskLevel:            riskMap[raw.riskLevel ?? 'LOW'] ?? 'low',
    thumbnailUrl:         raw.thumbnailUrl ?? '',
    images:               VEHICLE_IMAGES[vin] ?? [raw.thumbnailUrl ?? ''],
    specs: {
      transmission: 'Automatic',
      fuelType:     'Petrol',
      bodyType:     'Sedan',
      color:        'White',
      seats:        5,
      doors:        4,
      engineSize:   '2.0L',
      horsepower:   200,
    },
    description:          raw.inspectionNotes ?? '',
    accidentHistoryCount: raw.accidentHistoryCount ?? 0,
    hasFloodDamage:       raw.hasFloodDamage ?? false,
    inspectionNotes:      raw.inspectionNotes ?? '',
    serviceHistory:       [],
    createdAt:            '',
    updatedAt:            '',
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
    id:                   String(raw.id ?? ''),
    vehicleId:            vehicleId || String(raw.vehicleId ?? ''),
    tier,
    monthlyPremium:       parseFloat(String(raw.monthlyPremium ?? '0')),
    coverageLimit:        parseFloat(String(raw.coverageLimit ?? '0')),
    includesReturnPolicy: raw.includesReturnPolicy ?? false,
    returnWindowDays:     raw.returnWindowDays ?? 0,
    returnMileageLimit:   raw.returnMileageLimit ?? 0,
    features:             featureMap[tier] ?? [],
    isEnabled:            raw.isEnabled ?? true,
  };
}

// ── API functions (same signatures as before — only transport changed) ─────────
export async function getVehicles(status?: string): Promise<Vehicle[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.query({ query: GET_VEHICLES, variables: status ? { status } : {} }) as any;
  return (data.vehicles ?? []).map(adaptVehicle);
}

export async function getVehicleById(id: string): Promise<Vehicle> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.query({ query: GET_VEHICLE, variables: { id } }) as any;
  return adaptVehicle(data.vehicle);
}

export async function getPackagesForVehicle(vehicleId: string): Promise<InsurancePackage[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.query({ query: GET_VEHICLE_PACKAGES, variables: { vehicleId } }) as any;
  return (data.vehiclePackages ?? []).map((p: unknown) => adaptPackage(p, vehicleId));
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await apolloClient.mutate({
    mutation: CREATE_VEHICLE,
    variables: {
      input: {
        vin:                  payload.vin,
        make:                 payload.make,
        model:                payload.model,
        year:                 payload.year,
        odometer:             payload.odometer,
        salePrice:            payload.salePrice,
        accidentHistoryCount: payload.accidentHistoryCount ?? 0,
        hasFloodDamage:       payload.hasFloodDamage ?? false,
        inspectionNotes:      payload.inspectionNotes,
        status:               payload.status ?? 'AVAILABLE',
      },
    },
  }) as any;
  return adaptVehicle(data.createVehicle);
}

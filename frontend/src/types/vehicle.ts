export type RiskLevel = 'low' | 'medium' | 'high';
export type VehicleStatus = 'available' | 'sold' | 'pending_return' | 'draft';
export type EngineCondition = 'excellent' | 'good' | 'fair' | 'poor';

export interface ServiceRecord {
  date: string;
  description: string;
  mileageAtService: number;
}

export interface VehicleSpec {
  transmission: string;
  fuelType: string;
  bodyType: string;
  color: string;
  seats: number;
  doors: number;
  engineSize: string;
  horsepower: number;
}

export interface Vehicle {
  id: string;
  vin: string;
  make: string;
  model: string;
  year: number;
  odometer: number;
  engineCondition: EngineCondition;
  costPrice: number;
  salePrice: number;
  status: VehicleStatus;
  riskLevel: RiskLevel;
  images: string[];
  thumbnailUrl: string;
  serviceHistory: ServiceRecord[];
  specs: VehicleSpec;
  description: string;
  accidentHistoryCount: number;
  hasFloodDamage: boolean;
  inspectionNotes: string;
  createdAt: string;
  updatedAt: string;
}

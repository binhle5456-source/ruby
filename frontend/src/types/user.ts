export type UserRole = 'customer' | 'admin' | 'underwriter' | 'claims_adjuster';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  driverLicenseNumber?: string;
  driverLicenseState?: string;
  driverLicenseExpiry?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface CheckoutFormData {
  // Step 1: Personal Info
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;

  // Step 2: Driver's License
  licenseNumber: string;
  licenseState: string;
  licenseExpiry: string;
  licenseImageFile?: File | null;

  // Step 3: Payment
  cardNumber: string;
  cardHolder: string;
  expiryDate: string;
  cvv: string;
}

# InsureDrive – Two Portal UI Build

## Overview

Building two full-featured UIs inside the existing Vite + React + TypeScript + MUI project:
- **Customer Portal** (`app.insuredrive.com`) — 4 screens for used car buyers
- **Admin Dashboard** (`admin.insuredrive.com`) — 3 screens for showroom managers, underwriters, and claims adjusters

Both portals will use **mock data** with **typed TypeScript interfaces**, fully ready to be swapped out for real API calls later.

---

## Architecture & Routing

Since we have one Vite/React app, we'll use in-app routing with a **portal switcher** (a top-level toggle to flip between "Customer Portal" and "Admin Dashboard") using `react-router-dom`.

> [!IMPORTANT]
> We need to install `react-router-dom`. The existing project only has MUI + axios but no router.

### Install Required Package
```
npm install react-router-dom @types/react-dom
```

---

## Proposed File Structure

```
src/
├── types/                      ← TypeScript interfaces (NEW)
│   ├── vehicle.ts
│   ├── insurance.ts
│   ├── policy.ts
│   ├── return-request.ts
│   └── user.ts
├── mock/                       ← Mock data (NEW)
│   ├── vehicles.ts
│   ├── policies.ts
│   └── return-requests.ts
├── theme.ts                    ← Updated with InsureDrive brand colors
├── App.tsx                     ← Updated: routing + portal switcher
│
├── customer/                   ← Customer Portal (NEW)
│   ├── pages/
│   │   ├── InventoryCatalog.tsx      ← Screen 1
│   │   ├── VehicleDetailPage.tsx     ← Screen 2
│   │   ├── Checkout.tsx              ← Screen 3
│   │   └── PolicyDashboard.tsx       ← Screen 4
│   └── components/
│       ├── VehicleCard.tsx
│       ├── InsuranceSelector.tsx
│       ├── StepProgressBar.tsx
│       ├── CountdownBanner.tsx
│       ├── ReturnWizardModal.tsx
│       └── StatusTracker.tsx
│
└── admin/                      ← Admin Dashboard (NEW)
    ├── pages/
    │   ├── VehicleIntake.tsx         ← Screen 1
    │   ├── ClaimsQueue.tsx           ← Screen 2
    │   └── ReturnAudit.tsx           ← Screen 3
    └── components/
        ├── RiskBadge.tsx
        ├── PackageToggleConfigurator.tsx
        ├── KpiCard.tsx
        ├── ClaimsTable.tsx
        ├── PhotoComparison.tsx
        └── AuditSidebar.tsx
```

---

## Type Definitions

### `types/vehicle.ts`
```ts
type RiskLevel = 'low' | 'medium' | 'high'
type VehicleStatus = 'available' | 'sold' | 'pending_return' | 'draft'
type EngineCondition = 'excellent' | 'good' | 'fair' | 'poor'

interface Vehicle {
  id: string
  vin: string
  make: string
  model: string
  year: number
  odometer: number
  engineCondition: EngineCondition
  costPrice: number
  salePrice: number
  status: VehicleStatus
  riskLevel: RiskLevel
  images: string[]
  serviceHistory: ServiceRecord[]
  createdAt: string
}

interface ServiceRecord {
  date: string
  description: string
  mileageAtService: number
}
```

### `types/insurance.ts`
```ts
type InsuranceTier = 'basic' | 'comprehensive' | 'premium'

interface InsurancePackage {
  id: string
  vehicleId: string
  tier: InsuranceTier
  monthlyPremium: number
  coverageLimit: number
  includesReturnPolicy: boolean
  returnWindowDays: number
  returnMileageLimit: number
  features: string[]
  isEnabled: boolean
}
```

### `types/policy.ts`
```ts
type PolicyStatus = 'active' | 'terminated' | 'expired'

interface Policy {
  id: string
  userId: string
  vehicleId: string
  packageId: string
  tier: InsuranceTier
  startDate: string
  endDate: string
  status: PolicyStatus
  totalPaid: number
  vehicle: Vehicle
  package: InsurancePackage
}
```

### `types/return-request.ts`
```ts
type ReturnStatus = 'submitted' | 'under_review' | 'approved' | 'rejected'
type ReturnReason = 'mechanical_issue' | 'change_of_mind' | 'performance_issues' | 'misrepresentation' | 'other'

interface ReturnRequest {
  id: string
  policyId: string
  userId: string
  vehicleId: string
  reason: ReturnReason
  comments: string
  returnOdometer: number
  submittedAt: string
  status: ReturnStatus
  intakePhotos: string[]    // 4 photos from admin intake
  returnPhotos: string[]    // 4 photos from customer upload
  adminNotes?: string
  refundAmount?: number
  urgencyScore: number      // for queue sorting
}
```

### `types/user.ts`
```ts
type UserRole = 'customer' | 'admin' | 'underwriter'

interface User {
  id: string
  name: string
  email: string
  role: UserRole
  driverLicenseNumber?: string
  phone?: string
}
```

---

## Screen-by-Screen Summary

### Customer Portal

| Screen | Key Components |
|--------|---------------|
| **1. Inventory Catalog** | Search sidebar, vehicle grid cards, trust badges |
| **2. Vehicle Detail Page** | Image carousel, tabbed specs, insurance 3-col selector |
| **3. Checkout Wizard** | 4-step progress bar, DL upload, sticky order summary, success confetti |
| **4. Policy Dashboard** | Countdown banner, conditional Return CTA, return wizard modal, status tracker |

### Admin Dashboard

| Screen | Key Components |
|--------|---------------|
| **1. Vehicle Intake** | Registration form with real-time risk preview, package toggles, publish control |
| **2. Claims Queue** | KPI cards, sortable data table with urgency weighting |
| **3. Return Audit** | Side-by-side photo grid, odometer comparison, approve/reject drawers |

---

## Design System

### Customer Portal
- **Colors**: Deep navy `#0A1628` primary, vibrant teal `#00D4AA` accent, white cards
- **Feel**: Clean, trustworthy, e-commerce (think CarGurus meets Apple)
- **Typography**: Inter (Google Fonts)
- **Highlights**: Glassmorphic cards, smooth hover lifts, green "Insured" badges

### Admin Dashboard  
- **Colors**: Dark slate `#0F172A` sidebar, neutral greys, red/amber/green for status
- **Feel**: Data-dense, professional SaaS (think Linear or Retool)
- **Typography**: Inter
- **Highlights**: Compact tables, status chips, risk color coding

---

## Open Questions

> [!IMPORTANT]
> **Single App or Split Apps?** Should both portals live under one React app with a nav switcher (easiest), or do you want separate builds/entry points? **Recommendation: single app with route-based switching** (e.g., `/customer/*` and `/admin/*`).

> [!NOTE]
> **react-router-dom** is not currently in your dependencies. I will install it as part of this implementation.

---

## Verification Plan

- Vite dev server compiles with no TypeScript errors
- All 7 screens are navigable
- Mock data populates all UI states correctly (including edge cases: expired return window, high-risk vehicle)
- No API calls made — all data sourced from `src/mock/`

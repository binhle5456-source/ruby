import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Customer Portal
import InventoryCatalog from './customer/pages/InventoryCatalog';
import VehicleDetailPage from './customer/pages/VehicleDetailPage';
import Checkout from './customer/pages/Checkout';
import PolicyDashboard from './customer/pages/PolicyDashboard';

// Admin Dashboard
import VehicleIntakeListPage from './admin/pages/VehicleIntakeListPage';
import ClaimsQueue from './admin/pages/ClaimsQueue';
import ReturnAudit from './admin/pages/ReturnAudit';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Root redirect */}
        <Route path="/" element={<Navigate to="/customer" replace />} />

        {/* ── Customer Portal ──────────────────────────── */}
        <Route path="/customer" element={<InventoryCatalog />} />
        <Route path="/customer/vehicle/:id" element={<VehicleDetailPage />} />
        <Route path="/customer/checkout/:id" element={<Checkout />} />
        <Route path="/customer/policy" element={<PolicyDashboard />} />

        {/* ── Admin Dashboard ──────────────────────────── */}
        <Route path="/admin" element={<VehicleIntakeListPage />} />
        <Route path="/admin/claims" element={<ClaimsQueue />} />
        <Route path="/admin/audit" element={<ReturnAudit />} />
        <Route path="/admin/audit/:id" element={<ReturnAudit />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/customer" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Container, Grid, Typography, Button, Paper, Chip,
  Tooltip, Divider, Alert, List, ListItem, ListItemIcon, ListItemText
} from '@mui/material';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import DownloadIcon from '@mui/icons-material/Download';
import UndoIcon from '@mui/icons-material/Undo';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ShieldIcon from '@mui/icons-material/Shield';
import SpeedIcon from '@mui/icons-material/Speed';
import PolicyIcon from '@mui/icons-material/Policy';
import CountdownBanner from '../components/CountdownBanner';
import ReturnWizardModal from '../components/ReturnWizardModal';
import StatusTracker from '../components/StatusTracker';
import CustomerLayout from '../components/CustomerLayout';
import { MOCK_ACTIVE_POLICY, MOCK_EXPIRED_POLICY, isReturnEligible, getDaysRemainingInReturnWindow } from '../../mock/policies';
import { MOCK_RETURN_REQUESTS } from '../../mock/return-requests';
import type { Policy } from '../../types/policy';

export default function PolicyDashboard() {
  const navigate = useNavigate();
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [activeView, setActiveView] = useState<'premium' | 'comprehensive'>('premium');

  const policy = activeView === 'premium' ? MOCK_ACTIVE_POLICY : MOCK_EXPIRED_POLICY;
  const eligible = isReturnEligible(policy);
  const daysLeft = getDaysRemainingInReturnWindow(policy);

  // Find any return request for this policy
  const existingReturn = MOCK_RETURN_REQUESTS.find(r => r.policyId === policy.id || r.userId === 'usr-001');

  const tierColors: Record<string, string> = { premium: '#00C896', comprehensive: '#3B82F6', basic: '#64748B' };
  const tierColor = tierColors[policy.tier] || '#64748B';

  return (
    <CustomerLayout>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" fontWeight={800}>My Active Policy</Typography>
            <Typography color="text.secondary">Manage your vehicle and insurance coverage</Typography>
          </Box>

          {/* Demo switcher */}
          <Box sx={{ display: 'flex', gap: 1, p: 0.5, bgcolor: '#F1F5F9', borderRadius: '10px' }}>
            {(['premium', 'comprehensive'] as const).map(v => (
              <Button
                key={v}
                size="small"
                onClick={() => setActiveView(v)}
                sx={{
                  borderRadius: '8px',
                  bgcolor: activeView === v ? '#FFF' : 'transparent',
                  boxShadow: activeView === v ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
                  color: activeView === v ? '#0A1628' : '#94A3B8',
                  fontWeight: 600, px: 2,
                  '&:hover': { bgcolor: activeView === v ? '#FFF' : 'rgba(0,0,0,0.04)' },
                }}
              >
                {v.charAt(0).toUpperCase() + v.slice(1)} Plan Demo
              </Button>
            ))}
          </Box>
        </Box>

        <Grid container spacing={3}>
          {/* Left column */}
          <Grid size={{ xs: 12, md: 8 }}>
            {/* Vehicle Hero */}
            <Paper sx={{ borderRadius: '20px', overflow: 'hidden', mb: 3 }}>
              <Box sx={{ position: 'relative' }}>
                <Box
                  component="img"
                  src={policy.vehicle.thumbnailUrl}
                  alt={policy.vehicle.model}
                  sx={{ width: '100%', height: 220, objectFit: 'cover', display: 'block' }}
                />
                <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(10,22,40,0.8) 0%, transparent 60%)' }} />
                <Box sx={{ position: 'absolute', bottom: 16, left: 20, right: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <Box>
                    <Typography variant="h5" fontWeight={800} sx={{ color: '#FFF' }}>
                      {policy.vehicle.year} {policy.vehicle.make} {policy.vehicle.model}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.75)' }}>
                      VIN: {policy.vehicle.vin}
                    </Typography>
                  </Box>
                  <Chip
                    label={`${policy.tier.charAt(0).toUpperCase() + policy.tier.slice(1)} Plan`}
                    sx={{ bgcolor: tierColor, color: '#fff', fontWeight: 700 }}
                  />
                </Box>
              </Box>

              <Box sx={{ p: 3 }}>
                <Grid container spacing={2}>
                  {[
                    { icon: <SpeedIcon />, label: 'Odometer', value: `${policy.vehicle.odometer.toLocaleString()} km` },
                    { icon: <PolicyIcon />, label: 'Policy ID', value: policy.id },
                    { icon: <ShieldIcon />, label: 'Coverage', value: `$${policy.package.coverageLimit.toLocaleString()}` },
                    { icon: <CheckCircleIcon />, label: 'Status', value: policy.status.toUpperCase() },
                  ].map(({ icon, label, value }) => (
                    <Grid key={label} size={{ xs: 6, sm: 3 }}>
                      <Box sx={{ textAlign: 'center', p: 1.5, bgcolor: '#F8FAFC', borderRadius: '12px' }}>
                        <Box sx={{ color: '#64748B', display: 'flex', justifyContent: 'center', mb: 0.5 }}>{icon}</Box>
                        <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
                        <Typography variant="body2" fontWeight={700} sx={{ fontSize: '0.8rem' }}>{value}</Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>

                <Box sx={{ display: 'flex', gap: 1.5, mt: 2.5, flexWrap: 'wrap' }}>
                  <Button variant="outlined" startIcon={<DownloadIcon />} size="small" sx={{ borderRadius: '10px' }}>
                    Insurance Policy (PDF)
                  </Button>
                  <Button variant="outlined" startIcon={<DirectionsCarIcon />} size="small" sx={{ borderRadius: '10px' }}>
                    Bill of Sale (PDF)
                  </Button>
                </Box>
              </Box>
            </Paper>

            {/* Countdown Banner (premium only) */}
            {policy.tier === 'premium' && daysLeft > 0 && (
              <Box sx={{ mb: 3 }}>
                <CountdownBanner policy={policy} />
              </Box>
            )}

            {/* Expired window notice */}
            {policy.tier !== 'premium' && (
              <Alert severity="info" sx={{ borderRadius: '14px', mb: 3 }}>
                <strong>Comprehensive Plan.</strong> This plan does not include the 7-Day Money-Back Return Policy.
                Upgrade to Premium on your next purchase to unlock return eligibility.
              </Alert>
            )}

            {/* Return CTA */}
            <Paper sx={{ p: 3, borderRadius: '16px', mb: 3 }}>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Vehicle Return</Typography>

              {eligible ? (
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    You are within your 7-day risk-free return window. If you're unsatisfied,
                    you can initiate a return request now.
                  </Typography>
                  <Button
                    variant="contained" color="secondary"
                    startIcon={<UndoIcon />}
                    onClick={() => setReturnModalOpen(true)}
                    sx={{ fontWeight: 700, color: '#0A1628', borderRadius: '10px' }}
                  >
                    Initiate Return Request
                  </Button>
                </Box>
              ) : (
                <Box>
                  <Tooltip
                    title={
                      policy.tier !== 'premium'
                        ? 'Return policy requires the Premium insurance tier.'
                        : daysLeft === 0
                        ? 'Your 7-day return window has expired.'
                        : 'Mileage limit exceeded for return eligibility.'
                    }
                    placement="top"
                  >
                    <span>
                      <Button
                        variant="outlined" disabled startIcon={<BlockIcon />}
                        sx={{ borderRadius: '10px', pointerEvents: 'none' }}
                      >
                        Return Vehicle
                      </Button>
                    </span>
                  </Tooltip>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                    {policy.tier !== 'premium'
                      ? '⚠️ Return policy is only available with the Premium insurance tier.'
                      : daysLeft === 0
                      ? '⚠️ Your 7-day return window has expired.'
                      : '⚠️ Mileage limit exceeded — return no longer eligible.'}
                  </Typography>
                </Box>
              )}
            </Paper>

            {/* Status Tracker (if return exists) */}
            {existingReturn && (
              <Paper sx={{ p: 3, borderRadius: '16px' }}>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 0.5 }}>Return Request Status</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2.5 }}>
                  Ref: {existingReturn.id} · {existingReturn.vehicleLabel}
                </Typography>
                <StatusTracker status={existingReturn.status} />
                {existingReturn.status === 'approved' && (
                  <Alert severity="success" sx={{ mt: 2, borderRadius: '10px' }}>
                    Your return has been approved! Refund of <strong>${existingReturn.refundCalculation?.totalRefund.toLocaleString()}</strong> will be processed within 5–7 business days.
                  </Alert>
                )}
                {existingReturn.status === 'rejected' && (
                  <Alert severity="error" sx={{ mt: 2, borderRadius: '10px' }}>
                    Your return request was declined. Reason: {existingReturn.rejectionReason || 'Policy conditions not met.'}
                  </Alert>
                )}
              </Paper>
            )}
          </Grid>

          {/* Right sidebar */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Paper sx={{ p: 3, borderRadius: '16px', mb: 3 }}>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Coverage Details</Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="body2" color="text.secondary">Plan</Typography>
                <Chip label={policy.tier} size="small" sx={{ bgcolor: `${tierColor}15`, color: tierColor, fontWeight: 700 }} />
              </Box>
              <Divider sx={{ my: 1.5 }} />
              <List dense disablePadding>
                {policy.package.features.map((f, i) => (
                  <ListItem key={i} disableGutters sx={{ py: 0.4 }}>
                    <ListItemIcon sx={{ minWidth: 24 }}>
                      <CheckCircleIcon sx={{ fontSize: 14, color: tierColor }} />
                    </ListItemIcon>
                    <ListItemText primary={<Typography variant="caption">{f}</Typography>} />
                  </ListItem>
                ))}
              </List>
            </Paper>

            <Paper sx={{ p: 3, borderRadius: '16px' }}>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Payment Summary</Typography>
              {[
                ['Vehicle Cost', `$${policy.vehicleCost.toLocaleString()}`],
                ['Insurance Premium', `$${policy.insurancePremiumPaid}/mo`],
                ['Tax & Fees', `$${policy.taxAmount.toLocaleString()}`],
              ].map(([l, v]) => (
                <Box key={l} sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">{l}</Typography>
                  <Typography variant="body2" fontWeight={600}>{v}</Typography>
                </Box>
              ))}
              <Divider sx={{ my: 1.5 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography fontWeight={700}>Total Paid</Typography>
                <Typography fontWeight={800} color="#0A1628">${policy.totalPaid.toLocaleString()}</Typography>
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                Policy start: {new Date(policy.startDate).toLocaleDateString()} ·
                Renews: {new Date(policy.endDate).toLocaleDateString()}
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Container>

      <ReturnWizardModal
        open={returnModalOpen}
        onClose={() => setReturnModalOpen(false)}
        policy={policy}
      />
    </CustomerLayout>
  );
}

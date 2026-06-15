import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Container, Grid, Typography, Button, Paper, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Tooltip, Divider, Alert, List, ListItem, ListItemIcon, ListItemText,
  CircularProgress, IconButton, Collapse, Badge,
} from '@mui/material';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import DownloadIcon from '@mui/icons-material/Download';
import UndoIcon from '@mui/icons-material/Undo';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ShieldIcon from '@mui/icons-material/Shield';
import SpeedIcon from '@mui/icons-material/Speed';
import PolicyIcon from '@mui/icons-material/Policy';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import VerifiedIcon from '@mui/icons-material/Verified';
import HistoryIcon from '@mui/icons-material/History';
import CountdownBanner from '../components/CountdownBanner';
import ReturnWizardModal from '../components/ReturnWizardModal';
import StatusTracker from '../components/StatusTracker';
import CustomerLayout from '../components/CustomerLayout';
import { getPolicies } from '../../api/policyApi';
import { getReturnRequests, getReturnHistories } from '../../api/returnRequestApi';
import type { Policy } from '../../types/policy';
import type { ReturnRequest, ReturnHistory } from '../../types/return-request';
import { getDaysRemainingInReturnWindow, isReturnEligible } from '../../utils/policyUtils';

// Hardcoded current user until auth is implemented
const CURRENT_USER_ID = 1;

const tierColors: Record<string, string> = {
  premium: '#00C896',
  comprehensive: '#3B82F6',
  basic: '#64748B',
};

const statusColors: Record<string, { bg: string; text: string; label: string }> = {
  active:      { bg: '#DCFCE7', text: '#16A34A', label: 'Active' },
  terminated:  { bg: '#FEE2E2', text: '#DC2626', label: 'Terminated' },
  expired:     { bg: '#FEF3C7', text: '#D97706', label: 'Expired' },
};

// ── Per-row expandable detail panel ──────────────────────────────────────────
interface PolicyRowProps {
  policy: Policy;
  existingReturn?: ReturnRequest;
  onInitiateReturn: (p: Policy) => void;
}

function PolicyRow({ policy, existingReturn, onInitiateReturn }: PolicyRowProps) {
  const [open, setOpen] = useState(false);
  const eligible = isReturnEligible(policy);
  const daysLeft = getDaysRemainingInReturnWindow(policy);
  const tierColor = tierColors[policy.tier] ?? '#64748B';
  const statusMeta = statusColors[policy.status] ?? statusColors.active;

  return (
    <>
      <TableRow
        hover
        onClick={() => setOpen(!open)}
        sx={{
          cursor: 'pointer',
          '& > *': { borderBottom: 'unset' },
          bgcolor: open ? 'rgba(0,200,150,0.04)' : 'transparent',
          transition: 'background 0.2s',
        }}
      >
        {/* Expand toggle */}
        <TableCell sx={{ width: 40, pr: 0 }}>
          <IconButton size="small" onClick={(e) => { e.stopPropagation(); setOpen(!open); }}>
            {open ? <KeyboardArrowUpIcon fontSize="small" /> : <KeyboardArrowDownIcon fontSize="small" />}
          </IconButton>
        </TableCell>

        {/* Vehicle thumbnail + label */}
        <TableCell>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            {policy.vehicle?.thumbnailUrl ? (
              <Box
                component="img"
                src={policy.vehicle.thumbnailUrl}
                alt={policy.vehicle.model}
                sx={{ width: 64, height: 44, objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }}
              />
            ) : (
              <Box sx={{ width: 64, height: 44, borderRadius: '8px', bgcolor: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <DirectionsCarIcon sx={{ color: '#94A3B8' }} />
              </Box>
            )}
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                {policy.vehicle ? `${policy.vehicle.year} ${policy.vehicle.make} ${policy.vehicle.model}` : 'Vehicle unavailable'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                VIN: {policy.vehicle?.vin ?? '—'}
              </Typography>
            </Box>
          </Box>
        </TableCell>

        {/* Policy number */}
        <TableCell>
          <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '0.78rem' }}>
            {policy.id}
          </Typography>
        </TableCell>

        {/* Tier */}
        <TableCell>
          <Chip
            label={policy.tier.charAt(0).toUpperCase() + policy.tier.slice(1)}
            size="small"
            sx={{ bgcolor: `${tierColor}18`, color: tierColor, fontWeight: 700, borderRadius: '6px' }}
          />
        </TableCell>

        {/* Status */}
        <TableCell>
          <Chip
            label={statusMeta.label}
            size="small"
            sx={{ bgcolor: statusMeta.bg, color: statusMeta.text, fontWeight: 700, borderRadius: '6px' }}
          />
        </TableCell>

        {/* Coverage period */}
        <TableCell sx={{ whiteSpace: 'nowrap' }}>
          <Typography variant="caption" color="text.secondary">
            {new Date(policy.startDate).toLocaleDateString()} →{' '}
            {new Date(policy.endDate).toLocaleDateString()}
          </Typography>
        </TableCell>

        {/* Return eligibility / action */}
        <TableCell align="right" onClick={(e) => e.stopPropagation()}>
          {existingReturn && existingReturn.status !== 'rejected' ? (
            <Chip
              label={
                existingReturn.status === 'approved'
                  ? 'Return Approved'
                  : existingReturn.status === 'under_review'
                  ? 'Under Review'
                  : 'Return Pending'
              }
              size="small"
              color={existingReturn.status === 'approved' ? 'success' : 'warning'}
              sx={{ fontWeight: 700 }}
            />
          ) : eligible ? (
            <Button
              variant="contained"
              size="small"
              startIcon={<UndoIcon />}
              onClick={() => onInitiateReturn(policy)}
              sx={{
                bgcolor: '#00C896',
                color: '#0A1628',
                fontWeight: 700,
                borderRadius: '8px',
                whiteSpace: 'nowrap',
                '&:hover': { bgcolor: '#00B085' },
              }}
            >
              Return ({daysLeft}d left)
            </Button>
          ) : (
            <Tooltip
              title={
                policy.tier !== 'premium'
                  ? 'Return policy only available with Premium tier'
                  : daysLeft === 0
                  ? '7-day return window has expired'
                  : 'Mileage limit exceeded'
              }
              placement="left"
            >
              <span>
                <Button
                  variant="outlined"
                  size="small"
                  disabled
                  startIcon={<BlockIcon />}
                  sx={{ borderRadius: '8px', pointerEvents: 'none', whiteSpace: 'nowrap' }}
                >
                  Not Eligible
                </Button>
              </span>
            </Tooltip>
          )}
        </TableCell>
      </TableRow>

      {/* ── Expanded detail row ──────────────────────────────────────────────── */}
      <TableRow>
        <TableCell colSpan={7} sx={{ py: 0, bgcolor: '#F8FAFC', borderBottom: open ? '1px solid #E2E8F0' : 'none' }}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ p: 3 }}>
              <Grid container spacing={3}>
                {/* Left: vehicle image + quick stats */}
                <Grid size={{ xs: 12, md: 5 }}>
                  {policy.vehicle?.thumbnailUrl && (
                    <Box
                      component="img"
                      src={policy.vehicle.thumbnailUrl}
                      alt={policy.vehicle.model}
                      sx={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: '14px', mb: 2 }}
                    />
                  )}
                  <Grid container spacing={1.5}>
                    {[
                      { icon: <SpeedIcon />, label: 'Odometer', value: `${(policy.vehicle?.odometer ?? 0).toLocaleString()} km` },
                      { icon: <PolicyIcon />, label: 'Policy ID', value: policy.id },
                      { icon: <ShieldIcon />, label: 'Coverage', value: policy.package ? `$${policy.package.coverageLimit.toLocaleString()}` : 'N/A' },
                      { icon: <CheckCircleIcon />, label: 'Status', value: policy.status.toUpperCase() },
                    ].map(({ icon, label, value }) => (
                      <Grid key={label} size={{ xs: 6 }}>
                        <Box sx={{ textAlign: 'center', p: 1.5, bgcolor: '#FFF', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                          <Box sx={{ color: '#64748B', display: 'flex', justifyContent: 'center', mb: 0.5 }}>{icon}</Box>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{label}</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.78rem' }}>{value}</Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                  <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                    <Button variant="outlined" startIcon={<DownloadIcon />} size="small" sx={{ borderRadius: '8px', fontSize: '0.75rem' }}>
                      Policy PDF
                    </Button>
                    <Button variant="outlined" startIcon={<DirectionsCarIcon />} size="small" sx={{ borderRadius: '8px', fontSize: '0.75rem' }}>
                      Bill of Sale
                    </Button>
                  </Box>
                </Grid>

                {/* Right: coverage + payment + countdown + return status */}
                <Grid size={{ xs: 12, md: 7 }}>
                  {/* Return window countdown */}
                  {policy.tier === 'premium' && daysLeft > 0 && (
                    <Box sx={{ mb: 2 }}>
                      <CountdownBanner policy={policy} />
                    </Box>
                  )}

                  {policy.tier !== 'premium' && (
                    <Alert severity="info" sx={{ borderRadius: '10px', mb: 2 }}>
                      <strong>No Return Policy.</strong> Upgrade to Premium to get 7-Day Money-Back.
                    </Alert>
                  )}

                  {/* Coverage details */}
                  {policy.package && (
                    <Paper sx={{ p: 2.5, borderRadius: '12px', mb: 2, border: '1px solid #E2E8F0', boxShadow: 'none' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
                        Coverage Details
                        <Chip label={policy.tier} size="small" sx={{ ml: 1, bgcolor: `${tierColor}18`, color: tierColor, fontWeight: 700 }} />
                      </Typography>
                      <List dense disablePadding>
                        {policy.package.features.map((f, i) => (
                          <ListItem key={i} disableGutters sx={{ py: 0.3 }}>
                            <ListItemIcon sx={{ minWidth: 22 }}>
                              <CheckCircleIcon sx={{ fontSize: 13, color: tierColor }} />
                            </ListItemIcon>
                            <ListItemText primary={<Typography variant="caption">{f}</Typography>} />
                          </ListItem>
                        ))}
                      </List>
                    </Paper>
                  )}

                  {/* Payment summary */}
                  <Paper sx={{ p: 2.5, borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: 'none' }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>Payment Summary</Typography>
                    {[
                      ['Vehicle Cost', `$${policy.vehicleCost.toLocaleString()}`],
                      ['Insurance Premium', `$${policy.insurancePremiumPaid}/mo`],
                      ['Tax & Fees', `$${policy.taxAmount.toLocaleString()}`],
                    ].map(([l, v]) => (
                      <Box key={l} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                        <Typography variant="caption" color="text.secondary">{l}</Typography>
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>{v}</Typography>
                      </Box>
                    ))}
                    <Divider sx={{ my: 1 }} />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>Total Paid</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 800, color: '#0A1628' }}>${policy.totalPaid.toLocaleString()}</Typography>
                    </Box>
                  </Paper>

                  {/* Existing return status */}
                  {existingReturn && (
                    <Paper sx={{ p: 2.5, borderRadius: '12px', mt: 2, border: '1px solid #E2E8F0', boxShadow: 'none' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>Return Request Status</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                        Ref: {existingReturn.id} · {existingReturn.vehicleLabel}
                      </Typography>
                      <StatusTracker status={existingReturn.status} />
                      {existingReturn.status === 'approved' && (
                        <Alert severity="success" sx={{ mt: 1.5, borderRadius: '8px' }}>
                          Refund of <strong>${existingReturn.refundCalculation?.totalRefund.toLocaleString()}</strong> will be processed within 5–7 business days.
                        </Alert>
                      )}
                    </Paper>
                  )}
                </Grid>
              </Grid>
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}

// ── Main Policy Dashboard ────────────────────────────────────────────────────
export default function PolicyDashboard() {
  const navigate = useNavigate();
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [returnRequests, setReturnRequests] = useState<ReturnRequest[]>([]);
  const [returnHistories, setReturnHistories] = useState<ReturnHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getPolicies(CURRENT_USER_ID),
      getReturnRequests(),
      getReturnHistories(),
    ])
      .then(([pols, rrs, histories]) => { setPolicies(pols); setReturnRequests(rrs); setReturnHistories(histories); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleInitiateReturn = (policy: Policy) => {
    setSelectedPolicy(policy);
    setReturnModalOpen(true);
  };

  if (loading) {
    return (
      <CustomerLayout>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
          <CircularProgress sx={{ color: '#0A1628' }} />
        </Box>
      </CustomerLayout>
    );
  }

  if (policies.length === 0) {
    return (
      <CustomerLayout>
        <Container sx={{ py: 8, textAlign: 'center' }}>
          <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
            <Box sx={{ width: 80, height: 80, borderRadius: '50%', bgcolor: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <PolicyIcon sx={{ fontSize: 40, color: '#94A3B8' }} />
            </Box>
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>No active policies found</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Browse our inventory and select a vehicle to get started.
          </Typography>
          <Button
            variant="contained"
            onClick={() => navigate('/customer')}
            sx={{ borderRadius: '10px', bgcolor: '#0A1628', '&:hover': { bgcolor: '#1E3A5F' } }}
            startIcon={<DirectionsCarIcon />}
          >
            Browse Vehicles
          </Button>
        </Container>
      </CustomerLayout>
    );
  }

  const activePolicies = policies.filter(p => p.status === 'active');
  const otherPolicies  = policies.filter(p => p.status !== 'active');
  const eligibleCount  = activePolicies.filter(isReturnEligible).length;

  return (
    <CustomerLayout>
      <Box sx={{ bgcolor: '#F8FAFC', minHeight: '100vh' }}>
        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <Box sx={{ bgcolor: '#0A1628', pt: 5, pb: 6 }}>
          <Container maxWidth="lg">
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 800, color: '#FFF', mb: 0.5 }}>
                  My Vehicles & Policies
                </Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.6)' }}>
                  Manage your vehicles, insurance coverage, and return requests
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1.5 }}>
                <Button
                  variant="outlined"
                  startIcon={<DirectionsCarIcon />}
                  onClick={() => navigate('/customer')}
                  sx={{ borderRadius: '10px', borderColor: 'rgba(255,255,255,0.3)', color: '#FFF', '&:hover': { borderColor: '#FFF', bgcolor: 'rgba(255,255,255,0.08)' } }}
                >
                  Browse More
                </Button>
              </Box>
            </Box>

            {/* Stats bar */}
            <Box sx={{ display: 'flex', gap: 2, mt: 4, flexWrap: 'wrap' }}>
              {[
                { icon: <DirectionsCarIcon />, label: 'Total Vehicles', value: policies.length, color: '#00C896' },
                { icon: <VerifiedIcon />, label: 'Active Policies', value: activePolicies.length, color: '#3B82F6' },
                { icon: <UndoIcon />, label: 'Return Eligible', value: eligibleCount, color: '#F59E0B' },
                { icon: <HistoryIcon />, label: 'Return Requests', value: returnRequests.length, color: '#8B5CF6' },
              ].map(({ icon, label, value, color }) => (
                <Paper
                  key={label}
                  sx={{
                    flex: '1 1 160px', p: 2.5, borderRadius: '16px',
                    bgcolor: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex', gap: 1.5, alignItems: 'center',
                  }}
                >
                  <Box sx={{ color, display: 'flex' }}>{icon}</Box>
                  <Box>
                    <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      {label}
                    </Typography>
                    <Typography sx={{ color: '#FFF', fontWeight: 800, fontSize: '1.5rem', lineHeight: 1.2 }}>
                      {value}
                    </Typography>
                  </Box>
                </Paper>
              ))}
            </Box>
          </Container>
        </Box>

        <Container maxWidth="lg" sx={{ py: 4 }}>
          {/* ── Active Policies Table ─────────────────────────────────────────── */}
          {activePolicies.length > 0 && (
            <Box sx={{ mb: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <VerifiedIcon sx={{ color: '#16A34A' }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Active Vehicles</Typography>
                <Badge badgeContent={activePolicies.length} color="success" sx={{ ml: 0.5 }} />
              </Box>

              <TableContainer component={Paper} sx={{ borderRadius: '16px', boxShadow: '0 1px 8px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                      <TableCell sx={{ width: 40 }} />
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Vehicle</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Policy ID</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Plan</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Coverage Period</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#374151' }}>Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {activePolicies.map(policy => (
                      <PolicyRow
                        key={policy.id}
                        policy={policy}
                        existingReturn={returnRequests.find(
                          r => String(r.policyId) === String(policy.id)
                        )}
                        onInitiateReturn={handleInitiateReturn}
                      />
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {/* ── Other Policies (terminated / expired) ───────────────────────── */}
          {otherPolicies.length > 0 && (
            <Box sx={{ mb: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <HistoryIcon sx={{ color: '#94A3B8' }} />
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#64748B' }}>Policy History</Typography>
              </Box>

              <TableContainer component={Paper} sx={{ borderRadius: '16px', boxShadow: '0 1px 8px rgba(0,0,0,0.08)', overflow: 'hidden', opacity: 0.85 }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                      <TableCell sx={{ width: 40 }} />
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Vehicle</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Policy ID</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Plan</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Coverage Period</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#374151' }}>Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {otherPolicies.map(policy => (
                      <PolicyRow
                        key={policy.id}
                        policy={policy}
                        existingReturn={returnRequests.find(r => String(r.policyId) === String(policy.id))}
                        onInitiateReturn={handleInitiateReturn}
                      />
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {/* ── Return Request History (ruby schema) ───────────────────────── */}
          {returnHistories.length > 0 && (
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <HistoryIcon sx={{ color: '#94A3B8' }} />
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#64748B' }}>Return Request History</Typography>
              </Box>

              <TableContainer component={Paper} sx={{ borderRadius: '16px', boxShadow: '0 1px 8px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Request ID</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Policy ID</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Vehicle VIN</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Reason</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Odometer</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Date</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {returnHistories.map(history => (
                      <TableRow key={history.historyId} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{history.requestId}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>{history.policyId}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">{history.carVin}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                            {history.customerReason.replace(/_/g, ' ')}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{history.currentOdometer.toLocaleString()} km</Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={history.status.toUpperCase()}
                            size="small"
                            color={history.status === 'approved' ? 'success' : history.status === 'rejected' ? 'error' : 'default'}
                            sx={{ fontWeight: 700, borderRadius: '6px' }}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {new Date(history.createdAt).toLocaleDateString()}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </Container>
      </Box>

      {/* ── Return Wizard Modal ─────────────────────────────────────────────── */}
      {selectedPolicy && (
        <ReturnWizardModal
          open={returnModalOpen}
          onClose={() => { setReturnModalOpen(false); setSelectedPolicy(null); }}
          policy={selectedPolicy}
        />
      )}
    </CustomerLayout>
  );
}

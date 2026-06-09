import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Grid, Button, Chip, Divider,
  TextField, MenuItem, Dialog, DialogTitle, DialogContent,
  DialogActions, Alert, IconButton
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import SpeedIcon from '@mui/icons-material/Speed';
import AdminLayout from '../components/AdminLayout';
import { getReturnRequestById, recordDecision } from '../../api/returnRequestApi';
import type { ReturnRequest, ReturnStatus } from '../../types/return-request';
import { RETURN_REASON_LABELS } from '../../types/return-request';

const STATUS_CONFIG: Record<ReturnStatus, { label: string; color: string; bg: string }> = {
  submitted:    { label: 'Submitted',    color: '#F59E0B', bg: '#FEF3C7' },
  under_review: { label: 'Under Review', color: '#3B82F6', bg: '#EFF6FF' },
  approved:     { label: 'Approved',     color: '#10B981', bg: '#D1FAE5' },
  rejected:     { label: 'Rejected',     color: '#EF4444', bg: '#FEF2F2' },
};

const REJECTION_REASONS = [
  'Odometer limit exceeded',
  'New collision damage found',
  'Return window expired',
  'Policy conditions not met',
  'Evidence photos insufficient',
  'Misrepresentation of condition',
];

export default function ReturnAudit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [request, setRequest] = useState<ReturnRequest | null>(null);
  const [loading, setLoading] = useState(true);

  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [zoomedPhoto, setZoomedPhoto] = useState<string | null>(null);
  console.log('request', request);
  const loadRequest = () => {
    if (!id) return;
    setLoading(true);
    getReturnRequestById(id)
      .then(setRequest)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequest();
  }, [id]);

  if (loading || !request) {
    return (
      <AdminLayout>
        <Box sx={{ p: 4, display: 'flex', alignItems: 'center', gap: 2 }}>
          <SpeedIcon sx={{ animation: 'spin 2s linear infinite' }} /> Loading...
        </Box>
      </AdminLayout>
    );
  }

  const audit = request.odometerAudit;
  const statusCfg = STATUS_CONFIG[request.status];
  const isUnderReview = request.status === 'under_review';

  const handleApprove = async () => {
    if (!id) return;
    await recordDecision(id, 'APPROVED');
    setApproveOpen(false);
    loadRequest(); // re-fetch to see under_review status immediately
  };

  const handleReject = async () => {
    if (!id) return;
    await recordDecision(id, 'REJECTED', `${rejectionReason}. ${customReason}`);
    setRejectOpen(false);
    loadRequest(); // re-fetch to see under_review status immediately
  };

  return (
    <AdminLayout>
      <Box sx={{ p: 4 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <IconButton onClick={() => navigate('/admin/claims')} sx={{ bgcolor: '#F1F5F9' }}>
            <ArrowBackIcon />
          </IconButton>
          <Box sx={{ flexGrow: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Typography variant="h4" sx={{ fontWeight: 800 }}>Return Audit</Typography>
              <Chip
                label={statusCfg.label}
                sx={{
                  bgcolor: statusCfg.bg,
                  color: statusCfg.color,
                  fontWeight: 700,
                }}
              />
              <Button size="small" variant="outlined" onClick={loadRequest} sx={{ borderRadius: '8px' }}>
                Refresh Status
              </Button>
            </Box>
            <Typography color="text.secondary">
              {request.id.toUpperCase()} · {request.customerName} · {request.vehicleLabel}
            </Typography>
          </Box>
        </Box>

        {isUnderReview && (
          <Alert severity="info" sx={{ mb: 3, borderRadius: '12px' }}>
            <strong>Processing…</strong> The decision has been queued for automated validation. Please click <strong>Refresh Status</strong> in a few seconds to see the final result.
          </Alert>
        )}
        {(request.status === 'approved' || request.status === 'rejected') && (
          <Alert severity={request.status === 'approved' ? 'success' : 'error'} sx={{ mb: 3, borderRadius: '12px' }}>
            <strong>Decision recorded: {request.status === 'approved' ? 'Approved' : 'Rejected'}.</strong>{' '}
            {request.status === 'approved'
              ? `Refund of $${request.refundCalculation?.totalRefund.toLocaleString()} has been initiated.`
              : `Rejection notice sent to ${request.customerName}.`}
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* Left: Audit Sidebar + Odometer */}
          <Grid size={{ xs: 12, lg: 4 }}>
            {/* Policy Audit */}
            <Paper sx={{ p: 3, borderRadius: '16px', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Policy Audit</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {[
                  { label: 'Customer', value: request.customerName },
                  { label: 'Policy ID', value: request.policyId },
                  { label: 'Return Reason', value: RETURN_REASON_LABELS[request.reason] },
                  { label: 'Submitted', value: new Date(request.submittedAt).toLocaleString() },
                  { label: 'Days Elapsed', value: `${request.daysElapsed} days` },
                ].map(({ label, value }) => (
                  <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: '1px solid #F1F5F9' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>{label}</Typography>
                    <Typography variant="caption" sx={{ fontWeight: 700 }}>{value}</Typography>
                  </Box>
                ))}
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Customer Comments */}
              <Typography variant="body2" sx={{ fontWeight: 700, mb: 1 }}>Customer Comments</Typography>
              <Box sx={{ p: 1.5, bgcolor: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                  "{request.comments}"
                </Typography>
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Policy Compliance Check */}
              <Typography variant="body2" sx={{ fontWeight: 700, mb: 1 }}>Automated Compliance Check</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {[
                  { label: 'Premium Tier Policy', pass: true },
                  { label: 'Within 7-Day Window', pass: request.daysElapsed <= 7 },
                  { label: 'Mileage Within Limit', pass: audit.withinLimit },
                  { label: '4 Evidence Photos', pass: request.returnPhotos.length === 4 },
                ].map(({ label, pass }) => (
                  <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1, borderRadius: '8px', bgcolor: pass ? '#E8FDF7' : '#FEF2F2' }}>
                    <CheckCircleIcon sx={{ fontSize: 16, color: pass ? '#00C896' : '#EF4444' }} />
                    <Typography variant="caption" sx={{ fontWeight: 600, color: pass ? '#065F46' : '#991B1B' }}>
                      {label}
                    </Typography>
                    <Chip label={pass ? 'PASS' : 'FAIL'} size="small" sx={{ ml: 'auto', height: 18, fontSize: '0.6rem', fontWeight: 700, bgcolor: pass ? '#00C896' : '#EF4444', color: '#fff' }} />
                  </Box>
                ))}
              </Box>
            </Paper>

            {/* Odometer Audit */}
            <Paper sx={{ p: 3, borderRadius: '16px' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <SpeedIcon sx={{ color: '#64748B' }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Odometer Audit</Typography>
              </Box>

              <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                <Box sx={{ flex: 1, p: 2, bgcolor: '#F8FAFC', borderRadius: '12px', textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Intake</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>{audit.intakeOdometer.toLocaleString()}</Typography>
                  <Typography variant="caption" color="text.secondary">km</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', color: '#94A3B8' }}>→</Box>
                <Box sx={{ flex: 1, p: 2, bgcolor: '#F8FAFC', borderRadius: '12px', textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Return</Typography>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>{audit.returnOdometer.toLocaleString()}</Typography>
                  <Typography variant="caption" color="text.secondary">km</Typography>
                </Box>
              </Box>

              <Box sx={{
                p: 2, borderRadius: '12px',
                bgcolor: audit.withinLimit ? '#E8FDF7' : '#FEF2F2',
                border: `1px solid ${audit.withinLimit ? '#00C896' : '#EF4444'}`,
              }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    +{audit.kilometersDriven} km driven
                  </Typography>
                  <Chip
                    label={audit.withinLimit ? `Within ${audit.limitKm}km limit ✅` : `Exceeded by ${audit.kilometersDriven - audit.limitKm}km ❌`}
                    size="small"
                    sx={{
                      bgcolor: 'transparent',
                      color: audit.withinLimit ? '#00C896' : '#EF4444',
                      border: `1px solid ${audit.withinLimit ? '#00C896' : '#EF4444'}`,
                      fontWeight: 700,
                    }}
                  />
                </Box>
              </Box>
            </Paper>
          </Grid>

          {/* Right: Photo Cross-Reference + Action Drawer */}
          <Grid size={{ xs: 12, lg: 8 }}>
            {/* Photo Comparison Grid */}
            <Paper sx={{ p: 3, borderRadius: '16px', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Visual Cross-Reference</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                Compare intake photos (left) with customer return photos (right). Click any photo to zoom.
              </Typography>

              <Grid container spacing={2}>
                {/* Column Headers */}
                <Grid size={{ xs: 6 }}>
                  <Box sx={{ p: 1.5, bgcolor: '#F1F5F9', borderRadius: '10px', textAlign: 'center', mb: 1.5 }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>📷 Intake Photos</Typography>
                    <Typography variant="caption" color="text.secondary">Captured at showroom intake</Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Box sx={{ p: 1.5, bgcolor: '#FEF3C7', borderRadius: '10px', textAlign: 'center', mb: 1.5 }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>📱 Return Photos</Typography>
                    <Typography variant="caption" color="text.secondary">Uploaded by customer</Typography>
                  </Box>
                </Grid>

                {/* Photo rows */}
                {request.intakePhotos.map((intakePhoto, i) => {
                  const returnPhoto = request.returnPhotos[i];
                  return (
                    <>
                      <Grid key={`intake-${i}`} size={{ xs: 6 }}>
                        <Box className="photo-zoom" sx={{ borderRadius: '12px', overflow: 'hidden', position: 'relative' }} onClick={() => setZoomedPhoto(intakePhoto.url)}>
                          <img src={intakePhoto.url} alt={`Intake ${intakePhoto.angle}`} />
                          <Box sx={{
                            position: 'absolute', bottom: 0, left: 0, right: 0,
                            p: 1, background: 'linear-gradient(transparent, rgba(0,0,0,0.6))',
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          }}>
                            <Typography variant="caption" sx={{ color: '#fff', fontWeight: 600, textTransform: 'capitalize' }}>
                              {intakePhoto.angle}
                            </Typography>
                            <ZoomInIcon sx={{ color: '#fff', fontSize: 16 }} />
                          </Box>
                        </Box>
                      </Grid>
                      <Grid key={`return-${i}`} size={{ xs: 6 }}>
                        <Box className="photo-zoom" sx={{ borderRadius: '12px', overflow: 'hidden', position: 'relative' }} onClick={() => setZoomedPhoto(returnPhoto.url)}>
                          <img src={returnPhoto.url} alt={`Return ${returnPhoto.angle}`} />
                          <Box sx={{
                            position: 'absolute', bottom: 0, left: 0, right: 0,
                            p: 1, background: 'linear-gradient(transparent, rgba(0,0,0,0.6))',
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          }}>
                            <Typography variant="caption" sx={{ color: '#fff', fontWeight: 600, textTransform: 'capitalize' }}>
                              {returnPhoto.angle}
                            </Typography>
                            <ZoomInIcon sx={{ color: '#fff', fontSize: 16 }} />
                          </Box>
                        </Box>
                      </Grid>
                    </>
                  );
                })}
              </Grid>
            </Paper>

            {/* Action Decision Drawer */}
            <Paper sx={{ p: 3, borderRadius: '16px' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Action Decision</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                Review all evidence above before making your final decision.
              </Typography>

              {request.status === 'submitted' ? (
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<CheckCircleIcon />}
                    onClick={() => setApproveOpen(true)}
                    sx={{ borderRadius: '12px', py: 1.5, px: 3, fontWeight: 700, flex: 1 }}
                  >
                    Approve Return
                  </Button>
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<CancelIcon />}
                    onClick={() => setRejectOpen(true)}
                    sx={{ borderRadius: '12px', py: 1.5, px: 3, fontWeight: 700, flex: 1 }}
                  >
                    Reject Return
                  </Button>
                </Box>
              ) : (
                <Alert severity={isUnderReview ? 'info' : (request.status === 'approved' ? 'success' : 'error')} sx={{ borderRadius: '10px' }}>
                  {isUnderReview ? 'Decision is currently being processed by automated validation.' : 'Decision has been recorded and cannot be undone.'}
                </Alert>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {/* Approve Dialog */}
      <Dialog open={approveOpen} onClose={() => setApproveOpen(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '20px' } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Confirm Approval</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Approving this return will process the following refund calculation:
          </Typography>
          {request.refundCalculation && (
            <Box sx={{ bgcolor: '#F8FAFC', borderRadius: '12px', p: 2 }}>
              {[
                ['Vehicle Cost', `$${request.refundCalculation.vehicleCost.toLocaleString()}`],
                ['Restocking Fee', `- $${request.refundCalculation.restockingFee.toLocaleString()}`],
                ['Insurance Refund (pro-rata)', `+ $${request.refundCalculation.proRataInsuranceRefund.toLocaleString()}`],
              ].map(([l, v]) => (
                <Box key={l} sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">{l}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{v}</Typography>
                </Box>
              ))}
              <Divider sx={{ my: 1 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontWeight: 700 }}>Total Refund</Typography>
                <Typography color="success.main" sx={{ fontWeight: 800 }}>${request.refundCalculation.totalRefund.toLocaleString()}</Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2.5, gap: 1 }}>
          <Button onClick={() => setApproveOpen(false)} variant="outlined" sx={{ borderRadius: '10px' }}>Cancel</Button>
          <Button onClick={handleApprove} variant="contained" color="success" sx={{ borderRadius: '10px', fontWeight: 700 }}>
            Confirm Approval
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectOpen} onClose={() => setRejectOpen(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '20px' } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Reason for Rejection</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            A rejection reason is required. This will be included in the notification to the customer.
          </Typography>
          <TextField
            select label="Select Rejection Reason" fullWidth
            value={rejectionReason} onChange={e => setRejectionReason(e.target.value)}
            sx={{ mb: 2 }}
          >
            {REJECTION_REASONS.map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}
          </TextField>
          <TextField
            multiline rows={3} label="Additional Notes (Optional)" fullWidth
            value={customReason} onChange={e => setCustomReason(e.target.value)}
            placeholder="Provide specific details for the customer..."
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5, gap: 1 }}>
          <Button onClick={() => setRejectOpen(false)} variant="outlined" sx={{ borderRadius: '10px' }}>Cancel</Button>
          <Button
            onClick={handleReject}
            variant="contained" color="error"
            disabled={!rejectionReason}
            sx={{ borderRadius: '10px', fontWeight: 700 }}
          >
            Submit Rejection
          </Button>
        </DialogActions>
      </Dialog>

      {/* Photo Zoom Modal */}
      <Dialog open={!!zoomedPhoto} onClose={() => setZoomedPhoto(null)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '16px', overflow: 'hidden', bgcolor: '#000' } }}>
        <Box sx={{ position: 'relative' }}>
          {zoomedPhoto && (
            <img src={zoomedPhoto} alt="Zoomed" style={{ width: '100%', height: 'auto', display: 'block', maxHeight: '80vh', objectFit: 'contain' }} />
          )}
          <IconButton
            onClick={() => setZoomedPhoto(null)}
            sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(0,0,0,0.6)', color: '#fff', '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' } }}
          >
            ✕
          </IconButton>
        </Box>
      </Dialog>
    </AdminLayout>
  );
}

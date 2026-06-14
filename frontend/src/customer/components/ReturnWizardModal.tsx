import { useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Box, Typography, Button, TextField, MenuItem,
  Stepper, Step, StepLabel, Chip, Alert, IconButton
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import type { Policy } from '../../types/policy';
import type { ReturnReason } from '../../types/return-request';
import { RETURN_REASON_LABELS } from '../../types/return-request';
import { getCurrentOdometer } from '../../utils/policyUtils';
import { submitReturnRequest } from '../../api/returnRequestApi';

interface ReturnWizardModalProps {
  open: boolean;
  onClose: () => void;
  policy: Policy;
}

const WIZARD_STEPS = ['Reason', 'Odometer', 'Evidence'];
const PHOTO_SLOTS: { key: string; label: string }[] = [
  { key: 'front', label: 'Front' },
  { key: 'back', label: 'Back' },
  { key: 'left', label: 'Left Side' },
  { key: 'right', label: 'Right Side' },
];

export default function ReturnWizardModal({ open, onClose, policy }: ReturnWizardModalProps) {
  const [step, setStep] = useState(0);
  const [reason, setReason] = useState<ReturnReason | ''>('');
  const [comments, setComments] = useState('');
  const [odometer, setOdometer] = useState('');
  const [uploadedPhotos, setUploadedPhotos] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [requestId, setRequestId] = useState('');

  const kmDriven = odometer ? Number(odometer) - policy.vehicle.odometer : null;
  const withinLimit = kmDriven !== null && kmDriven <= policy.package.returnMileageLimit;
  const allPhotosUploaded = PHOTO_SLOTS.every(s => uploadedPhotos[s.key]);

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);
  const handleSubmit = async () => {
    try {
      const result = await submitReturnRequest({
        policyId: policy.id,
        customerReason: reason,
        returnOdometer: Number(odometer),
        photoUrls: Object.keys(uploadedPhotos).map(k => `https://example.com/photo_${k}.jpg`),
      });
      setRequestId(result.requestId);
      setSubmitted(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleReset = () => {
    setStep(0); setReason(''); setComments('');
    setOdometer(''); setUploadedPhotos({}); setSubmitted(false); setRequestId('');
    onClose();
  };

  const simulateUpload = (slot: string) => {
    setUploadedPhotos(prev => ({ ...prev, [slot]: true }));
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '20px', p: 0 } }}>
      <DialogTitle sx={{ p: 3, pb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Return Request Wizard</Typography>
          <Typography variant="caption" color="text.secondary">
            {policy.vehicle.year} {policy.vehicle.make} {policy.vehicle.model}
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
      </DialogTitle>

      {!submitted ? (
        <>
          <Box sx={{ px: 3, pt: 1 }}>
            <Stepper activeStep={step} alternativeLabel>
              {WIZARD_STEPS.map(label => (
                <Step key={label}>
                  <StepLabel><Typography variant="caption">{label}</Typography></StepLabel>
                </Step>
              ))}
            </Stepper>
          </Box>

          <DialogContent sx={{ p: 3, pt: 2 }}>
            {/* Step 1: Reason */}
            {step === 0 && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField
                  select label="Return Reason" value={reason}
                  onChange={e => setReason(e.target.value as ReturnReason)}
                  fullWidth required
                >
                  {Object.entries(RETURN_REASON_LABELS).map(([val, label]) => (
                    <MenuItem key={val} value={val}>{label}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  multiline rows={4} label="Additional Comments"
                  value={comments} onChange={e => setComments(e.target.value)}
                  fullWidth placeholder="Please describe the issue in detail..."
                />
              </Box>
            )}

            {/* Step 2: Odometer */}
            {step === 1 && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Alert severity="info" sx={{ borderRadius: '10px' }}>
                  Your intake odometer reading was <strong>{policy.vehicle.odometer.toLocaleString()} km</strong>.
                  You may drive up to <strong>{policy.package.returnMileageLimit} km</strong> and still be eligible.
                </Alert>
                <TextField
                  label="Current Odometer Reading (km)"
                  type="number"
                  value={odometer}
                  onChange={e => setOdometer(e.target.value)}
                  fullWidth required
                  placeholder={String(getCurrentOdometer(policy))}
                  helperText="Enter the exact reading shown on your dashboard"
                />
                {kmDriven !== null && (
                  <Box
                    sx={{
                      p: 2, borderRadius: '12px',
                      bgcolor: withinLimit ? '#E8FDF7' : '#FEF2F2',
                      border: `1px solid ${withinLimit ? '#00C896' : '#EF4444'}`,
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        Distance driven since purchase:
                      </Typography>
                      <Chip
                        label={`${kmDriven} km`}
                        size="small"
                        color={withinLimit ? 'success' : 'error'}
                        icon={withinLimit ? <CheckCircleIcon /> : undefined}
                        sx={{ fontWeight: 700 }}
                      />
                    </Box>
                    <Typography variant="caption" color={withinLimit ? 'success.dark' : 'error.dark'} sx={{ mt: 0.5, display: 'block' }}>
                      {withinLimit
                        ? `✅ Within the ${policy.package.returnMileageLimit} km limit — eligible for return.`
                        : `❌ Exceeds ${policy.package.returnMileageLimit} km limit by ${kmDriven - policy.package.returnMileageLimit} km.`}
                    </Typography>
                  </Box>
                )}
              </Box>
            )}

            {/* Step 3: Evidence Upload */}
            {step === 2 && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Please upload 4 photos of the vehicle showing all sides. All 4 are required.
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                  {PHOTO_SLOTS.map(slot => (
                    <Box
                      key={slot.key}
                      onClick={() => simulateUpload(slot.key)}
                      sx={{
                        aspectRatio: '4/3',
                        borderRadius: '12px',
                        border: `2px dashed ${uploadedPhotos[slot.key] ? '#00C896' : '#CBD5E1'}`,
                        bgcolor: uploadedPhotos[slot.key] ? '#E8FDF7' : '#F8FAFC',
                        display: 'flex', flexDirection: 'column',
                        alignItems: 'center', justifyContent: 'center',
                        gap: 0.5, cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        '&:hover': { borderColor: '#0A1628', bgcolor: '#F1F5F9' },
                      }}
                    >
                      {uploadedPhotos[slot.key] ? (
                        <>
                          <CheckCircleIcon sx={{ color: '#00C896', fontSize: 28 }} />
                          <Typography variant="caption" color="success.main" sx={{ fontWeight: 700 }}>Uploaded!</Typography>
                        </>
                      ) : (
                        <>
                          <CloudUploadIcon sx={{ color: '#94A3B8', fontSize: 24 }} />
                          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>{slot.label}</Typography>
                          <Typography variant="caption" sx={{ color: '#CBD5E1', fontSize: '0.6rem' }}>Click to simulate upload</Typography>
                        </>
                      )}
                    </Box>
                  ))}
                </Box>
                {allPhotosUploaded && (
                  <Alert severity="success" sx={{ borderRadius: '10px' }}>
                    All 4 photos uploaded! Ready to submit.
                  </Alert>
                )}
              </Box>
            )}
          </DialogContent>

          <DialogActions sx={{ p: 3, pt: 0, gap: 1 }}>
            {step > 0 && (
              <Button onClick={handleBack} variant="outlined" sx={{ borderRadius: '10px' }}>Back</Button>
            )}
            <Box sx={{ flexGrow: 1 }} />
            {step < 2 ? (
              <Button
                onClick={handleNext} variant="contained" color="primary"
                disabled={step === 0 ? !reason : step === 1 ? !odometer || !withinLimit : false}
                sx={{ borderRadius: '10px' }}
              >
                Continue
              </Button>
            ) : (
              <Button
                onClick={handleSubmit} variant="contained" color="secondary"
                disabled={!allPhotosUploaded}
                sx={{ borderRadius: '10px', color: '#0A1628', fontWeight: 700 }}
              >
                Submit Return Request
              </Button>
            )}
          </DialogActions>
        </>
      ) : (
        /* Success state */
        <DialogContent sx={{ p: 4, textAlign: 'center' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <Box sx={{
              width: 72, height: 72, borderRadius: '50%', bgcolor: '#E8FDF7',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              animation: 'scaleIn 0.4s ease both',
            }}>
              <CheckCircleIcon sx={{ fontSize: 40, color: '#00C896' }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>Request Submitted!</Typography>
            <Typography color="text.secondary" sx={{ maxWidth: 340 }}>
              Your return request has been received and is now under review by our underwriting team.
              You'll receive an email update within 24–48 hours.
            </Typography>
            <Chip label={requestId ? `Reference: RR-${requestId}` : 'Processing...'} color="default" sx={{ fontWeight: 700 }} />
            <Button onClick={handleReset} variant="contained" color="primary" sx={{ mt: 1 }}>
              Back to Dashboard
            </Button>
          </Box>
        </DialogContent>
      )}
    </Dialog>
  );
}

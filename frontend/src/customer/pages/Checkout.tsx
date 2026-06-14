import { useState, useRef, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Box, Container, Grid, Typography, Button, Paper, TextField,
  MenuItem, Divider, Chip, Alert, InputAdornment
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DownloadIcon from '@mui/icons-material/Download';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import CelebrationIcon from '@mui/icons-material/Celebration';
import LockIcon from '@mui/icons-material/Lock';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import StepProgressBar from '../components/StepProgressBar';
import CustomerLayout from '../components/CustomerLayout';
import { getVehicleById, getPackagesForVehicle } from '../../api/vehicleApi';
import { createPolicy } from '../../api/policyApi';
import type { Vehicle } from '../../types/vehicle';
import type { InsurancePackage, InsuranceTier } from '../../types/insurance';

const STEPS = ['Personal Info', "Driver's License", 'Payment', 'Confirmation'];
const US_STATES = ['CA', 'TX', 'NY', 'FL', 'IL', 'PA', 'OH', 'GA', 'NC', 'MI'];

export default function Checkout() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tier = (searchParams.get('tier') || 'premium') as InsuranceTier;

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [packages, setPackages] = useState<InsurancePackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmedPolicyId, setConfirmedPolicyId] = useState('');

  useEffect(() => {
    if (!id) return;
    Promise.all([getVehicleById(id), getPackagesForVehicle(id)])
      .then(([v, p]) => {
        setVehicle(v);
        setPackages(p);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const pkg = packages.find(p => p.tier === tier) || null;

  const [step, setStep] = useState(0);
  const [licenseUploaded, setLicenseUploaded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state (mock)
  const [form, setForm] = useState({
    firstName: 'Alex', lastName: 'Thompson', email: 'alex@example.com',
    phone: '+1 (555) 012-3456', address: '123 Maple Street', city: 'San Francisco',
    state: 'CA', zipCode: '94102',
    licenseNumber: 'DL-8892134', licenseState: 'CA', licenseExpiry: '2028-05-15',
    cardNumber: '•••• •••• •••• 4242', cardHolder: 'Alex Thompson',
    expiryDate: '12/27', cvv: '•••',
  });

  if (loading) {
    return (
      <CustomerLayout>
        <Container sx={{ py: 8, textAlign: 'center' }}>
          <Typography variant="h5">Loading...</Typography>
        </Container>
      </CustomerLayout>
    );
  }

  if (!vehicle || !pkg) {
    return (
      <CustomerLayout>
        <Container sx={{ py: 8, textAlign: 'center' }}>
          <Typography variant="h5">Invalid checkout session.</Typography>
          <Button onClick={() => navigate('/customer')} sx={{ mt: 2 }}>Back to Catalog</Button>
        </Container>
      </CustomerLayout>
    );
  }

  const tax = Math.round(vehicle.salePrice * 0.10);
  const total = vehicle.salePrice + pkg.monthlyPremium + tax;

  const handleNext = async () => {
    if (step === 2) {
      try {
        const result = await createPolicy({
          userId: '1',
          carId: vehicle.id,
          packageId: pkg.id,
          totalAmountPaid: total,
        });
        setConfirmedPolicyId(result.data.policyNumber ?? result.data.policy_id);
        setStep(3);
      } catch (e) {
        console.error(e);
      }
    } else {
      setStep(s => Math.min(s + 1, 3));
    }
  };
  const handleBack = () => setStep(s => Math.max(s - 1, 0));

  const tierColors: Record<InsuranceTier, string> = { basic: '#64748B', comprehensive: '#3B82F6', premium: '#00C896' };
  const tierColor = tierColors[tier];

  return (
    <CustomerLayout>
      <Box sx={{ background: 'linear-gradient(180deg, #0A1628 0%, #F8FAFC 30%)', pt: 4, pb: 8, minHeight: '100vh' }}>
        <Container maxWidth="lg">
          <Typography variant="h5" sx={{fontWeight: 800, color: '#FFF', mb: 0.5}}>Secure Checkout</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)', mb: 3 }}>
            🔒 256-bit SSL encrypted · Your data is safe
          </Typography>

          <StepProgressBar steps={STEPS} activeStep={step} />

          <Grid container spacing={3} sx={{ mt: 1 }}>
            {/* Main Form */}
            <Grid size={{ xs: 12, md: 8 }}>
              <Paper sx={{ p: 3.5, borderRadius: '20px' }}>
                {/* Step 1: Personal Info */}
                {step === 0 && (
                  <Box>
                    <Typography variant="h6" sx={{ mb: 2.5, fontWeight: 700 }}>Personal Information</Typography>
                    <Grid container spacing={2}>
                      {[
                        { label: 'First Name', key: 'firstName', xs: 6 },
                        { label: 'Last Name', key: 'lastName', xs: 6 },
                        { label: 'Email Address', key: 'email', xs: 12 },
                        { label: 'Phone Number', key: 'phone', xs: 12 },
                        { label: 'Street Address', key: 'address', xs: 12 },
                        { label: 'City', key: 'city', xs: 5 },
                        { label: 'ZIP Code', key: 'zipCode', xs: 4 },
                      ].map(({ label, key, xs }) => (
                        <Grid key={key} size={{ xs: xs as 4 | 5 | 6 | 12 }}>
                          <TextField
                            label={label} fullWidth size="small"
                            value={(form as any)[key]}
                            onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                          />
                        </Grid>
                      ))}
                      <Grid size={{ xs: 3 }}>
                        <TextField select label="State" value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} fullWidth size="small">
                          {US_STATES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                        </TextField>
                      </Grid>
                    </Grid>
                  </Box>
                )}

                {/* Step 2: Driver's License */}
                {step === 1 && (
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Driver's License Verification</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                      Upload your driver's license. Our OCR system will auto-fill the fields below.
                    </Typography>

                    {/* Upload area */}
                    <Box
                      onClick={() => fileInputRef.current?.click()}
                      sx={{
                        border: `2px dashed ${licenseUploaded ? '#00C896' : '#CBD5E1'}`,
                        borderRadius: '16px', p: 4, textAlign: 'center',
                        bgcolor: licenseUploaded ? '#E8FDF7' : '#F8FAFC',
                        cursor: 'pointer', mb: 3,
                        transition: 'all 0.2s ease',
                        '&:hover': { borderColor: '#0A1628', bgcolor: '#F1F5F9' },
                      }}
                    >
                      <input
                        ref={fileInputRef} type="file" hidden accept="image/*"
                        onChange={() => setLicenseUploaded(true)}
                      />
                      {licenseUploaded ? (
                        <>
                          <CheckCircleIcon sx={{ fontSize: 40, color: '#00C896', mb: 1 }} />
                          <Typography sx={{ fontWeight: 700 }} color="success.main">License Uploaded!</Typography>
                          <Typography variant="caption" color="text.secondary">OCR auto-fill complete ✓</Typography>
                        </>
                      ) : (
                        <>
                          <CloudUploadIcon sx={{ fontSize: 40, color: '#94A3B8', mb: 1 }} />
                          <Typography sx={{ fontWeight: 600 }} color="text.secondary">Drag & Drop or Click to Upload</Typography>
                          <Typography variant="caption" color="text.secondary">JPG, PNG, PDF · Max 10MB</Typography>
                        </>
                      )}
                    </Box>

                    <Grid container spacing={2}>
                      {[
                        { label: 'License Number', key: 'licenseNumber', xs: 12 },
                        { label: 'Issuing State', key: 'licenseState', xs: 6 },
                        { label: 'Expiry Date', key: 'licenseExpiry', xs: 6, type: 'date' },
                      ].map(({ label, key, xs, type }) => (
                        <Grid key={key} size={{ xs: xs as 6 | 12 }}>
                          <TextField
                            label={label} fullWidth size="small" type={type || 'text'}
                            value={(form as any)[key]}
                            onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                            {...(type === 'date' ? { InputLabelProps: { shrink: true } } : {})}
                          />
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}

                {/* Step 3: Payment */}
                {step === 2 && (
                  <Box>
                    <Typography variant="h6" sx={{ mb: 0.5, fontWeight: 700 }}>Payment Details</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}>
                      <LockIcon sx={{ fontSize: 16, color: '#00C896' }} />
                      <Typography variant="body2" color="success.main" sx={{ fontWeight: 600 }}>
                        Your payment info is encrypted and secure.
                      </Typography>
                    </Box>

                    <Box sx={{ p: 2.5, bgcolor: '#F8FAFC', borderRadius: '14px', mb: 3 }}>
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 12 }}>
                          <TextField
                            label="Card Number" fullWidth size="small"
                            value={form.cardNumber}
                            slotProps={{ input: { startAdornment: <InputAdornment position="start"><CreditCardIcon sx={{ color: '#64748B' }} /></InputAdornment> } }}
                          />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                          <TextField label="Cardholder Name" fullWidth size="small" value={form.cardHolder} />
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                          <TextField label="Expiry Date" fullWidth size="small" value={form.expiryDate} placeholder="MM/YY" />
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                          <TextField label="CVV" fullWidth size="small" value={form.cvv} type="password" />
                        </Grid>
                      </Grid>
                    </Box>

                    <Alert severity="info" sx={{ borderRadius: '10px' }}>
                      This is a mock transaction. No real payment will be processed.
                    </Alert>
                  </Box>
                )}

                {/* Step 4: Confirmation / Success */}
                {step === 3 && (
                  <Box sx={{ textAlign: 'center', py: 2 }}>
                    <Box sx={{
                      width: 80, height: 80, borderRadius: '50%',
                      bgcolor: '#E8FDF7', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', mx: 'auto', mb: 2,
                      animation: 'scaleIn 0.5s ease both',
                    }}>
                      <CelebrationIcon sx={{ fontSize: 44, color: '#00C896' }} />
                    </Box>

                    {/* Confetti dots (CSS animation) */}
                    <Box sx={{ position: 'relative', height: 0, overflow: 'visible' }}>
                      {[...Array(8)].map((_, i) => (
                        <Box key={i} sx={{
                          position: 'absolute',
                          width: 8, height: 8,
                          borderRadius: '50%',
                          bgcolor: ['#00C896','#3B82F6','#F59E0B','#EF4444','#8B5CF6','#00D4AA','#FB923C','#10B981'][i],
                          top: -20,
                          left: `${10 + i * 11}%`,
                          animation: `confettiFall ${0.8 + i * 0.15}s ease forwards`,
                          animationDelay: `${i * 0.08}s`,
                        }} />
                      ))}
                    </Box>

                    <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Purchase Complete! 🎉</Typography>
                    <Typography color="text.secondary" sx={{ mb: 3, maxWidth: 380, mx: 'auto' }}>
                      Your <strong>{vehicle.year} {vehicle.make} {vehicle.model}</strong> is now registered
                      with your <strong style={{ color: tierColor }}>{tier}</strong> insurance plan.
                    </Typography>

                    <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap', mb: 3 }}>
                      <Button
                        variant="contained" color="secondary" startIcon={<DownloadIcon />}
                        sx={{ color: '#0A1628', fontWeight: 700, borderRadius: '12px' }}
                      >
                        Download Insurance Policy (PDF)
                      </Button>
                      <Button
                        variant="outlined" startIcon={<DirectionsCarIcon />}
                        onClick={() => navigate('/customer/policy')}
                        sx={{ borderRadius: '12px', fontWeight: 600 }}
                      >
                        Track Your Vehicle Status
                      </Button>
                    </Box>

                    <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderRadius: '12px', display: 'inline-block' }}>
                      <Typography variant="caption" color="text.secondary">
                        Policy ID: <strong>{confirmedPolicyId || 'Generating...'}</strong> · Confirmation sent to {form.email}
                      </Typography>
                    </Box>
                  </Box>
                )}

                {/* Nav Buttons */}
                {step < 3 && (
                  <Box sx={{ display: 'flex', gap: 1.5, mt: 3 }}>
                    {step > 0 && (
                      <Button onClick={handleBack} variant="outlined" sx={{ borderRadius: '10px', px: 3 }}>Back</Button>
                    )}
                    <Box sx={{ flexGrow: 1 }} />
                    <Button
                      onClick={handleNext}
                      variant="contained" color="primary"
                      sx={{ borderRadius: '10px', px: 4, fontWeight: 700 }}
                    >
                      {step === 2 ? '💳 Confirm & Pay' : 'Continue'}
                    </Button>
                  </Box>
                )}
              </Paper>
            </Grid>

            {/* Sticky Order Summary */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Paper sx={{ p: 3, borderRadius: '20px', position: 'sticky', top: 80 }}>
                <Typography variant="h6" sx={{fontWeight: 700, mb: 2}}>Order Summary</Typography>

                <Box
                  component="img" src={vehicle.thumbnailUrl}
                  alt={vehicle.model}
                  sx={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: '12px', mb: 2 }}
                />

                <Typography variant="subtitle1" sx={{fontWeight: 700}}>
                  {vehicle.year} {vehicle.make} {vehicle.model}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                  VIN: {vehicle.vin}
                </Typography>

                <Chip
                  label={`${tier.charAt(0).toUpperCase() + tier.slice(1)} Insurance`}
                  size="small"
                  sx={{ bgcolor: `${tierColor}20`, color: tierColor, fontWeight: 700, mb: 2 }}
                />

                <Divider sx={{ mb: 2 }} />

                {[
                  ['Vehicle Price', `$${vehicle.salePrice.toLocaleString()}`],
                  [`Insurance (${pkg.monthlyPremium}/mo)`, `$${pkg.monthlyPremium}`],
                  ['Tax & Fees (10%)', `$${tax.toLocaleString()}`],
                ].map(([label, val]) => (
                  <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="body2" color="text.secondary">{label}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{val}</Typography>
                  </Box>
                ))}

                <Divider sx={{ my: 1.5 }} />

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                  <Typography sx={{ fontWeight: 700 }} variant="h6">Total</Typography>
                  <Typography variant="h6" color="#0A1628" sx={{ fontWeight: 800 }}>${total.toLocaleString()}</Typography>
                </Box>

                {tier === 'premium' && (
                  <Box sx={{
                    p: 1.5, bgcolor: '#E8FDF7', borderRadius: '10px',
                    border: '1px solid #00C896', display: 'flex', gap: 1, alignItems: 'flex-start',
                  }}>
                    <CheckCircleIcon sx={{ fontSize: 16, color: '#00C896', mt: 0.25 }} />
                    <Typography variant="caption" color="success.dark" sx={{ fontWeight: 600 }}>
                      Includes 7-Day Money-Back Return Policy — up to {pkg.returnMileageLimit} km
                    </Typography>
                  </Box>
                )}
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>
    </CustomerLayout>
  );
}

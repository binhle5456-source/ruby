import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Container, Grid, Typography, Button, Chip, Tab, Tabs,
  Paper, Divider, List, ListItem, ListItemText, ListItemIcon,
  IconButton, Tooltip
} from '@mui/material';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import SpeedIcon from '@mui/icons-material/Speed';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import StarIcon from '@mui/icons-material/Star';
import LockIcon from '@mui/icons-material/Lock';
import ShieldIcon from '@mui/icons-material/Shield';
import VerifiedIcon from '@mui/icons-material/Verified';
import CustomerLayout from '../components/CustomerLayout';
import { MOCK_VEHICLES, getPackagesForVehicle } from '../../mock/vehicles';
import type { InsuranceTier } from '../../types/insurance';

const TIER_CONFIG: Record<InsuranceTier, { label: string; color: string; bg: string; description: string }> = {
  basic: { label: 'Basic', color: '#64748B', bg: '#F8FAFC', description: 'Legal minimum coverage' },
  comprehensive: { label: 'Comprehensive', color: '#3B82F6', bg: '#EFF6FF', description: 'Adds theft & own collision' },
  premium: { label: 'Premium', color: '#00C896', bg: '#E8FDF7', description: 'Full + 7-Day Return Policy' },
};

export default function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const vehicle = MOCK_VEHICLES.find(v => v.id === id);
  const packages = vehicle ? getPackagesForVehicle(vehicle.id) : [];

  const [activeImg, setActiveImg] = useState(0);
  const [activeTab, setActiveTab] = useState(0);
  const [selectedTier, setSelectedTier] = useState<InsuranceTier>('premium');

  if (!vehicle) {
    return (
      <CustomerLayout>
        <Container sx={{ py: 8, textAlign: 'center' }}>
          <Typography variant="h5">Vehicle not found.</Typography>
          <Button onClick={() => navigate('/customer')} sx={{ mt: 2 }}>← Back to Catalog</Button>
        </Container>
      </CustomerLayout>
    );
  }

  const selectedPackage = packages.find(p => p.tier === selectedTier);
  const images = vehicle.images;

  return (
    <CustomerLayout>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        {/* Back */}
        <Button
          startIcon={<ArrowBackIosNewIcon />}
          onClick={() => navigate('/customer')}
          sx={{ mb: 2.5, color: '#64748B' }}
        >
          Back to Inventory
        </Button>

        <Grid container spacing={4}>
          {/* Left: Image Carousel + Specs */}
          <Grid size={{ xs: 12, lg: 7 }}>
            {/* Image Carousel */}
            <Box sx={{ position: 'relative', borderRadius: '20px', overflow: 'hidden', mb: 2 }}>
              <Box
                component="img"
                src={images[activeImg]}
                alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                sx={{ width: '100%', height: { xs: 260, md: 420 }, objectFit: 'cover', display: 'block', transition: 'opacity 0.3s ease' }}
              />
              {/* Navigation */}
              {[
                { dir: -1, icon: <ArrowBackIosNewIcon />, pos: 'left' },
                { dir: 1, icon: <ArrowForwardIosIcon />, pos: 'right' },
              ].map(({ dir, icon, pos }) => (
                <IconButton
                  key={pos}
                  onClick={() => setActiveImg(i => (i + dir + images.length) % images.length)}
                  sx={{
                    position: 'absolute', top: '50%', [pos]: 12,
                    transform: 'translateY(-50%)',
                    bgcolor: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(8px)',
                    '&:hover': { bgcolor: '#FFF' },
                  }}
                >
                  {icon}
                </IconButton>
              ))}
              {/* Badge overlay */}
              {vehicle.riskLevel !== 'high' && (
                <Box sx={{ position: 'absolute', bottom: 16, left: 16 }}>
                  <Chip
                    icon={<VerifiedIcon sx={{ fontSize: 14, color: '#fff !important' }} />}
                    label="Insured & Certified"
                    sx={{ bgcolor: '#00C896', color: '#fff', fontWeight: 700, boxShadow: '0 4px 12px rgba(0,200,150,0.4)' }}
                  />
                </Box>
              )}
              <Typography variant="caption" sx={{
                position: 'absolute', bottom: 12, right: 12,
                bgcolor: 'rgba(0,0,0,0.55)', color: '#fff', px: 1.2, py: 0.4, borderRadius: '6px',
              }}>
                {activeImg + 1} / {images.length}
              </Typography>
            </Box>

            {/* Thumbnail Strip */}
            <Box sx={{ display: 'flex', gap: 1.5, mb: 3 }}>
              {images.map((img, i) => (
                <Box
                  key={i}
                  component="img"
                  src={img}
                  onClick={() => setActiveImg(i)}
                  sx={{
                    width: 80, height: 60, borderRadius: '10px', objectFit: 'cover',
                    cursor: 'pointer', border: `2px solid ${i === activeImg ? '#0A1628' : 'transparent'}`,
                    opacity: i === activeImg ? 1 : 0.65,
                    transition: 'all 0.2s ease',
                    '&:hover': { opacity: 1 },
                  }}
                />
              ))}
            </Box>

            {/* Tabbed Specs */}
            <Paper sx={{ borderRadius: '16px', overflow: 'hidden' }}>
              <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ borderBottom: '1px solid #E2E8F0', px: 2 }}>
                <Tab label="Technical Specs" />
                <Tab label="Odometer & Mileage" />
                <Tab label="Condition History" />
              </Tabs>

              <Box sx={{ p: 3 }}>
                {/* Tab 1: Technical Specs */}
                {activeTab === 0 && (
                  <Grid container spacing={2}>
                    {[
                      ['Transmission', vehicle.specs.transmission],
                      ['Fuel Type', vehicle.specs.fuelType],
                      ['Body Type', vehicle.specs.bodyType],
                      ['Color', vehicle.specs.color],
                      ['Seats', vehicle.specs.seats],
                      ['Doors', vehicle.specs.doors],
                      ['Engine', vehicle.specs.engineSize],
                      ['Horsepower', `${vehicle.specs.horsepower} hp`],
                    ].map(([label, value]) => (
                      <Grid key={String(label)} size={{ xs: 6, sm: 4 }}>
                        <Box sx={{ p: 1.5, bgcolor: '#F8FAFC', borderRadius: '10px' }}>
                          <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
                          <Typography variant="body2" fontWeight={600}>{value}</Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                )}

                {/* Tab 2: Odometer */}
                {activeTab === 1 && (
                  <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                      <Box sx={{ p: 2, bgcolor: '#EFF6FF', borderRadius: '14px' }}>
                        <SpeedIcon sx={{ fontSize: 36, color: '#3B82F6' }} />
                      </Box>
                      <Box>
                        <Typography variant="h4" fontWeight={800}>{vehicle.odometer.toLocaleString()} km</Typography>
                        <Typography color="text.secondary">Verified Odometer Reading</Typography>
                      </Box>
                    </Box>
                    <Box sx={{ p: 2, bgcolor: '#E8FDF7', borderRadius: '12px', border: '1px solid #00C896', mb: 2 }}>
                      <Typography variant="body2" fontWeight={600} color="success.dark">
                        ✅ Odometer verified by InsureDrive inspection team on {new Date(vehicle.updatedAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">{vehicle.description}</Typography>
                  </Box>
                )}

                {/* Tab 3: Condition History */}
                {activeTab === 2 && (
                  <Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {vehicle.serviceHistory.length} service records on file:
                    </Typography>
                    <List dense disablePadding>
                      {vehicle.serviceHistory.map((record, i) => (
                        <Box key={i}>
                          <ListItem disableGutters>
                            <ListItemIcon sx={{ minWidth: 36 }}>
                              <CheckCircleIcon sx={{ fontSize: 18, color: '#00C896' }} />
                            </ListItemIcon>
                            <ListItemText
                              primary={<Typography variant="body2" fontWeight={600}>{record.description}</Typography>}
                              secondary={`${new Date(record.date).toLocaleDateString()} · ${record.mileageAtService.toLocaleString()} km`}
                            />
                          </ListItem>
                          {i < vehicle.serviceHistory.length - 1 && <Divider sx={{ ml: 4.5 }} />}
                        </Box>
                      ))}
                    </List>
                  </Box>
                )}
              </Box>
            </Paper>
          </Grid>

          {/* Right: Title + Insurance Selector */}
          <Grid size={{ xs: 12, lg: 5 }}>
            <Box sx={{ position: 'sticky', top: 80 }}>
              {/* Title */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="h4" fontWeight={800}>
                  {vehicle.year} {vehicle.make} {vehicle.model}
                </Typography>
                <Typography color="text.secondary" sx={{ mb: 1 }}>
                  {vehicle.specs.bodyType} · VIN: {vehicle.vin}
                </Typography>
                <Typography variant="h4" fontWeight={800} sx={{ color: '#0A1628' }}>
                  ${vehicle.salePrice.toLocaleString()}
                </Typography>
              </Box>

              {/* Insurance Selector */}
              <Paper sx={{ p: 2.5, borderRadius: '20px', mb: 2 }}>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 0.5 }}>Select Insurance Coverage</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
                  Choose the plan that's right for you.
                </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {(['basic', 'comprehensive', 'premium'] as InsuranceTier[]).map(tier => {
                    const pkg = packages.find(p => p.tier === tier);
                    const cfg = TIER_CONFIG[tier];
                    const isSelected = selectedTier === tier;
                    const isDisabled = !pkg?.isEnabled;

                    return (
                      <Box
                        key={tier}
                        onClick={() => !isDisabled && setSelectedTier(tier)}
                        className={tier === 'premium' && isSelected ? 'premium-glow' : ''}
                        sx={{
                          p: 2, borderRadius: '14px',
                          border: `2px solid ${isSelected ? cfg.color : '#E2E8F0'}`,
                          bgcolor: isSelected ? cfg.bg : '#FAFAFA',
                          cursor: isDisabled ? 'not-allowed' : 'pointer',
                          opacity: isDisabled ? 0.45 : 1,
                          transition: 'all 0.2s ease',
                          position: 'relative',
                          '&:hover': { borderColor: isDisabled ? '#E2E8F0' : cfg.color },
                        }}
                      >
                        {tier === 'premium' && !isDisabled && (
                          <Chip
                            icon={<StarIcon sx={{ fontSize: 12, color: '#fff !important' }} />}
                            label="Best Value"
                            size="small"
                            sx={{
                              position: 'absolute', top: -10, right: 12,
                              bgcolor: '#00C896', color: '#fff', fontWeight: 700,
                              fontSize: '0.65rem', height: 20,
                              boxShadow: '0 2px 8px rgba(0,200,150,0.5)',
                            }}
                          />
                        )}

                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <Box>
                            <Typography variant="subtitle1" fontWeight={700} sx={{ color: isDisabled ? '#94A3B8' : '#0F172A' }}>
                              {cfg.label}
                            </Typography>
                            <Typography variant="caption" sx={{ color: cfg.color }}>
                              {isDisabled ? 'Not available for this vehicle' : cfg.description}
                            </Typography>
                          </Box>
                          <Box sx={{ textAlign: 'right' }}>
                            {!isDisabled && (
                              <>
                                <Typography variant="h6" fontWeight={800} sx={{ color: cfg.color, lineHeight: 1 }}>
                                  ${pkg?.monthlyPremium}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">/month</Typography>
                              </>
                            )}
                            {isDisabled && <LockIcon sx={{ color: '#CBD5E1', fontSize: 20 }} />}
                          </Box>
                        </Box>

                        {!isDisabled && pkg && isSelected && (
                          <List dense disablePadding sx={{ mt: 1.5 }}>
                            {pkg.features.slice(0, 4).map((f, i) => (
                              <ListItem key={i} disableGutters sx={{ py: 0.25 }}>
                                <ListItemIcon sx={{ minWidth: 22 }}>
                                  <CheckCircleIcon sx={{ fontSize: 14, color: cfg.color }} />
                                </ListItemIcon>
                                <ListItemText primary={<Typography variant="caption" fontWeight={f.includes('7-Day') ? 700 : 400}>{f}</Typography>} />
                              </ListItem>
                            ))}
                            {tier === 'premium' && (
                              <ListItem disableGutters sx={{ py: 0.25, mt: 0.5 }}>
                                <Box sx={{
                                  display: 'flex', alignItems: 'center', gap: 0.5,
                                  bgcolor: '#00C896', color: '#fff', px: 1.5, py: 0.5,
                                  borderRadius: '8px', width: '100%',
                                }}>
                                  <ShieldIcon sx={{ fontSize: 14 }} />
                                  <Typography variant="caption" fontWeight={700}>
                                    Includes 7-Day Money-Back Return Policy
                                  </Typography>
                                </Box>
                              </ListItem>
                            )}
                          </List>
                        )}
                      </Box>
                    );
                  })}
                </Box>
              </Paper>

              {/* Summary */}
              {selectedPackage && (
                <Paper sx={{ p: 2.5, borderRadius: '16px', mb: 2, bgcolor: '#F8FAFC' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Order Summary</Typography>
                  {[
                    ['Vehicle Price', `$${vehicle.salePrice.toLocaleString()}`],
                    [`${TIER_CONFIG[selectedTier].label} Insurance (1 mo)`, `$${selectedPackage.monthlyPremium}`],
                    ['Tax & Fees (est.)', `$${Math.round(vehicle.salePrice * 0.10).toLocaleString()}`],
                  ].map(([label, val]) => (
                    <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2" color="text.secondary">{label}</Typography>
                      <Typography variant="body2" fontWeight={600}>{val}</Typography>
                    </Box>
                  ))}
                  <Divider sx={{ my: 1 }} />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography fontWeight={700}>Total</Typography>
                    <Typography fontWeight={800} sx={{ color: '#0A1628' }}>
                      ${(vehicle.salePrice + selectedPackage.monthlyPremium + Math.round(vehicle.salePrice * 0.10)).toLocaleString()}
                    </Typography>
                  </Box>
                </Paper>
              )}

              <Button
                variant="contained" color="primary" fullWidth size="large"
                onClick={() => navigate(`/customer/checkout/${vehicle.id}?tier=${selectedTier}`)}
                disabled={!selectedPackage?.isEnabled}
                sx={{ py: 1.8, borderRadius: '14px', fontSize: '1rem', fontWeight: 700 }}
              >
                🔒 Proceed to Secure Checkout
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Container>
    </CustomerLayout>
  );
}

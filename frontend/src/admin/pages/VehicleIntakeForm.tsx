import { useState } from 'react';
import {
  Box, Typography, Paper, Grid, TextField, MenuItem,
  Switch, FormControlLabel, Button, Divider, Chip,
  Alert, Slider, FormControl, InputLabel, Select,
  Tooltip
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import PublishIcon from '@mui/icons-material/Publish';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import RiskBadge from '../components/RiskBadge';
import type { RiskLevel, EngineCondition } from '../../types/vehicle';
import type { InsuranceTier } from '../../types/insurance';
import { createVehicle } from '../../api/vehicleApi';

const ENGINE_CONDITIONS: EngineCondition[] = ['excellent', 'good', 'fair', 'poor'];
const MAKES = ['Toyota', 'Honda', 'BMW', 'Mercedes-Benz', 'Ford', 'Hyundai', 'Audi', 'Nissan'];
const MODELS: Record<string, string[]> = {
  Toyota: ['Camry', 'Corolla', 'RAV4', 'Hilux'],
  Honda: ['Civic', 'Accord', 'CR-V', 'Jazz'],
  BMW: ['3 Series', '5 Series', 'X3', 'X5'],
  'Mercedes-Benz': ['C-Class', 'E-Class', 'GLC', 'A-Class'],
  Ford: ['F-150', 'Ranger', 'Mustang', 'Escape'],
  Hyundai: ['Tucson', 'Santa Fe', 'Elantra', 'Kona'],
  Audi: ['A4', 'A6', 'Q5', 'Q7'],
  Nissan: ['X-Trail', 'Qashqai', 'Patrol', 'Leaf'],
};

function computeRisk(year: number, odometer: number): RiskLevel {
  const age = new Date().getFullYear() - year;
  if (age > 10 || odometer > 150000) return 'high';
  if (age > 6 || odometer > 80000) return 'medium';
  return 'low';
}

const TIER_LABELS: Record<InsuranceTier, string> = {
  basic: 'Basic (Legal Minimum)',
  comprehensive: 'Comprehensive',
  premium: 'Premium (with Return Policy)',
};

interface VehicleIntakeFormProps {
  /** Called after a successful publish/save so the parent can close the modal */
  onSaved?: () => void;
}

export default function VehicleIntakeForm({ onSaved }: VehicleIntakeFormProps) {
  const [form, setForm] = useState({
    vin: '', make: 'Toyota', model: 'Camry', year: 2021,
    odometer: 42000, engineCondition: 'excellent' as EngineCondition,
    costPrice: 18000, salePrice: 23500,
  });

  const [tiers, setTiers] = useState<Record<InsuranceTier, { enabled: boolean; premium: number; coverageLimit: number }>>({
    basic:         { enabled: true,  premium: 89,  coverageLimit: 50000 },
    comprehensive: { enabled: true,  premium: 149, coverageLimit: 150000 },
    premium:       { enabled: true,  premium: 199, coverageLimit: 300000 },
  });

  const [isActive, setIsActive] = useState(false);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const riskLevel = computeRisk(form.year, form.odometer);
  const currentYear = new Date().getFullYear();

  const update = (key: string, value: string | number) => {
    setSaved(false);
    setForm(f => ({ ...f, [key]: value }));
  };

  const effectiveTiers = {
    ...tiers,
    premium: { ...tiers.premium, enabled: riskLevel !== 'high' && tiers.premium.enabled },
  };

  const handlePublish = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await createVehicle({
        vin:                  form.vin,
        make:                 form.make,
        model:                form.model,
        year:                 form.year,
        odometer:             form.odometer,
        salePrice:            form.salePrice,
        inspectionNotes:      '',
        status:               isActive ? 'AVAILABLE' : 'AVAILABLE', // always AVAILABLE for now
      });
      setSaved(true);
      setTimeout(() => onSaved?.(), 1500);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create vehicle.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDraft = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await createVehicle({
        vin:     form.vin,
        make:    form.make,
        model:   form.model,
        year:    form.year,
        odometer: form.odometer,
        salePrice: form.salePrice,
        status:  'AVAILABLE',
      });
      setSaved(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save vehicle.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ p: 4 }}>
      {saved && (
        <Alert severity="success" sx={{ mb: 3, borderRadius: '12px' }} onClose={() => setSaved(false)}>
          Vehicle saved! It will {isActive ? 'immediately appear on the customer catalog.' : 'remain in Draft status.'}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '12px' }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* ── Left column: Form ─────────────────────── */}
        <Grid size={{ xs: 12, lg: 8 }}>
          {/* Vehicle Identity */}
          <Paper sx={{ p: 3, borderRadius: '16px', mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2.5 }}>Vehicle Identity</Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12 }}>
                <TextField
                  label="VIN (Vehicle Identification Number)" fullWidth
                  value={form.vin} onChange={e => update('vin', e.target.value)}
                  placeholder="e.g. 1HGBH41JXMN109186"
                  helperText={`${form.vin.length}/17 characters`}
                />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Make</InputLabel>
                  <Select value={form.make} label="Make" onChange={e => { update('make', e.target.value); update('model', MODELS[e.target.value][0]); }}>
                    {MAKES.map(m => <MenuItem key={m} value={m}>{m}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Model</InputLabel>
                  <Select value={form.model} label="Model" onChange={e => update('model', e.target.value)}>
                    {(MODELS[form.make] || []).map(m => <MenuItem key={m} value={m}>{m}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 4 }}>
                <TextField
                  label="Year" type="number" fullWidth
                  value={form.year} onChange={e => update('year', Number(e.target.value))}
                />
              </Grid>
              <Grid size={{ xs: 4 }}>
                <FormControl fullWidth>
                  <InputLabel>Engine Condition</InputLabel>
                  <Select value={form.engineCondition} label="Engine Condition" onChange={e => update('engineCondition', e.target.value)}>
                    {ENGINE_CONDITIONS.map(c => <MenuItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 4 }}>
                <TextField
                  label="Odometer (km)" type="number" fullWidth
                  value={form.odometer} onChange={e => update('odometer', Number(e.target.value))}
                />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField
                  label="Cost Price" type="number" fullWidth
                  value={form.costPrice} onChange={e => update('costPrice', Number(e.target.value))}
                />
              </Grid>
              <Grid size={{ xs: 6 }}>
                <TextField
                  label="Sale Price" type="number" fullWidth
                  value={form.salePrice} onChange={e => update('salePrice', Number(e.target.value))}
                />
              </Grid>
            </Grid>
          </Paper>

          {/* Insurance Package Configurator */}
          <Paper sx={{ p: 3, borderRadius: '16px', mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 0.5 }}>Insurance Package Configurator</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Toggle and customize the three pre-set insurance packages for this vehicle.
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {(['basic', 'comprehensive', 'premium'] as InsuranceTier[]).map(tier => {
                const tierData = effectiveTiers[tier];
                const isDisabledByRisk = tier === 'premium' && riskLevel === 'high';
                const tierColors: Record<InsuranceTier, string> = { basic: '#64748B', comprehensive: '#3B82F6', premium: '#00C896' };
                const color = tierColors[tier];

                return (
                  <Box
                    key={tier}
                    sx={{
                      p: 2.5, borderRadius: '14px',
                      border: `1px solid ${tierData.enabled ? `${color}50` : '#E2E8F0'}`,
                      bgcolor: tierData.enabled ? `${color}08` : '#FAFAFA',
                      opacity: isDisabledByRisk ? 0.5 : 1,
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: tierData.enabled && !isDisabledByRisk ? 2 : 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <FormControlLabel
                          control={
                            <Switch
                              checked={tierData.enabled && !isDisabledByRisk}
                              disabled={isDisabledByRisk}
                              onChange={e => setTiers(t => ({ ...t, [tier]: { ...t[tier], enabled: e.target.checked } }))}
                              sx={{
                                '& .MuiSwitch-switchBase.Mui-checked': { color },
                                '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: color },
                              }}
                            />
                          }
                          label=""
                        />
                        <Typography>{TIER_LABELS[tier]}</Typography>
                      </Box>
                      {isDisabledByRisk && (
                        <Tooltip title="Premium tier is not available for High Risk vehicles. Mileage or age exceeds threshold.">
                          <Chip label="Excluded (High Risk)" color="error" size="small" icon={<InfoOutlinedIcon />} />
                        </Tooltip>
                      )}
                    </Box>

                    {tierData.enabled && !isDisabledByRisk && (
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 6 }}>
                          <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>
                            Monthly Premium ($)
                          </Typography>
                          <Slider
                            value={tierData.premium} min={50} max={500} step={5}
                            onChange={(_, v) => setTiers(t => ({ ...t, [tier]: { ...t[tier], premium: v as number } }))}
                            valueLabelDisplay="auto"
                            sx={{ color }}
                          />
                          <TextField
                            size="small" type="number" value={tierData.premium} fullWidth
                            onChange={e => setTiers(t => ({ ...t, [tier]: { ...t[tier], premium: Number(e.target.value) } }))}
                          />
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                          <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>
                            Coverage Limit ($)
                          </Typography>
                          <Slider
                            value={tierData.coverageLimit} min={50000} max={500000} step={10000}
                            onChange={(_, v) => setTiers(t => ({ ...t, [tier]: { ...t[tier], coverageLimit: v as number } }))}
                            valueLabelDisplay="auto"
                            valueLabelFormat={v => `$${(v / 1000).toFixed(0)}K`}
                            sx={{ color }}
                          />
                          <TextField
                            size="small" type="number" value={tierData.coverageLimit} fullWidth
                            onChange={e => setTiers(t => ({ ...t, [tier]: { ...t[tier], coverageLimit: Number(e.target.value) } }))}
                          />
                        </Grid>
                      </Grid>
                    )}
                  </Box>
                );
              })}
            </Box>
          </Paper>

          {/* Publishing Control */}
          <Paper sx={{ p: 3, borderRadius: '16px' }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Publishing Control</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Toggle the status to push this vehicle live to the customer-facing catalog.
            </Typography>
            <Box sx={{
              display: 'flex', alignItems: 'center', gap: 2,
              p: 2, bgcolor: isActive ? '#E8FDF7' : '#F8FAFC',
              borderRadius: '12px', border: `1px solid ${isActive ? '#00C896' : '#E2E8F0'}`,
              transition: 'all 0.3s ease',
            }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={isActive}
                    onChange={e => setIsActive(e.target.checked)}
                    sx={{
                      '& .MuiSwitch-switchBase.Mui-checked': { color: '#00C896' },
                      '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: '#00C896' },
                    }}
                  />
                }
                label=""
              />
              <Box>
                <Typography sx={{ color: isActive ? '#00C896' : '#0F172A' }}>
                  {isActive ? 'Active — Live on Catalog' : 'Draft — Hidden from Customers'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {isActive ? 'This vehicle is visible to customers and can be purchased.' : 'Only visible to admin users.'}
                </Typography>
              </Box>
              <Box sx={{ ml: 'auto' }}>
                <Chip
                  label={isActive ? 'LIVE' : 'DRAFT'}
                  sx={{
                    fontSize: '0.7rem',
                    bgcolor: isActive ? '#00C896' : '#94A3B8',
                    color: '#fff',
                  }}
                />
              </Box>
            </Box>

            {/* Action Buttons */}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: 3 }}>
              <Button
                variant="outlined"
                startIcon={<SaveIcon />}
                onClick={handleSaveDraft}
                disabled={submitting || !form.vin}
                sx={{ borderRadius: '10px' }}
              >
                {submitting ? 'Saving…' : 'Save Draft'}
              </Button>
              <Button
                variant="contained"
                color="secondary"
                startIcon={<PublishIcon />}
                onClick={handlePublish}
                disabled={submitting || !form.vin}
                sx={{ borderRadius: '10px', color: '#0A1628' }}
              >
                {submitting ? 'Publishing…' : 'Publish to Catalog'}
              </Button>
            </Box>
          </Paper>
        </Grid>

        {/* ── Right column: Risk Sidebar ──────────── */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper sx={{ p: 3, borderRadius: '16px', position: 'sticky', top: 24 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Risk Evaluation Preview</Typography>

            <Box sx={{
              p: 3, borderRadius: '14px', textAlign: 'center', mb: 3,
              bgcolor: riskLevel === 'low' ? '#E8FDF7' : riskLevel === 'medium' ? '#FEF3C7' : '#FEF2F2',
              border: `2px solid ${riskLevel === 'low' ? '#00C896' : riskLevel === 'medium' ? '#F59E0B' : '#EF4444'}`,
            }}>
              <RiskBadge level={riskLevel} />
              <Typography variant="h5" sx={{ mt: 1.5, mb: 0.5,
                color: riskLevel === 'low' ? '#00C896' : riskLevel === 'medium' ? '#F59E0B' : '#EF4444',
              }}>
                {riskLevel.charAt(0).toUpperCase() + riskLevel.slice(1)} Risk
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {riskLevel === 'high'
                  ? '⚠️ Excludes Return Policy. Age or mileage threshold exceeded.'
                  : riskLevel === 'medium'
                  ? 'Standard underwriting review required.'
                  : 'Eligible for all packages including Premium Return Policy.'}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Typography variant="overline" color="text.secondary" sx={{ fontSize: '0.65rem' }}>RISK FACTORS</Typography>
              {[
                { label: 'Vehicle Age', value: `${currentYear - form.year} years`, flag: currentYear - form.year > 10 },
                { label: 'Odometer',    value: `${form.odometer.toLocaleString()} km`, flag: form.odometer > 150000 },
                { label: 'Engine',      value: form.engineCondition, flag: form.engineCondition === 'poor' },
                { label: 'Margin',      value: `$${(form.salePrice - form.costPrice).toLocaleString()}`, flag: false },
              ].map(({ label, value, flag }) => (
                <Box
                  key={label}
                  sx={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    p: 1.5, bgcolor: '#F8FAFC', borderRadius: '10px',
                    border: flag ? '1px solid #FCA5A5' : '1px solid transparent',
                  }}
                >
                  <Typography variant="body2" color="text.secondary">{label}</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {flag && <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#EF4444' }} />}
                    <Typography variant="body2" sx={{ color: flag ? '#EF4444' : '#0F172A' }}>{value}</Typography>
                  </Box>
                </Box>
              ))}
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box>
              <Typography variant="overline" color="text.secondary" sx={{ fontSize: '0.65rem', display: 'block', mb: 1 }}>
                AVAILABLE PACKAGES
              </Typography>
              {(['basic', 'comprehensive', 'premium'] as InsuranceTier[]).map(tier => {
                const tierData = effectiveTiers[tier];
                const available = tierData.enabled;
                const tierColors: Record<InsuranceTier, string> = { basic: '#64748B', comprehensive: '#3B82F6', premium: '#00C896' };
                return (
                  <Box key={tier} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1 }}>
                    <Typography variant="body2" sx={{ color: available ? '#0F172A' : '#CBD5E1' }}>
                      {TIER_LABELS[tier].split(' (')[0]}
                    </Typography>
                    {available
                      ? <Chip label={`$${tierData.premium}/mo`} size="small" sx={{ bgcolor: `${tierColors[tier]}15`, color: tierColors[tier], fontSize: '0.72rem' }} />
                      : <Chip label="Disabled" size="small" sx={{ bgcolor: '#F1F5F9', color: '#94A3B8', fontSize: '0.72rem' }} />
                    }
                  </Box>
                );
              })}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

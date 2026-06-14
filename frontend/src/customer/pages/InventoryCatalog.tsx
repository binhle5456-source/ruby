import { useState, useEffect, useMemo } from 'react';
import {
  Box, Container, Typography, Grid, TextField, Slider,
  FormControlLabel, Checkbox, MenuItem, Select,
  InputLabel, FormControl, InputAdornment, Divider, Chip,
  Paper, Button, CircularProgress, Alert
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import VerifiedIcon from '@mui/icons-material/Verified';
import ShieldIcon from '@mui/icons-material/Shield';
import TuneIcon from '@mui/icons-material/Tune';
import VehicleCard from '../components/VehicleCard';
import CustomerLayout from '../components/CustomerLayout';
import { getVehicles } from '../../api/vehicleApi';
import type { Vehicle } from '../../types/vehicle';

export default function InventoryCatalog() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);

  const [search, setSearch]         = useState('');
  const [selectedMake, setSelectedMake]   = useState('All');
  const [selectedBody, setSelectedBody]   = useState('All');
  const [priceRange, setPriceRange]       = useState<number[]>([0, 50000]);
  const [yearRange, setYearRange]         = useState<number[]>([2015, 2025]);
  const [only7Day, setOnly7Day]           = useState(false);

  useEffect(() => {
    getVehicles()
      .then(list => setVehicles(list.filter(v => v.status === 'available')))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const MAKES      = useMemo(() => ['All', ...Array.from(new Set(vehicles.map(v => v.make)))], [vehicles]);
  const BODY_TYPES = useMemo(() => ['All', ...Array.from(new Set(vehicles.map(v => v.specs.bodyType)))], [vehicles]);

  const filtered = useMemo(() => {
    return vehicles.filter(v => {
      const q = search.toLowerCase();
      if (q && !`${v.make} ${v.model} ${v.year}`.toLowerCase().includes(q)) return false;
      if (selectedMake !== 'All' && v.make !== selectedMake) return false;
      if (selectedBody !== 'All' && v.specs.bodyType !== selectedBody) return false;
      if (v.salePrice < priceRange[0] || v.salePrice > priceRange[1]) return false;
      if (v.year < yearRange[0] || v.year > yearRange[1]) return false;
      if (only7Day && v.riskLevel === 'high') return false;
      return true;
    });
  }, [vehicles, search, selectedMake, selectedBody, priceRange, yearRange, only7Day]);

  return (
    <CustomerLayout>
      {/* Hero Banner */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #0A1628 0%, #1E3A5F 60%, #0A2840 100%)',
          py: { xs: 6, md: 8 },
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {[...Array(3)].map((_, i) => (
          <Box key={i} sx={{
            position: 'absolute', borderRadius: '50%',
            bgcolor: 'rgba(0,212,170,0.06)',
            width: [300, 500, 700][i], height: [300, 500, 700][i],
            top: ['-100px', '-200px', '-300px'][i], right: ['-50px', '-150px', '-200px'][i],
          }} />
        ))}

        <Container maxWidth="xl" sx={{ position: 'relative' }}>
          <Box sx={{ maxWidth: 640 }}>
            <Chip
              icon={<VerifiedIcon sx={{ fontSize: 14, color: '#00D4AA !important' }} />}
              label="All vehicles Insured & Certified"
              sx={{ bgcolor: 'rgba(0,212,170,0.12)', color: '#00D4AA', border: '1px solid rgba(0,212,170,0.3)', mb: 2, fontWeight: 600 }}
            />
            <Typography variant="h2" sx={{ color: '#FFF', mb: 1.5, fontSize: { xs: '2rem', md: '2.8rem' } }}>
              Find Your Next<br />
              <Box component="span" sx={{ color: '#00D4AA' }}>Certified Vehicle</Box>
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, maxWidth: 480 }}>
              Every car comes with verified condition reports, transparent pricing,
              and optional 7-day money-back return protection.
            </Typography>
            <TextField
              placeholder="Search make, model, or year..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              fullWidth
              sx={{
                bgcolor: '#FFF', borderRadius: '12px',
                '& fieldset': { border: 'none' },
                boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
              }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#64748B' }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Box>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: '12px' }}>
            Could not load vehicles: {error}
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* Sidebar */}
          <Grid size={{ xs: 12, md: 3 }}>
            <Paper sx={{ p: 3, borderRadius: '16px', position: 'sticky', top: 80 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <TuneIcon sx={{ color: '#0A1628' }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Filters</Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <Box sx={{ mb: 2.5, p: 1.5, bgcolor: '#E8FDF7', borderRadius: '12px', border: '1px solid #00C896' }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={only7Day}
                      onChange={e => setOnly7Day(e.target.checked)}
                      sx={{ color: '#00C896', '&.Mui-checked': { color: '#00C896' } }}
                    />
                  }
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                      <ShieldIcon sx={{ fontSize: 16, color: '#00C896' }} />
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#00C896' }}>
                        7-Day Return Eligible
                      </Typography>
                    </Box>
                  }
                />
              </Box>

              <FormControl fullWidth size="small" sx={{ mb: 2.5 }}>
                <InputLabel>Make</InputLabel>
                <Select value={selectedMake} label="Make" onChange={e => setSelectedMake(e.target.value)} sx={{ borderRadius: '10px' }}>
                  {MAKES.map(m => <MenuItem key={m} value={m}>{m}</MenuItem>)}
                </Select>
              </FormControl>

              <FormControl fullWidth size="small" sx={{ mb: 2.5 }}>
                <InputLabel>Body Type</InputLabel>
                <Select value={selectedBody} label="Body Type" onChange={e => setSelectedBody(e.target.value)} sx={{ borderRadius: '10px' }}>
                  {BODY_TYPES.map(b => <MenuItem key={b} value={b}>{b}</MenuItem>)}
                </Select>
              </FormControl>

              <Box sx={{ mb: 2.5 }}>
                <Typography variant="body2" gutterBottom sx={{ fontWeight: 600 }}>Price Range</Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">${priceRange[0].toLocaleString()}</Typography>
                  <Typography variant="caption" color="text.secondary">${priceRange[1].toLocaleString()}</Typography>
                </Box>
                <Slider value={priceRange} min={0} max={50000} step={500}
                  onChange={(_, v) => setPriceRange(v as number[])} sx={{ color: '#0A1628' }} />
              </Box>

              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" gutterBottom sx={{ fontWeight: 600 }}>
                  Year: {yearRange[0]} – {yearRange[1]}
                </Typography>
                <Slider value={yearRange} min={2010} max={2025} step={1}
                  onChange={(_, v) => setYearRange(v as number[])} sx={{ color: '#0A1628' }} />
              </Box>

              <Button fullWidth variant="outlined"
                onClick={() => { setSearch(''); setSelectedMake('All'); setSelectedBody('All'); setPriceRange([0, 50000]); setYearRange([2015, 2025]); setOnly7Day(false); }}
                sx={{ borderRadius: '10px', borderColor: '#E2E8F0', color: '#64748B' }}>
                Clear All Filters
              </Button>
            </Paper>
          </Grid>

          {/* Vehicle Grid */}
          <Grid size={{ xs: 12, md: 9 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {loading ? 'Loading...' : `${filtered.length} vehicles found`}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                {only7Day && <Chip label="7-Day Return" color="success" onDelete={() => setOnly7Day(false)} size="small" />}
                {selectedMake !== 'All' && <Chip label={selectedMake} onDelete={() => setSelectedMake('All')} size="small" />}
                {selectedBody !== 'All' && <Chip label={selectedBody} onDelete={() => setSelectedBody('All')} size="small" />}
              </Box>
            </Box>

            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                <CircularProgress sx={{ color: '#0A1628' }} />
              </Box>
            ) : filtered.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <Typography variant="h6" color="text.secondary">No vehicles match your filters.</Typography>
                <Button variant="text" onClick={() => { setSearch(''); setSelectedMake('All'); setSelectedBody('All'); }}>
                  Clear filters
                </Button>
              </Box>
            ) : (
              <Grid container spacing={2.5}>
                {filtered.map((vehicle, i) => (
                  <Grid key={vehicle.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                    <VehicleCard
                      vehicle={vehicle}
                      animationClass={`animate-fadeInUp stagger-${Math.min(i + 1, 6)}`}
                    />
                  </Grid>
                ))}
              </Grid>
            )}
          </Grid>
        </Grid>
      </Container>
    </CustomerLayout>
  );
}

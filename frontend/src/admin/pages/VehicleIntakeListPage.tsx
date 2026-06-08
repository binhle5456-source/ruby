import { useState, useEffect } from 'react';
import {
  Box, Typography, Button, Paper, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Chip,
  Dialog, DialogContent, DialogTitle, IconButton, Tooltip,
  TextField, InputAdornment, Stack, Avatar, CircularProgress,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import VisibilityIcon from '@mui/icons-material/Visibility';
import AdminLayout from '../components/AdminLayout';
import VehicleIntakeForm from './VehicleIntakeForm';
import { getVehicles } from '../../api/vehicleApi';
import type { Vehicle, RiskLevel, VehicleStatus } from '../../types/vehicle';

const RISK_COLOR: Record<RiskLevel, { bg: string; color: string; label: string }> = {
  low:    { bg: '#E8FDF7', color: '#00C896', label: 'Low' },
  medium: { bg: '#FEF3C7', color: '#F59E0B', label: 'Medium' },
  high:   { bg: '#FEF2F2', color: '#EF4444', label: 'High' },
};

const STATUS_COLOR: Record<VehicleStatus, { bg: string; color: string }> = {
  available:      { bg: '#E8FDF7', color: '#00C896' },
  sold:           { bg: '#EFF6FF', color: '#3B82F6' },
  pending_return: { bg: '#FEF3C7', color: '#F59E0B' },
  draft:          { bg: '#F1F5F9', color: '#94A3B8' },
};

export default function VehicleIntakeListPage() {
  const [open, setOpen]       = useState(false);
  const [search, setSearch]   = useState('');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  const loadVehicles = () => {
    setLoading(true);
    getVehicles()
      .then(setVehicles)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  const filtered = vehicles.filter(v =>
    `${v.make} ${v.model} ${v.vin} ${v.year}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <Box sx={{ p: 4 }}>
        {/* ── Page Header ───────────────────────────── */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700, color: '#0F172A' }}>
              Vehicle Intake
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              Manage registered vehicles and configure insurance packages
            </Typography>
          </Box>
          <Button
            id="btn-new-vehicle"
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setOpen(true)}
            sx={{
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #00D4AA 0%, #00B894 100%)',
              color: '#0A1628',
              fontWeight: 700,
              px: 3,
              py: 1.2,
              boxShadow: '0 4px 14px rgba(0, 212, 170, 0.35)',
              '&:hover': {
                background: 'linear-gradient(135deg, #00B894 0%, #00A381 100%)',
                boxShadow: '0 6px 20px rgba(0, 212, 170, 0.45)',
                transform: 'translateY(-1px)',
              },
              transition: 'all 0.2s ease',
            }}
          >
            New Vehicle
          </Button>
        </Box>

        {/* ── Stats Row ────────────────────────────── */}
        <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
          {[
            { label: 'Total Vehicles', value: vehicles.length, color: '#3B82F6' },
            { label: 'Available',      value: vehicles.filter(v => v.status === 'available').length, color: '#00C896' },
            { label: 'High Risk',      value: vehicles.filter(v => v.riskLevel === 'high').length,   color: '#EF4444' },
            { label: 'Draft',          value: vehicles.filter(v => v.status === 'draft').length,     color: '#94A3B8' },
          ].map(stat => (
            <Paper
              key={stat.label}
              sx={{
                flex: 1, p: 2.5, borderRadius: '14px',
                border: `1px solid ${stat.color}20`,
                background: `linear-gradient(135deg, ${stat.color}08 0%, ${stat.color}04 100%)`,
              }}
            >
              <Typography variant="h4" sx={{ fontWeight: 800, color: stat.color }}>{stat.value}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{stat.label}</Typography>
            </Paper>
          ))}
        </Stack>

        {/* ── Search Bar ───────────────────────────── */}
        <TextField
          id="search-vehicles"
          placeholder="Search by make, model, VIN or year…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          size="small"
          sx={{ mb: 2.5, width: 360 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: '#94A3B8', fontSize: 18 }} />
                </InputAdornment>
              ),
            },
          }}
        />

        {/* ── Table ────────────────────────────────── */}
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress sx={{ color: '#0A1628' }} />
          </Box>
        )}
        {!loading && (
        <TableContainer
          component={Paper}
          sx={{ borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}
        >
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                {['Vehicle', 'VIN', 'Year', 'Odometer', 'Risk', 'Status', 'Sale Price', ''].map(h => (
                  <TableCell
                    key={h}
                    sx={{ fontWeight: 700, fontSize: '0.75rem', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #E2E8F0' }}
                  >
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((v, idx) => {
                const risk   = RISK_COLOR[v.riskLevel];
                const status = STATUS_COLOR[v.status];
                return (
                  <TableRow
                    key={v.id}
                    sx={{
                      bgcolor: idx % 2 === 0 ? '#fff' : '#FAFBFC',
                      '&:hover': { bgcolor: '#F0FDF9' },
                      transition: 'background 0.15s ease',
                      '&:last-child td': { borderBottom: 0 },
                    }}
                  >
                    {/* Vehicle */}
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar
                          sx={{ width: 38, height: 38, bgcolor: '#E8FDF7', borderRadius: '10px' }}
                        >
                          <DirectionsCarIcon sx={{ color: '#00C896', fontSize: 20 }} />
                        </Avatar>
                        <Box>
                          <Typography sx={{ fontWeight: 600, fontSize: '0.875rem', color: '#0F172A', lineHeight: 1.2 }}>
                            {v.make} {v.model}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {v.engineCondition.charAt(0).toUpperCase() + v.engineCondition.slice(1)} condition
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>

                    {/* VIN */}
                    <TableCell>
                      <Typography sx={{ fontSize: '0.8rem', fontFamily: 'monospace', color: '#475569', letterSpacing: '0.02em' }}>
                        {v.vin}
                      </Typography>
                    </TableCell>

                    {/* Year */}
                    <TableCell>
                      <Typography sx={{ fontSize: '0.875rem', fontWeight: 600 }}>{v.year}</Typography>
                    </TableCell>

                    {/* Odometer */}
                    <TableCell>
                      <Typography sx={{ fontSize: '0.875rem', color: '#475569' }}>
                        {v.odometer.toLocaleString()} km
                      </Typography>
                    </TableCell>

                    {/* Risk */}
                    <TableCell>
                      <Chip
                        label={risk.label}
                        size="small"
                        sx={{ bgcolor: risk.bg, color: risk.color, fontWeight: 700, fontSize: '0.72rem', borderRadius: '8px' }}
                      />
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      <Chip
                        label={v.status.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
                        size="small"
                        sx={{ bgcolor: status.bg, color: status.color, fontWeight: 600, fontSize: '0.72rem', borderRadius: '8px' }}
                      />
                    </TableCell>

                    {/* Sale Price */}
                    <TableCell>
                      <Typography sx={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>
                        ${v.salePrice.toLocaleString()}
                      </Typography>
                    </TableCell>

                    {/* Actions */}
                    <TableCell align="right">
                      <Tooltip title="View / Edit">
                        <IconButton
                          size="small"
                          onClick={() => setOpen(true)}
                          sx={{
                            color: '#00C896',
                            bgcolor: '#E8FDF7',
                            borderRadius: '8px',
                            '&:hover': { bgcolor: '#00C896', color: '#fff' },
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}

              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <DirectionsCarIcon sx={{ fontSize: 48, color: '#CBD5E1', mb: 1 }} />
                    <Typography color="text.secondary">No vehicles found</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        )}
      </Box>

      {/* ── New Vehicle Modal ─────────────────────── */}
      <Dialog
        id="dialog-vehicle-intake"
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="xl"
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            borderRadius: '20px',
            maxHeight: '92vh',
            background: '#F1F5F9',
            overflow: 'hidden',
          },
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            px: 4, py: 2.5,
            bgcolor: '#0F172A',
            color: '#fff',
          }}
        >
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff' }}>
              Register New Vehicle
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
              Fill in the details below and publish to catalog
            </Typography>
          </Box>
          <IconButton
            onClick={() => setOpen(false)}
            sx={{ color: 'rgba(255,255,255,0.6)', '&:hover': { color: '#EF4444', bgcolor: 'rgba(239,68,68,0.1)' } }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ p: 0, overflowY: 'auto' }}>
          <VehicleIntakeForm onSaved={() => { setOpen(false); loadVehicles(); }} />
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

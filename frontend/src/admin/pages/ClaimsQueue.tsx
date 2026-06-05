import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Grid, Button, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TableSortLabel, Avatar, Tooltip, CircularProgress, Alert
} from '@mui/material';
import PendingIcon from '@mui/icons-material/Pending';
import WarningIcon from '@mui/icons-material/Warning';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import AdminLayout from '../components/AdminLayout';
import KpiCard from '../components/KpiCard';
import { getReturnRequests, getQueueStats } from '../../api/returnRequestApi';
import type { ReturnRequest, ReturnStatus } from '../../types/return-request';
import { RETURN_REASON_LABELS } from '../../types/return-request';

const STATUS_CONFIG: Record<ReturnStatus, { label: string; color: string; bg: string }> = {
  submitted:    { label: 'Submitted',    color: '#F59E0B', bg: '#FEF3C7' },
  under_review: { label: 'Under Review', color: '#3B82F6', bg: '#EFF6FF' },
  approved:     { label: 'Approved',     color: '#10B981', bg: '#D1FAE5' },
  rejected:     { label: 'Rejected',     color: '#EF4444', bg: '#FEF2F2' },
};

const URGENCY_COLOR = (score: number) => score >= 8 ? '#EF4444' : score >= 5 ? '#F59E0B' : '#10B981';

export default function ClaimsQueue() {
  const navigate = useNavigate();
  const [requests, setRequests]   = useState<ReturnRequest[]>([]);
  const [stats, setStats]         = useState({ pendingReviews: 0, urgentExpiringSoon: 0, totalRefundsThisMonth: 0, totalRefundValueThisMonth: 0 });
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [orderBy, setOrderBy]     = useState<'submittedAt' | 'urgencyScore' | 'daysElapsed'>('urgencyScore');
  const [order, setOrder]         = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    Promise.all([getReturnRequests(), getQueueStats()])
      .then(([reqs, st]) => { setRequests(reqs); setStats(st); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const sorted = [...requests].sort((a, b) => {
    const va = a[orderBy];
    const vb = b[orderBy];
    const cmp = typeof va === 'number' ? (va as number) - (vb as number) : String(va).localeCompare(String(vb));
    return order === 'desc' ? -cmp : cmp;
  });

  const handleSort = (col: typeof orderBy) => {
    if (orderBy === col) setOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setOrderBy(col); setOrder('desc'); }
  };

  return (
    <AdminLayout>
      <Box sx={{ p: 4 }}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Claims & Return Queue</Typography>
          <Typography color="text.secondary">Review and process pending vehicle return requests</Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3, borderRadius: '12px' }}>Could not load data: {error}</Alert>}

        <Grid container spacing={2.5} sx={{ mb: 4 }}>
          {[
            { label: 'Pending Reviews', value: stats.pendingReviews, sub: 'Awaiting action', color: '#EF4444', icon: <PendingIcon /> },
            { label: 'Urgent (Expiring Soon)', value: stats.urgentExpiringSoon, sub: 'Within 24h deadline', color: '#F59E0B', icon: <WarningIcon /> },
            { label: 'Refunds This Month', value: stats.totalRefundsThisMonth, sub: 'Approved returns', color: '#10B981', icon: <AccountBalanceWalletIcon /> },
            { label: 'Refund Value This Month', value: `$${stats.totalRefundValueThisMonth.toLocaleString()}`, sub: 'Total processed', color: '#3B82F6', icon: <AccountBalanceWalletIcon /> },
          ].map(({ label, value, sub, color, icon }) => (
            <Grid key={label} size={{ xs: 12, sm: 6, md: 3 }}>
              <KpiCard label={label} value={value} sub={sub} color={color} icon={icon} />
            </Grid>
          ))}
        </Grid>

        <Paper sx={{ borderRadius: '16px', overflow: 'hidden' }}>
          <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0' }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Work Queue</Typography>
          </Box>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress sx={{ color: '#0A1628' }} />
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                    {['REQUEST ID', 'CUSTOMER', 'VEHICLE / VIN', 'REASON'].map(h => (
                      <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.75rem', color: '#64748B', letterSpacing: '0.05em' }}>{h}</TableCell>
                    ))}
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', color: '#64748B', letterSpacing: '0.05em' }}>
                      <TableSortLabel active={orderBy === 'daysElapsed'} direction={orderBy === 'daysElapsed' ? order : 'desc'} onClick={() => handleSort('daysElapsed')}>
                        DAYS ELAPSED
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', color: '#64748B', letterSpacing: '0.05em' }}>
                      <TableSortLabel active={orderBy === 'urgencyScore'} direction={orderBy === 'urgencyScore' ? order : 'desc'} onClick={() => handleSort('urgencyScore')}>
                        URGENCY
                      </TableSortLabel>
                    </TableCell>
                    {['STATUS', 'ACTIONS'].map(h => (
                      <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.75rem', color: '#64748B', letterSpacing: '0.05em' }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sorted.map((req, i) => {
                    const statusCfg = STATUS_CONFIG[req.status];
                    return (
                      <TableRow key={req.id} className={i < 2 ? `animate-fadeInUp stagger-${i + 1}` : ''}
                        sx={{ '&:hover': { bgcolor: '#F8FAFC' }, transition: 'background-color 0.15s ease', borderLeft: req.urgencyScore >= 8 ? '3px solid #EF4444' : '3px solid transparent' }}>
                        <TableCell>
                          <Typography variant="body2" sx={{ color: '#3B82F6', fontFamily: 'monospace', fontWeight: 700 }}>
                            {req.id.toUpperCase()}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Avatar sx={{ width: 30, height: 30, fontSize: '0.75rem', fontWeight: 700, bgcolor: '#EFF6FF', color: '#3B82F6' }}>
                              {req.customerName.split(' ').map(n => n[0]).join('')}
                            </Avatar>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>{req.customerName}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{req.vehicleLabel}</Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>{req.vehicleVin}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{RETURN_REASON_LABELS[req.reason]}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: req.daysElapsed >= 5 ? '#EF4444' : req.daysElapsed >= 3 ? '#F59E0B' : '#10B981' }}>
                            {req.daysElapsed} days
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Tooltip title={`Urgency Score: ${req.urgencyScore}/10`}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: URGENCY_COLOR(req.urgencyScore) }} />
                              <Typography variant="body2" sx={{ fontWeight: 700, color: URGENCY_COLOR(req.urgencyScore) }}>
                                {req.urgencyScore}/10
                              </Typography>
                            </Box>
                          </Tooltip>
                        </TableCell>
                        <TableCell>
                          <Chip label={statusCfg.label} size="small"
                            sx={{ bgcolor: statusCfg.bg, color: statusCfg.color, fontWeight: 600, fontSize: '0.72rem' }} />
                        </TableCell>
                        <TableCell>
                          <Button size="small" variant="outlined" endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                            onClick={() => navigate(`/admin/audit/${req.id}`)}
                            sx={{ borderRadius: '8px', fontSize: '0.75rem', py: 0.5 }}>
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Box>
    </AdminLayout>
  );
}

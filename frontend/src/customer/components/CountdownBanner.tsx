import { useState, useEffect } from 'react';
import { Box, Typography, LinearProgress, Tooltip } from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import SpeedIcon from '@mui/icons-material/Speed';
import type { Policy } from '../../types/policy';
import { getDaysRemainingInReturnWindow, getCurrentOdometer } from '../../utils/policyUtils';

interface CountdownBannerProps {
  policy: Policy;
}

export default function CountdownBanner({ policy }: CountdownBannerProps) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  const startDate = new Date(policy.startDate).getTime();
  const endDate = startDate + policy.package.returnWindowDays * 24 * 60 * 60 * 1000;
  const kmDriven = getCurrentOdometer(policy) - policy.vehicle.odometer;
  const kmRemaining = Math.max(0, policy.package.returnMileageLimit - kmDriven);
  const kmProgress = Math.min(100, (kmDriven / policy.package.returnMileageLimit) * 100);
  const daysTotal = policy.package.returnWindowDays;
  const daysRemaining = getDaysRemainingInReturnWindow(policy);
  const timeProgress = Math.min(100, ((daysTotal - daysRemaining) / daysTotal) * 100);

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, endDate - Date.now());
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft({ days: d, hours: h, minutes: m, seconds: s });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endDate]);

  const isExpiringSoon = daysRemaining <= 1;

  return (
    <Box
      sx={{
        background: isExpiringSoon
          ? 'linear-gradient(135deg, #7F1D1D 0%, #991B1B 100%)'
          : 'linear-gradient(135deg, #0A1628 0%, #1E3A5F 100%)',
        borderRadius: '16px',
        p: 3,
        color: '#fff',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative glow */}
      <Box sx={{
        position: 'absolute', top: -40, right: -40, width: 150, height: 150,
        borderRadius: '50%', bgcolor: 'rgba(0,212,170,0.12)', pointerEvents: 'none',
      }} />

      <Typography variant="overline" sx={{ color: '#00D4AA', letterSpacing: '0.12em', fontSize: '0.7rem' }}>
        🛡️ 7-Day Risk-Free Return Window
      </Typography>

      {/* Timer */}
      <Box sx={{ display: 'flex', gap: 2, mt: 1.5, mb: 2 }}>
        {[
          { value: timeLeft.days, label: 'Days' },
          { value: timeLeft.hours, label: 'Hours' },
          { value: timeLeft.minutes, label: 'Min' },
          { value: timeLeft.seconds, label: 'Sec' },
        ].map(({ value, label }) => (
          <Box key={label} sx={{ textAlign: 'center' }}>
            <Box
              sx={{
                bgcolor: 'rgba(255,255,255,0.12)',
                borderRadius: '10px',
                px: 1.5,
                py: 0.5,
                minWidth: 52,
                border: '1px solid rgba(255,255,255,0.15)',
                animation: 'countdown-tick 1s ease infinite',
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                {String(value).padStart(2, '0')}
              </Typography>
            </Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.65rem' }}>
              {label}
            </Typography>
          </Box>
        ))}
        <Box sx={{ display: 'flex', alignItems: 'center', ml: 1 }}>
          <AccessTimeIcon sx={{ color: '#00D4AA', mr: 1 }} />
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
            remaining in your<br /><strong>risk-free window</strong>
          </Typography>
        </Box>
      </Box>

      {/* Time Progress */}
      <Box sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            ⏱ Time Elapsed
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            {daysTotal - daysRemaining}/{daysTotal} days
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={timeProgress}
          sx={{
            height: 6, borderRadius: 3,
            bgcolor: 'rgba(255,255,255,0.12)',
            '& .MuiLinearProgress-bar': {
              bgcolor: isExpiringSoon ? '#EF4444' : '#00D4AA',
              borderRadius: 3,
            },
          }}
        />
      </Box>

      {/* KM Progress */}
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <SpeedIcon sx={{ fontSize: 14, color: 'rgba(255,255,255,0.7)' }} />
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              Mileage Used
            </Typography>
          </Box>
          <Tooltip title={`${kmRemaining} km remaining in your return window`}>
            <Typography variant="caption" sx={{ color: kmRemaining < 100 ? '#EF4444' : '#00D4AA', fontWeight: 700, cursor: 'help' }}>
              {kmDriven} / {policy.package.returnMileageLimit} km — {kmRemaining} km left
            </Typography>
          </Tooltip>
        </Box>
        <LinearProgress
          variant="determinate"
          value={kmProgress}
          sx={{
            height: 6, borderRadius: 3,
            bgcolor: 'rgba(255,255,255,0.12)',
            '& .MuiLinearProgress-bar': {
              bgcolor: kmProgress > 80 ? '#EF4444' : '#F59E0B',
              borderRadius: 3,
            },
          }}
        />
      </Box>
    </Box>
  );
}

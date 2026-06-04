import { Box, Typography,  } from '@mui/material';
import React from 'react';

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
  icon: React.ReactElement<any>;
  trend?: 'up' | 'down' | 'neutral';
}

export default function KpiCard({ label, value, sub, color = '#0A1628', icon, trend }: KpiCardProps) {
  return (
    <Box
      sx={{
        bgcolor: '#FFF',
        borderRadius: '16px',
        p: 2.5,
        border: '1px solid rgba(15,23,42,0.06)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 2,
        transition: 'all 0.2s ease',
        '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.1)', transform: 'translateY(-2px)' },
      }}
    >
      <Box
        sx={{
          width: 44, height: 44, borderRadius: '12px',
          bgcolor: `${color}15`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {React.cloneElement(icon, { sx: { color, fontSize: 22 } })}
      </Box>
      <Box>
        <Typography variant="caption" color="text.secondary" sx={{fontWeight:500, display: 'block'}}>
          {label}
        </Typography>
        <Typography variant="h5" sx={{fontWeight:800, color, lineHeight: 1.2 }}>
          {value}
        </Typography>
        {sub && (
          <Typography variant="caption" sx={{ color: '#94A3B8' }}>
            {trend === 'up' ? '↑ ' : trend === 'down' ? '↓ ' : ''}{sub}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

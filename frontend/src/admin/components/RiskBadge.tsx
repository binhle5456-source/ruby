import { Box, Chip } from '@mui/material';
import type { RiskLevel } from '../../types/vehicle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RemoveCircleIcon from '@mui/icons-material/RemoveCircle';

interface RiskBadgeProps {
  level: RiskLevel;
  showLabel?: boolean;
}

const RISK_CONFIG = {
  low:    { label: 'Low Risk',    color: '#00C896', bg: '#E8FDF7', icon: <CheckCircleIcon sx={{ fontSize: 14 }} /> },
  medium: { label: 'Medium Risk', color: '#F59E0B', bg: '#FEF3C7', icon: <RemoveCircleIcon sx={{ fontSize: 14 }} /> },
  high:   { label: '⚠️ High Risk', color: '#EF4444', bg: '#FEF2F2', icon: <WarningAmberIcon sx={{ fontSize: 14 }} /> },
};

export default function RiskBadge({ level, showLabel = true }: RiskBadgeProps) {
  const config = RISK_CONFIG[level];
  return (
    <Chip
      icon={config.icon}
      label={showLabel ? config.label : level.toUpperCase()}
      size="small"
      sx={{
        bgcolor: config.bg,
        color: config.color,
        border: `1px solid ${config.color}40`,
        fontWeight: 700,
        fontSize: '0.72rem',
        '& .MuiChip-icon': { color: `${config.color} !important` },
      }}
    />
  );
}

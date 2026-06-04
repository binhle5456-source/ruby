import { Box, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';
import type { ReturnStatus } from '../../types/return-request';

const STEPS: { key: ReturnStatus | string; label: string; subLabel: string }[] = [
  { key: 'submitted',    label: 'Submitted',    subLabel: 'Request received' },
  { key: 'under_review', label: 'Under Review', subLabel: 'Underwriter auditing' },
  { key: 'approved',     label: 'Approved',     subLabel: 'Refund initiated' },
];

interface StatusTrackerProps {
  status: ReturnStatus;
}

export default function StatusTracker({ status }: StatusTrackerProps) {
  const currentIdx = status === 'rejected'
    ? 2
    : STEPS.findIndex(s => s.key === status);

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
        {STEPS.map((step, idx) => {
          const isCompleted = idx < currentIdx;
          const isActive = idx === currentIdx && status !== 'rejected';
          const isFinal = idx === 2;
          const isRejected = isFinal && status === 'rejected';

          return (
            <Box key={step.key} sx={{ display: 'flex', alignItems: 'center', flex: idx < STEPS.length - 1 ? 1 : 'none' }}>
              {/* Node */}
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75 }}>
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: isRejected ? '#FEF2F2'
                      : isCompleted || isActive ? (status === 'approved' && isFinal ? '#E8FDF7' : '#EFF6FF')
                      : '#F1F5F9',
                    border: `2px solid ${
                      isRejected ? '#EF4444'
                      : isActive && status !== 'approved' ? '#3B82F6'
                      : isCompleted || (isActive && status === 'approved') ? '#00C896'
                      : '#E2E8F0'
                    }`,
                    transition: 'all 0.3s ease',
                    boxShadow: isActive ? '0 0 0 4px rgba(59,130,246,0.12)' : 'none',
                  }}
                >
                  {isRejected ? (
                    <ThumbDownIcon sx={{ fontSize: 20, color: '#EF4444' }} />
                  ) : isCompleted ? (
                    <CheckCircleIcon sx={{ fontSize: 20, color: '#00C896' }} />
                  ) : isActive ? (
                    isFinal && status === 'approved'
                      ? <ThumbUpIcon sx={{ fontSize: 20, color: '#00C896' }} />
                      : <HourglassTopIcon sx={{ fontSize: 20, color: '#3B82F6', animation: 'pulse 1.5s ease infinite' }} />
                  ) : (
                    <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#CBD5E1' }} />
                  )}
                </Box>

                <Box sx={{ textAlign: 'center', minWidth: 80 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: isActive || isCompleted ? 700 : 500,
                      color: isRejected ? '#EF4444'
                        : isActive ? '#0A1628'
                        : isCompleted ? '#00C896'
                        : '#94A3B8',
                      display: 'block',
                      fontSize: '0.75rem',
                    }}
                  >
                    {isRejected && isFinal ? 'Rejected' : step.label}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.65rem' }}>
                    {isRejected && isFinal ? 'Claim denied' : step.subLabel}
                  </Typography>
                </Box>
              </Box>

              {/* Connector */}
              {idx < STEPS.length - 1 && (
                <Box
                  sx={{
                    flex: 1,
                    height: 2,
                    mx: 1,
                    mb: 4,
                    borderRadius: 2,
                    bgcolor: idx < currentIdx ? '#00C896' : '#E2E8F0',
                    transition: 'background-color 0.4s ease',
                    backgroundImage: idx < currentIdx
                      ? 'none'
                      : idx === currentIdx
                      ? 'linear-gradient(90deg, #3B82F6 50%, #E2E8F0 50%)'
                      : 'none',
                  }}
                />
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

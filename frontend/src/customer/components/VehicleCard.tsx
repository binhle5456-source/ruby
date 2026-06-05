import { Box, Card, CardMedia, CardContent, Typography, Chip, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import SpeedIcon from '@mui/icons-material/Speed';
import VerifiedIcon from '@mui/icons-material/Verified';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import type { Vehicle } from '../../types/vehicle';

interface VehicleCardProps {
  vehicle: Vehicle;
  animationClass?: string;
}

export default function VehicleCard({ vehicle, animationClass = '' }: VehicleCardProps) {
  const isPremiumEligible = vehicle.riskLevel !== 'high';
  const riskColor = vehicle.riskLevel === 'low' ? 'success' : vehicle.riskLevel === 'medium' ? 'warning' : 'error';

  return (
    <Card
      className={`hover-lift ${animationClass}`}
      sx={{
        borderRadius: '16px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        position: 'relative',
      }}
    >
      {/* Trust Badge */}
      <Box sx={{ position: 'absolute', top: 12, left: 12, zIndex: 2, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {isPremiumEligible ? (
          <Chip
            icon={<VerifiedIcon sx={{ fontSize: 14, color: '#fff !important' }} />}
            label="Insured & Certified"
            size="small"
            sx={{
              bgcolor: '#00C896',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.7rem',
              height: 24,
              boxShadow: '0 2px 8px rgba(0,200,150,0.4)',
            }}
          />
        ) : (
          <Chip
            icon={<WarningAmberIcon sx={{ fontSize: 14, color: '#fff !important' }} />}
            label="Basic Coverage"
            size="small"
            sx={{
              bgcolor: '#F59E0B',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.7rem',
              height: 24,
            }}
          />
        )}
        {isPremiumEligible && (
          <Chip
            label="7-Day Return Eligible"
            size="small"
            sx={{
              bgcolor: 'rgba(0,200,150,0.15)',
              color: '#00C896',
              border: '1px solid rgba(0,200,150,0.4)',
              fontWeight: 600,
              fontSize: '0.65rem',
              height: 22,
              backdropFilter: 'blur(8px)',
            }}
          />
        )}
      </Box>

      {/* Risk level badge top-right */}
      <Box sx={{ position: 'absolute', top: 12, right: 12, zIndex: 2 }}>
        <Chip
          label={`${vehicle.riskLevel.toUpperCase()} RISK`}
          color={riskColor}
          size="small"
          sx={{ fontWeight: 700, fontSize: '0.65rem', height: 22 }}
        />
      </Box>

      <CardMedia
        component="img"
        height={200}
        image={vehicle.thumbnailUrl}
        alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
        sx={{ objectFit: 'cover' }}
      />

      <CardContent sx={{ p: 2.5, flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {/* Title */}
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2, fontSize: '1.05rem' }}>
            {vehicle.year} {vehicle.make} {vehicle.model}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {vehicle.specs.bodyType} · {vehicle.specs.transmission} · {vehicle.specs.color}
          </Typography>
        </Box>

        {/* Odometer */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <SpeedIcon sx={{ fontSize: 16, color: '#64748B' }} />
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            {vehicle.odometer.toLocaleString()} km
          </Typography>
        </Box>

        <Box sx={{ flexGrow: 1 }} />

        {/* Price */}
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mt: 'auto' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#0A1628' }}>
            ${vehicle.salePrice.toLocaleString()}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <LocalOfferIcon sx={{ fontSize: 14, color: '#64748B' }} />
            <Typography variant="caption" color="text.secondary">+ insurance</Typography>
          </Box>
        </Box>

        <Button
          component={Link}
          to={`/customer/vehicle/${vehicle.id}`}
          variant="contained"
          color="primary"
          fullWidth
          sx={{ mt: 0.5, py: 1.2, borderRadius: '10px', fontWeight: 600 }}
        >
          View Details
        </Button>
      </CardContent>
    </Card>
  );
}

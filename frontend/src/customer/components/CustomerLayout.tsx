import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AppBar, Toolbar, Box, Button, Container, Typography,
  Chip, Avatar, IconButton, Tooltip
} from '@mui/material';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import PolicyIcon from '@mui/icons-material/Policy';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import ShieldIcon from '@mui/icons-material/Shield';

interface CustomerLayoutProps {
  children: React.ReactNode;
}

export default function CustomerLayout({ children }: CustomerLayoutProps) {
  const location = useLocation();

  const navLinks = [
    { label: 'Browse Cars', path: '/customer', icon: <DirectionsCarIcon fontSize="small" /> },
    { label: 'My Policy', path: '/customer/policy', icon: <PolicyIcon fontSize="small" /> },
  ];

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#F8FAFC' }}>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          background: 'rgba(10,22,40,0.96)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <Toolbar sx={{ py: 1, px: { xs: 2, md: 4 } }}>
          {/* Logo */}
          <Link to="/customer" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Box
              sx={{
                width: 36, height: 36, borderRadius: '10px',
                background: 'linear-gradient(135deg, #00D4AA 0%, #00B894 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <ShieldIcon sx={{ color: '#0A1628', fontSize: 20 }} />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ color: '#FFF', lineHeight: 1.1, fontWeight: 800, fontSize: '1rem' }}>
                InsureDrive
              </Typography>
              <Typography variant="caption" sx={{ color: '#00D4AA', lineHeight: 1, fontSize: '0.65rem', letterSpacing: '0.08em' }}>
                app.insuredrive.com
              </Typography>
            </Box>
          </Link>

          <Box sx={{ flexGrow: 1 }} />

          {/* Nav Links */}
          <Box sx={{ display: 'flex', gap: 0.5, mr: 2 }}>
            {navLinks.map(link => {
              const active = location.pathname === link.path ||
                (link.path !== '/customer' && location.pathname.startsWith(link.path));
              return (
                <Button
                  key={link.path}
                  component={Link}
                  to={link.path}
                  startIcon={link.icon}
                  sx={{
                    color: active ? '#00D4AA' : 'rgba(255,255,255,0.75)',
                    bgcolor: active ? 'rgba(0,212,170,0.1)' : 'transparent',
                    border: active ? '1px solid rgba(0,212,170,0.3)' : '1px solid transparent',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.08)', color: '#FFF' },
                    borderRadius: '8px',
                    px: 2,
                    py: 0.75,
                    fontSize: '0.875rem',
                  }}
                >
                  {link.label}
                </Button>
              );
            })}
          </Box>

          {/* User */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Chip
              label="Switch to Admin"
              component={Link}
              to="/admin"
              clickable
              size="small"
              sx={{
                bgcolor: 'rgba(255,255,255,0.1)',
                color: 'rgba(255,255,255,0.7)',
                border: '1px solid rgba(255,255,255,0.15)',
                fontSize: '0.75rem',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.18)' },
              }}
            />
            <Tooltip title="Alex Thompson">
              <Avatar sx={{ width: 34, height: 34, bgcolor: '#00D4AA', color: '#0A1628', fontSize: '0.875rem', fontWeight: 700, cursor: 'pointer' }}>
                AT
              </Avatar>
            </Tooltip>
          </Box>
        </Toolbar>
      </AppBar>

      <Box component="main">
        {children}
      </Box>

      {/* Footer */}
      <Box
        component="footer"
        sx={{
          mt: 8,
          py: 4,
          borderTop: '1px solid #E2E8F0',
          bgcolor: '#FFF',
          textAlign: 'center',
        }}
      >
        <Container>
          <Typography variant="body2" color="text.secondary">
            © 2026 InsureDrive · Insured & Certified Used Cars · All rights reserved.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}

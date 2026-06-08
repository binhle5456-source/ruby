import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Box, Typography, List, ListItemButton, ListItemIcon, ListItemText,
  Avatar, Chip, Divider, Tooltip
} from '@mui/material';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import AssignmentIcon from '@mui/icons-material/Assignment';
import FindInPageIcon from '@mui/icons-material/FindInPage';
import ShieldIcon from '@mui/icons-material/Shield';
import PeopleIcon from '@mui/icons-material/People';
import LogoutIcon from '@mui/icons-material/Logout';
import { getQueueStats } from '../../api/returnRequestApi';
import type { QueueStats } from '../../api/returnRequestApi';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const location = useLocation();
  const [stats, setStats] = useState<QueueStats | null>(null);

  useEffect(() => {
    getQueueStats().then(setStats).catch(console.error);
  }, []);

  const NAV_ITEMS = [
    { label: 'Vehicle Intake', path: '/admin', icon: <DirectionsCarIcon />, exact: true },
    { label: 'Claims Queue', path: '/admin/claims', icon: <AssignmentIcon />, badge: stats?.pendingReviews || 0 },
    { label: 'Return Audit', path: '/admin/audit', icon: <FindInPageIcon /> },
  ];

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#F1F5F9' }}>
      {/* Sidebar */}
      <Box
        sx={{
          width: 240,
          flexShrink: 0,
          background: 'linear-gradient(180deg, #0F172A 0%, #1E293B 100%)',
          display: 'flex',
          flexDirection: 'column',
          position: 'fixed',
          left: 0, top: 0, bottom: 0,
          zIndex: 100,
          borderRight: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {/* Logo */}
        <Box sx={{ px: 3, py: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
            <Box sx={{
              width: 34, height: 34, borderRadius: '10px',
              background: 'linear-gradient(135deg, #00D4AA 0%, #00B894 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <ShieldIcon sx={{ color: '#0F172A', fontSize: 18 }} />
            </Box>
            <Box>
              <Typography sx={{ color: '#FFF', fontWeight: 800, fontSize: '0.95rem', lineHeight: 1.1 }}>InsureDrive</Typography>
              <Typography sx={{ color: '#00D4AA', fontSize: '0.6rem', letterSpacing: '0.1em' }}>ADMIN CONSOLE</Typography>
            </Box>
          </Box>
          <Typography sx={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.65rem', mt: 0.5 }}>admin.insuredrive.com</Typography>
        </Box>

        <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', mx: 2 }} />

        {/* Navigation */}
        <Box sx={{ flexGrow: 1, py: 2, px: 1.5 }}>
          <Typography sx={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', px: 1.5, mb: 1 }}>
            WORKSPACE
          </Typography>
          <List dense disablePadding>
            {NAV_ITEMS.map(item => {
              const active = item.exact
                ? location.pathname === item.path
                : location.pathname.startsWith(item.path);
              return (
                <ListItemButton
                  key={item.path}
                  component={Link}
                  to={item.path}
                  selected={active}
                  sx={{
                    borderRadius: '10px', mb: 0.5, px: 1.5,
                    color: active ? '#FFF' : 'rgba(255,255,255,0.55)',
                    bgcolor: active ? 'rgba(255,255,255,0.1)' : 'transparent',
                    '&.Mui-selected': { bgcolor: 'rgba(255,255,255,0.1)' },
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.07)', color: '#FFF' },
                    transition: 'all 0.15s ease',
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 34, color: active ? '#00D4AA' : 'rgba(255,255,255,0.45)' }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={<Typography sx={{ fontSize: '0.875rem', fontWeight: active ? 600 : 400 }}>{item.label}</Typography>}
                  />
                  {item.badge && (
                    <Chip
                      label={item.badge}
                      size="small"
                      sx={{ height: 18, fontSize: '0.65rem', bgcolor: '#EF4444', color: '#fff', fontWeight: 700 }}
                    />
                  )}
                </ListItemButton>
              );
            })}
          </List>

          <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 2, mx: 1 }} />

          <Typography sx={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', px: 1.5, mb: 1 }}>
            SWITCH PORTAL
          </Typography>
          <ListItemButton
            component={Link} to="/customer"
            sx={{
              borderRadius: '10px', px: 1.5,
              color: 'rgba(255,255,255,0.55)',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.07)', color: '#FFF' },
            }}
          >
            <ListItemIcon sx={{ minWidth: 34, color: 'rgba(255,255,255,0.45)' }}>
              <PeopleIcon />
            </ListItemIcon>
            <ListItemText primary={<Typography sx={{ fontSize: '0.875rem' }}>Customer Portal</Typography>} />
          </ListItemButton>
        </Box>

        {/* User */}
        <Box sx={{ p: 2, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Avatar sx={{ width: 34, height: 34, bgcolor: '#1E3A5F', fontSize: '0.8rem', fontWeight: 700 }}>JD</Avatar>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography sx={{ color: '#FFF', fontSize: '0.8rem', fontWeight: 600, lineHeight: 1.2 }}>
                James Donovan
              </Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem' }}>Underwriter</Typography>
            </Box>
            <Tooltip title="Logout">
              <LogoutIcon sx={{ color: 'rgba(255,255,255,0.35)', fontSize: 18, cursor: 'pointer', '&:hover': { color: '#EF4444' } }} />
            </Tooltip>
          </Box>
        </Box>
      </Box>

      {/* Main Content */}
      <Box sx={{ ml: '240px', flex: 1, minHeight: '100vh' }}>
        {children}
      </Box>
    </Box>
  );
}

import { MenuOutlined } from '@mui/icons-material'
import {
  AppBar,
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material'
import { alpha, type SxProps, type Theme } from '@mui/material/styles'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../auth/useAuth'

interface NavItem {
  to: string
  label: string
}

// Gornja traka po vodiču (odeljak 4): bela, sa donjom ivicom, bez senke.
// Aktivna stranica ima svetlu tirkiznu pozadinu. Ispod 900 px linkovi idu u fioku.
export default function Layout() {
  const { isAuthenticated, hasRole, clearSession } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const items: NavItem[] = [
    { to: '/locations', label: 'Lokacije' },
    ...(isAuthenticated ? [{ to: '/catches', label: 'Moj ulov' }, { to: '/profile', label: 'Profil' }] : []),
    // Privremeno, dok zahtev za autora ne pređe u karticu na profilu (vodič, odeljak 8)
    ...(hasRole('ribolovac', 'autor') ? [{ to: '/author-request', label: 'Zahtev za autora' }] : []),
    ...(hasRole('admin') ? [{ to: '/admin', label: 'Admin' }] : []),
    ...(!isAuthenticated
      ? [
          { to: '/login', label: 'Prijava' },
          { to: '/register', label: 'Registracija' },
        ]
      : []),
  ]

  const activeStyle: SxProps<Theme> = {
    '&.active': {
      bgcolor: (theme) => alpha(theme.palette.primary.main, 0.1),
      color: 'primary.main',
    },
  }

  async function logout() {
    setDrawerOpen(false)
    try {
      await api.post('/auth/logout')
    } catch {
      // Token je već nevažeći ili server ne radi: u pregledaču se svejedno odjavljujemo
    } finally {
      clearSession()
    }
  }

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{ bgcolor: 'background.paper', color: 'text.primary', borderBottom: 1, borderColor: 'divider' }}
      >
        <Container maxWidth="lg" disableGutters>
          <Toolbar sx={{ gap: 1 }}>
            <Typography
              variant="h6"
              component={NavLink}
              to="/"
              sx={{ color: 'primary.main', textDecoration: 'none', flexGrow: 1 }}
            >
              Ribolovne lokacije
            </Typography>

            <Box component="nav" aria-label="Glavni meni" sx={{ display: { xs: 'none', md: 'flex' }, gap: 0.5 }}>
              {items.map((item) => (
                <Button key={item.to} component={NavLink} to={item.to} color="inherit" sx={activeStyle}>
                  {item.label}
                </Button>
              ))}
              {isAuthenticated && (
                <Button color="inherit" onClick={() => void logout()}>
                  Odjava
                </Button>
              )}
            </Box>

            <IconButton
              edge="end"
              aria-label="Otvori meni"
              onClick={() => setDrawerOpen(true)}
              sx={{ display: { xs: 'inline-flex', md: 'none' } }}
            >
              <MenuOutlined />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>

      <Drawer anchor="right" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box component="nav" aria-label="Glavni meni" sx={{ width: 260, pt: 1 }}>
          <List>
            {items.map((item) => (
              <ListItemButton
                key={item.to}
                component={NavLink}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                sx={activeStyle}
              >
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
          {isAuthenticated && (
            <>
              <Divider />
              <List>
                <ListItemButton onClick={() => void logout()}>
                  <ListItemText primary="Odjava" />
                </ListItemButton>
              </List>
            </>
          )}
        </Box>
      </Drawer>

      <Container maxWidth="lg">
        <Box sx={{ py: 4 }}>
          <Outlet />
        </Box>
      </Container>
    </>
  )
}
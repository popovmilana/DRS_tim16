import { AppBar, Box, Button, Container, Toolbar, Typography } from '@mui/material'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export default function Layout() {
  const { isAuthenticated, hasRole, clearSession } = useAuth()

  return (
    <>
      <AppBar position="static" elevation={0}>
        <Toolbar sx={{ gap: 1 }}>
          <Typography variant="h6" component={NavLink} to="/" sx={{ color: 'inherit', textDecoration: 'none', flexGrow: 1 }}>
            Ribolovne lokacije
          </Typography>
          <Button color="inherit" component={NavLink} to="/locations">Lokacije</Button>
          {isAuthenticated && <Button color="inherit" component={NavLink} to="/catches">Moj ulov</Button>}
          {isAuthenticated && <Button color="inherit" component={NavLink} to="/profile">Profil</Button>}
          {hasRole('ribolovac', 'autor') && (<Button color="inherit" component={NavLink} to="/author-request">Zahtev za autora</Button>)}
          {hasRole('admin') && <Button color="inherit" component={NavLink} to="/admin">Admin</Button>}
          {isAuthenticated ? (
            <Button color="inherit" variant="outlined" onClick={clearSession}>Odjava</Button>
          ) : (
            <>
              <Button color="inherit" component={NavLink} to="/login">Prijava</Button>
              <Button color="inherit" variant="outlined" component={NavLink} to="/register">Registracija</Button>
            </>
          )}
        </Toolbar>
      </AppBar>
      <Container maxWidth="lg">
        <Box sx={{ py: 4 }}>
          <Outlet />
        </Box>
      </Container>
    </>
  )
}
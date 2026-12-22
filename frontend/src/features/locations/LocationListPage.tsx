// Celina 3: lista lokacija kao mreža kartica (vodič, odeljci 4, 6 i 8).
import { Alert, Box, Button, Snackbar, Stack } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api, { errorMessage } from '../../shared/api/client'
import type { FavoriteState, LocationSummary } from '../../shared/api/types'
import { useAuth } from '../../shared/auth/useAuth'
import LocationCard from '../../shared/components/LocationCard'
import PageHeader from '../../shared/components/PageHeader'
import PageState from '../../shared/components/PageState'

const grid = {
  display: 'grid',
  gap: { xs: 2, sm: 3 },
  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' },
}

export default function LocationListPage() {
  const { hasRole } = useAuth()
  const navigate = useNavigate()
  const route = useLocation()
  const [locations, setLocations] = useState<LocationSummary[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  // Poruka koju je poslala druga stranica, npr. posle brisanja lokacije
  const [success, setSuccess] = useState<string>((route.state as { message?: string } | null)?.message ?? '')

  const fetchLocations = useCallback(() => {
    return api
      .get<LocationSummary[]>('/locations')
      .then(({ data }) => setLocations(data))
      .catch((err) => setLoadError(errorMessage(err)))
  }, [])

  useEffect(() => {
    void fetchLocations()
  }, [fetchLocations])

  // Poruka se prikaže jednom; posle osvežavanja stranice ne treba da se vrati
  useEffect(() => {
    if (route.state) navigate(route.pathname, { replace: true, state: null })
  }, [route.state, route.pathname, navigate])

  function retry() {
    setLoadError(null)
    void fetchLocations()
  }

  async function toggleFavorite(location: LocationSummary) {
    setActionError(null)
    try {
      const { data } = location.is_favorite
        ? await api.delete<FavoriteState>(`/locations/${location.id}/favorite`)
        : await api.post<FavoriteState>(`/locations/${location.id}/favorite`)
      setLocations((current) =>
        current && current.map((item) => (item.id === location.id ? { ...item, is_favorite: data.is_favorite } : item)),
      )
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  const newLocation = hasRole('autor') ? (
    <Button variant="contained" component={Link} to="/locations/new">
      Nova lokacija
    </Button>
  ) : undefined

  return (
    <>
      <PageHeader title="Ribolovne lokacije" subtitle="Mesta za pecanje koja su objavili autori." action={newLocation} />

      <Stack spacing={3}>
        {actionError && (
          <Alert severity="error" onClose={() => setActionError(null)}>
            {actionError}
          </Alert>
        )}

        <PageState
          loading={!locations && !loadError}
          error={loadError}
          onRetry={retry}
          empty={locations?.length === 0 && 'Još nema objavljenih lokacija.'}
          emptyAction={newLocation}
        >
          <Box sx={grid}>
            {locations?.map((location) => (
              <LocationCard
                key={location.id}
                location={location}
                isFavorite={location.is_favorite}
                onToggleFavorite={() => void toggleFavorite(location)}
              />
            ))}
          </Box>
        </PageState>
      </Stack>

      <Snackbar
        open={Boolean(success)}
        autoHideDuration={4000}
        onClose={() => setSuccess('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setSuccess('')} sx={{ width: '100%' }}>
          {success}
        </Alert>
      </Snackbar>
    </>
  )
}

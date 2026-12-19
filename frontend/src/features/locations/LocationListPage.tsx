import { Alert, Button, Card, CardContent, Chip, CircularProgress, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../../shared/api/client'
import type { Location } from '../../shared/api/types'
import { useAuth } from '../../shared/auth/useAuth'

export default function LocationListPage() {
  const { hasRole } = useAuth()
  const [locations, setLocations] = useState<Location[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .get<Location[]>('/locations')
      .then((response) => setLocations(response.data))
      .catch((err) => setError(errorMessage(err)))
  }, [])

  if (error) return <Alert severity="error">{error}</Alert>
  if (!locations) return <CircularProgress />

  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4">Ribolovne lokacije</Typography>
        {hasRole('autor') && (
          <Button variant="contained" component={Link} to="/locations/new">Nova lokacija</Button>
        )}
      </Stack>
      {locations.length === 0 && <Typography color="text.secondary">Jos nema lokacija.</Typography>}
      {locations.map((location) => (
        <Card key={location.id} variant="outlined">
          <CardContent>
            <Typography variant="h6" component={Link} to={`/locations/${location.id}`} sx={{ color: 'inherit' }}>
              {location.name}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Chip size="small" label={location.water_type} />
              <Chip size="small" label={location.difficulty} />
              {location.target_fish.map((fish) => <Chip key={fish} size="small" variant="outlined" label={fish} />)}
            </Stack>
          </CardContent>
        </Card>
      ))}
    </Stack>
  )
}
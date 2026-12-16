// Celina 3: stranica jedne lokacije. Ulov (Celina 1) i prognoza (Celina 4) se ubacuju ovde.
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Rating,
  Stack,
  Typography,
} from '@mui/material'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage } from '../../shared/api/client'
import type { FavoriteState, LocationDetails, RatingSummary } from '../../shared/api/types'
import { useAuth } from '../../shared/auth/useAuth'
import ForecastPanel from '../forecast/ForecastPanel'
import CommentsSection from './CommentsSection'
import { DIFFICULTIES, TAGS } from './locationForm'

function Info({ label, children }: { label: string; children: ReactNode }) {
  if (children === null || children === undefined || children === '') return null
  return (
    <div>
      <Typography variant="subtitle2" color="text.secondary">{label}</Typography>
      <Typography sx={{ whiteSpace: 'pre-line' }}>{children}</Typography>
    </div>
  )
}

export default function LocationDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()

  const [location, setLocation] = useState<LocationDetails | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    api
      .get<LocationDetails>(`/locations/${id}`)
      .then(({ data }) => setLocation(data))
      .catch((err) => setError(errorMessage(err)))
  }, [id])

  if (error) return <Alert severity="error">{error}</Alert>
  if (!location) return <CircularProgress />

  const isOwner = user?.id === location.author_id

  async function rate(value: number | null) {
    if (!value) return
    setActionError(null)
    try {
      const { data } = await api.put<RatingSummary>(`/locations/${id}/rating`, { value })
      setLocation((current) => current && { ...current, rating: data })
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  async function toggleFavorite() {
    setActionError(null)
    try {
      const request = location!.is_favorite
        ? api.delete<FavoriteState>(`/locations/${id}/favorite`)
        : api.post<FavoriteState>(`/locations/${id}/favorite`)
      const { data } = await request
      setLocation((current) => current && { ...current, ...data })
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  async function deleteLocation() {
    try {
      await api.delete(`/locations/${id}`)
      navigate('/locations')
    } catch (err) {
      setConfirmDelete(false)
      setActionError(errorMessage(err))
    }
  }

  const difficulty = DIFFICULTIES.find((item) => item.value === location.difficulty)?.label
  const activeTags = TAGS.filter((tag) => location.tags[tag.key])
  const mapUrl = `https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}#map=13/${location.latitude}/${location.longitude}`

  return (
    <Stack spacing={3}>
      {/* Naslov, autor i dugmad */}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between' }}>
        <div>
          <Typography variant="h4">{location.name}</Typography>
          <Typography color="text.secondary">
            Autor:{' '}
            <Link to={`/authors/${location.author.id}`}>
              {location.author.first_name} {location.author.last_name}
            </Link>
            {' · objavljeno '}
            {new Date(location.created_at).toLocaleDateString('sr-RS')}
          </Typography>
        </div>
        {isOwner && (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
            <Button variant="outlined" component={Link} to={`/locations/${location.id}/edit`}>Izmeni</Button>
            <Button variant="outlined" color="error" onClick={() => setConfirmDelete(true)}>Obrisi</Button>
          </Stack>
        )}
      </Stack>

      {actionError && <Alert severity="error" onClose={() => setActionError(null)}>{actionError}</Alert>}

      {location.image_url && (
        <Box component="img" src={location.image_url} alt={location.name} sx={{ width: '100%', maxHeight: 420, objectFit: 'cover', borderRadius: 2 }} />
      )}

      {/* Ocena i omiljene */}
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ alignItems: { sm: 'center' } }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Rating value={location.rating.average ?? 0} precision={0.1} readOnly />
            <Typography>
              {location.rating.average !== null
                ? `${location.rating.average.toFixed(1)} (broj ocena: ${location.rating.count})`
                : 'Jos nema ocena'}
            </Typography>
          </Stack>

          {isAuthenticated && !isOwner && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="body2">Tvoja ocena:</Typography>
              <Rating value={location.rating.mine} onChange={(_, value) => rate(value)} />
            </Stack>
          )}

          <Box sx={{ flexGrow: 1 }} />
          {isAuthenticated ? (
            <Button variant={location.is_favorite ? 'contained' : 'outlined'} onClick={toggleFavorite}>
              {location.is_favorite ? '★ U omiljenima' : '☆ Dodaj u omiljene'} ({location.favorites_count})
            </Button>
          ) : (
            <Typography variant="body2" color="text.secondary">
              <Link to="/login">Prijavi se</Link> da ocenis lokaciju ili je dodas u omiljene.
            </Typography>
          )}
        </Stack>
      </Paper>

      {/* Podaci o lokaciji */}
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        <Chip label={location.water_type} color="primary" />
        <Chip label={`Tezina: ${difficulty}`} />
        {location.target_fish.map((fish) => <Chip key={fish} label={fish} variant="outlined" />)}
        {activeTags.map((tag) => <Chip key={tag.key} label={tag.label} color="secondary" variant="outlined" />)}
      </Stack>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
        <Info label="Koordinate">
          {location.latitude}, {location.longitude} (<a href={mapUrl} target="_blank" rel="noreferrer">mapa</a>)
        </Info>
        <Info label="Preporucena sezona">{location.season}</Info>
        <Info label="Doba dana">{location.time_of_day}</Info>
        <Info label="Trajanje izleta">{location.trip_duration}</Info>
        <Info label="Preporuceni broj ribolovaca">{location.recommended_anglers}</Info>
      </Box>
      <Info label="Oprema i mamci">{location.equipment}</Info>
      <Info label="Koraci / tehnika ribolova">{location.technique}</Info>

      <Divider />
      <ForecastPanel />
      {/* Celina 1: lista ulova i rekordni ulov na ovoj lokaciji */}

      <Divider />
      <CommentsSection locationId={location.id} />

      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)}>
        <DialogTitle>Obrisati lokaciju?</DialogTitle>
        <DialogContent>
          Lokacija &quot;{location.name}&quot; ce biti obrisana zajedno sa ocenama, komentarima i ulovima. Ovo ne moze da se vrati.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)}>Odustani</Button>
          <Button color="error" variant="contained" onClick={deleteLocation}>Obrisi</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

// Celina 3: stranica jedne lokacije (vodič, odeljak 8). Levo podaci i komentari, desno prognoza
// i ocena; na telefonu desna kolona ide odmah ispod zaglavlja.
// Ulov (Celina 1) i prognoza (Celina 4) se ubacuju ovde.
import { Favorite, FavoriteBorderOutlined, MapOutlined } from '@mui/icons-material'
import { Alert, Box, Button, Card, Chip, Rating, Snackbar, Stack, Typography } from '@mui/material'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { tokens } from '../../app/theme'
import api, { errorMessage } from '../../shared/api/client'
import type { FavoriteState, LocationDetails, RatingSummary } from '../../shared/api/types'
import { useAuth } from '../../shared/auth/useAuth'
import ConfirmDialog from '../../shared/components/ConfirmDialog'
import PageState from '../../shared/components/PageState'
import RatingValue from '../../shared/components/RatingValue'
import SectionCard from '../../shared/components/SectionCard'
import WaterCover from '../../shared/components/WaterCover'
import { difficultyLabels, formatDate, label, tagLabels, waterTypeLabels } from '../../shared/format'
import ForecastPanel from '../forecast/ForecastPanel'
import LocationCatches from '../catches/LocationCatches'
import CommentsSection from './CommentsSection'
import { TAGS } from './locationForm'

const chipStyle = { bgcolor: tokens.chip.bg, color: tokens.chip.text }
const linkStyle = { color: 'primary.main', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }

function Info({ label, children }: { label: string; children: ReactNode }) {
  if (children === null || children === undefined || children === '') return null
  return (
    <div>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography sx={{ whiteSpace: 'pre-line' }}>{children}</Typography>
    </div>
  )
}

export default function LocationDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const route = useLocation()
  const { user, isAuthenticated } = useAuth()

  const [location, setLocation] = useState<LocationDetails | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  // Poruka koju je poslala forma posle čuvanja
  const [success, setSuccess] = useState<string>((route.state as { message?: string } | null)?.message ?? '')

  const fetchLocation = useCallback(() => {
    return api
      .get<LocationDetails>(`/locations/${id}`)
      .then(({ data }) => setLocation(data))
      .catch((err) => setLoadError(errorMessage(err)))
  }, [id])

  useEffect(() => {
    void fetchLocation()
  }, [fetchLocation])

  useEffect(() => {
    if (route.state) navigate(route.pathname, { replace: true, state: null })
  }, [route.state, route.pathname, navigate])

  if (loadError || !location) {
    return (
      <PageState
        loading={!loadError}
        error={loadError}
        variant="rows"
        onRetry={() => {
          setLoadError(null)
          void fetchLocation()
        }}
      />
    )
  }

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
      const { data } = location!.is_favorite
        ? await api.delete<FavoriteState>(`/locations/${id}/favorite`)
        : await api.post<FavoriteState>(`/locations/${id}/favorite`)
      setLocation((current) => current && { ...current, ...data })
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  async function deleteLocation() {
    try {
      await api.delete(`/locations/${id}`)
      navigate('/locations', { state: { message: 'Lokacija je obrisana.' } })
    } catch (err) {
      setConfirmDelete(false)
      setActionError(errorMessage(err))
    }
  }

  const activeTags = TAGS.filter((tag) => location.tags[tag.key])
  const mapUrl = `https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}#map=13/${location.latitude}/${location.longitude}`
  const favorites = location.favorites_count
  const favoritesText = favorites === 0 ? 'Još je niko nije dodao u omiljene.' : `U omiljenima: ${favorites}`

  return (
    <Stack spacing={3}>
      {/* Zaglavlje: slika ili talasi, naziv, ocena, autor */}
      <Card>
        <WaterCover waterType={location.water_type} imageUrl={location.image_url} alt={location.name} height={220} />
        <Box sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-start' } }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h4" component="h1">
                {location.name}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', mt: 1 }}>
                <RatingValue average={location.rating.average} count={location.rating.count} />
                <Typography variant="body2" color="text.secondary">
                  ·{' '}
                  <Box component={Link} to={`/authors/${location.author.id}`} sx={linkStyle}>
                    {location.author.first_name} {location.author.last_name}
                  </Box>{' '}
                  · {formatDate(location.created_at)}
                </Typography>
              </Stack>
            </Box>
            {isOwner && (
              <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                <Button variant="outlined" component={Link} to={`/locations/${location.id}/edit`}>
                  Izmeni
                </Button>
                <Button variant="outlined" color="error" onClick={() => setConfirmDelete(true)}>
                  Obriši
                </Button>
              </Stack>
            )}
          </Stack>

          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 2 }}>
            <Chip size="small" label={label(waterTypeLabels, location.water_type)} sx={chipStyle} />
            <Chip size="small" label={label(difficultyLabels, location.difficulty)} sx={chipStyle} />
            {activeTags.map((tag) => (
              <Chip key={tag.key} size="small" label={tagLabels[tag.key]} sx={chipStyle} />
            ))}
          </Stack>
        </Box>
      </Card>

      {actionError && (
        <Alert severity="error" onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gap: 3,
          gridTemplateColumns: { xs: '1fr', md: '8fr 4fr' },
          alignItems: 'start',
        }}
      >
        {/* Desna kolona; na telefonu ide pre sadržaja */}
        <Stack spacing={3} sx={{ order: { xs: -1, md: 1 }, minWidth: 0 }}>
          <ForecastPanel />

          <SectionCard title="Ocena">
            <Stack spacing={2}>
              <RatingValue average={location.rating.average} count={location.rating.count} />
              {isAuthenticated && !isOwner && (
                <div>
                  <Typography variant="body2" color="text.secondary" id="my-rating">
                    Tvoja ocena
                  </Typography>
                  <Rating
                    aria-labelledby="my-rating"
                    value={location.rating.mine}
                    onChange={(_, value) => void rate(value)}
                    sx={{ display: 'flex', '& .MuiRating-iconFilled': { color: tokens.star } }}
                  />
                </div>
              )}
              {isAuthenticated ? (
                <div>
                  <Button
                    variant="outlined"
                    fullWidth
                    onClick={() => void toggleFavorite()}
                    aria-pressed={location.is_favorite}
                    startIcon={
                      location.is_favorite ? (
                        <Favorite sx={{ color: tokens.favorite }} />
                      ) : (
                        <FavoriteBorderOutlined sx={{ color: tokens.favorite }} />
                      )
                    }
                  >
                    {location.is_favorite ? 'U omiljenima' : 'Dodaj u omiljene'}
                  </Button>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {favoritesText}
                  </Typography>
                </div>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  <Box component={Link} to="/login" sx={linkStyle}>
                    Prijavi se
                  </Box>{' '}
                  da oceniš lokaciju ili je dodaš u omiljene.
                </Typography>
              )}
              {isOwner && (
                <Typography variant="body2" color="text.secondary">
                  Ovo je tvoja lokacija, pa je ne možeš oceniti.
                </Typography>
              )}
            </Stack>
          </SectionCard>
        </Stack>

        {/* Leva kolona: podaci, ulovi, komentari */}
        <Stack spacing={3} sx={{ minWidth: 0 }}>
          <SectionCard title="O lokaciji">
            <Stack spacing={2}>
              <Info label="Ciljna riba">{location.target_fish.join(', ')}</Info>
              <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                <Info label="Koordinate">
                  {location.latitude}, {location.longitude}
                </Info>
                <Info label="Sezona">{location.season}</Info>
                <Info label="Doba dana">{location.time_of_day}</Info>
                <Info label="Trajanje izleta">{location.trip_duration}</Info>
                <Info label="Broj ribolovaca">{location.recommended_anglers}</Info>
              </Box>
              <Info label="Oprema i mamci">{location.equipment}</Info>
              <Info label="Koraci i tehnika ribolova">{location.technique}</Info>
              <div>
                <Button
                  variant="text"
                  href={mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  startIcon={<MapOutlined />}
                  sx={{ px: 1 }}
                >
                  Otvori na mapi
                </Button>
              </div>
            </Stack>
          </SectionCard>

          <LocationCatches locationId={location.id} />

          <CommentsSection locationId={location.id} />
        </Stack>
      </Box>

      <ConfirmDialog
        open={confirmDelete}
        title="Obrisati lokaciju?"
        text={`Lokacija „${location.name}” biće obrisana zajedno sa ocenama, komentarima i ulovima. Ovo ne može da se vrati.`}
        confirmLabel="Obriši lokaciju"
        busyLabel="Brisanje…"
        danger
        onConfirm={deleteLocation}
        onClose={() => setConfirmDelete(false)}
      />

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
    </Stack>
  )
}

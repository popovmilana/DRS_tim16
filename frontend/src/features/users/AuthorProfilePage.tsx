import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert,
  Avatar,
  Box,
  Divider,
  Stack,
  Typography,
} from '@mui/material'
import { useParams } from 'react-router-dom'

import api, { errorMessage } from '../../shared/api/client'
import type {
  AuthorProfile,
  FavoriteState,
  LocationSummary,
} from '../../shared/api/types'

import { useAuth } from '../../shared/auth/useAuth'

import PageHeader from '../../shared/components/PageHeader'
import PageState from '../../shared/components/PageState'
import SectionCard from '../../shared/components/SectionCard'
import LocationCard from '../../shared/components/LocationCard'
import RatingValue from '../../shared/components/RatingValue'

import {
  formatDate,
  formatNumber,
  initials,
} from '../../shared/format'

import { tokens } from '../../app/theme'

export default function AuthorProfilePage() {
  const { id } = useParams()
  const { isAuthenticated } = useAuth()

  const [profile, setProfile] = useState<AuthorProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [favoriteError, setFavoriteError] = useState('')

  const loadId = useRef(0)
  const favoritesBusy = useRef(new Set<number>())

  const loadProfile = useCallback(async () => {
    const requestId = ++loadId.current

    setLoading(true)
    setError('')
    setFavoriteError('')

    try {
      const response = await api.get<AuthorProfile>(
        `/users/authors/${id}`,
      )

      if (requestId !== loadId.current) return

      setProfile(response.data)
    } catch (err) {
      if (requestId === loadId.current) {
        setError(errorMessage(err))
      }
    } finally {
      if (requestId === loadId.current) {
        setLoading(false)
      }
    }
  }, [id])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProfile()
    }, 0)

    return () => {
      window.clearTimeout(timer)
      loadId.current += 1
    }
  }, [loadProfile])

  async function toggleFavorite(location: LocationSummary) {
    if (
      !isAuthenticated ||
      favoritesBusy.current.has(location.id)
    ) {
      return
    }

    favoritesBusy.current.add(location.id)
    setFavoriteError('')

    try {
      const url = `/locations/${location.id}/favorite`

      const response = location.is_favorite
        ? await api.delete<FavoriteState>(url)
        : await api.post<FavoriteState>(url)

      setProfile((current) => {
        if (!current) return current

        return {
          ...current,
          locations: current.locations.map((item) =>
            item.id === location.id
              ? {
                  ...item,
                  is_favorite: response.data.is_favorite,
                }
              : item,
          ),
        }
      })
    } catch (err) {
      setFavoriteError(errorMessage(err))
    } finally {
      favoritesBusy.current.delete(location.id)
    }
  }

  return (
    <>
      <PageHeader title="Profil autora" />

      <PageState
        loading={loading}
        error={error}
        onRetry={() => void loadProfile()}
      >
        {profile && (
          <Stack spacing={4}>
            <SectionCard>
              <Stack spacing={3}>
                <Stack
                  direction="row"
                  spacing={2}
                  sx={{ alignItems: 'center' }}
                >
                  <Avatar
                    src={
                      profile.profile_image_url ?? undefined
                    }
                    alt={
                      `${profile.first_name} ${profile.last_name}`
                    }
                    sx={{
                      width: 80,
                      height: 80,
                      bgcolor: tokens.avatar.bg,
                      color: tokens.avatar.text,
                      fontSize: 28,
                      fontWeight: 600,
                    }}
                  >
                    {initials(
                      profile.first_name,
                      profile.last_name,
                    )}
                  </Avatar>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="h5"
                      sx={{ overflowWrap: 'anywhere' }}
                    >
                      {profile.first_name} {profile.last_name}
                    </Typography>

                    {profile.joined_at && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                      >
                        Član od {formatDate(profile.joined_at)}
                      </Typography>
                    )}
                  </Box>
                </Stack>

                <Divider />

                <Box
                  sx={{
                    display: 'grid',
                    gap: 3,
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: 'repeat(3, minmax(0, 1fr))',
                    },
                  }}
                >
                  <Stack spacing={1}>
                    <Typography color="text.secondary">
                      Lokacije
                    </Typography>

                    <Typography
                      variant="h4"
                      color="primary.main"
                    >
                      {profile.location_count}
                    </Typography>
                  </Stack>

                  <Stack spacing={1}>
                    <Typography color="text.secondary">
                      Prosečna ocena
                    </Typography>

                    <RatingValue
                      average={profile.average_rating}
                      count={profile.rating_count}
                    />
                  </Stack>

                  <Stack spacing={1}>
                    <Typography color="text.secondary">
                      Najveći ulov
                    </Typography>

                    {profile.largest_catch ? (
                      <>
                        <Typography
                          variant="h4"
                          color="primary.main"
                        >
                          {formatNumber(
                            profile.largest_catch.weight_kg,
                            1,
                          )} kg
                        </Typography>

                        <Typography
                          variant="body2"
                          color="text.secondary"
                        >
                          {profile.largest_catch.species}
                        </Typography>
                      </>
                    ) : (
                      <Typography color="text.secondary">
                        Još nema ulova.
                      </Typography>
                    )}
                  </Stack>
                </Box>
              </Stack>
            </SectionCard>

            <Box>
              <Typography
                variant="h5"
                component="h2"
                sx={{ mb: 3 }}
              >
                Objavljene lokacije
              </Typography>

              {favoriteError && (
                <Alert
                  severity="error"
                  sx={{ mb: 2 }}
                  onClose={() => setFavoriteError('')}
                >
                  {favoriteError}
                </Alert>
              )}

              <PageState
                empty={
                  profile.locations.length === 0
                    ? 'Autor još nema objavljenih lokacija.'
                    : false
                }
              >
                <Box
                  sx={{
                    display: 'grid',
                    gap: { xs: 2, sm: 3 },
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: 'repeat(2, minmax(0, 1fr))',
                      md: 'repeat(3, minmax(0, 1fr))',
                    },
                  }}
                >
                  {profile.locations.map((location) => (
                    <LocationCard
                      key={location.id}
                      location={location}
                      isFavorite={location.is_favorite}
                      onToggleFavorite={() =>
                        void toggleFavorite(location)
                      }
                    />
                  ))}
                </Box>
              </PageState>
            </Box>
          </Stack>
        )}
      </PageState>
    </>
  )
}
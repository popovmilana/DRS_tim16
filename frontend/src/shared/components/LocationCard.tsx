import { Favorite, FavoriteBorderOutlined } from '@mui/icons-material'
import { Box, Card, CardActionArea, Chip, Divider, IconButton, Stack, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { tokens } from '../../app/theme'
import type { Location, PersonSummary } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { difficultyLabels, label, tagLabels, waterTypeLabels } from '../format'
import RatingValue from './RatingValue'
import ScoreBadge from './ScoreBadge'
import WaterCover from './WaterCover'

// Lista lokacija za sada vraća samo Location. Ocena, autor i povoljnost
// se prikazuju tek kad ih API liste bude vraćao (vodič, odeljak 6).
export type LocationCardData = Location & {
  rating?: { average: number | null; count: number }
  author?: PersonSummary
  score?: number
}

interface LocationCardProps {
  location: LocationCardData
  isFavorite?: boolean
  /** Ako je zadato, prijavljen korisnik vidi srce za omiljene */
  onToggleFavorite?: () => void
}

const tagKeys = Object.keys(tagLabels) as (keyof typeof tagLabels)[]

// Kartica lokacije: lista, omiljene, profil autora. Cela kartica vodi na stranicu lokacije.
export default function LocationCard({ location, isFavorite = false, onToggleFavorite }: LocationCardProps) {
  const { isAuthenticated } = useAuth()
  const activeTags = tagKeys.filter((key) => location.tags[key])
  const details = [label(difficultyLabels, location.difficulty), location.target_fish.join(', ')]
    .filter(Boolean)
    .join(' · ')
  const showFooter = Boolean(location.author) || location.score !== undefined

  return (
    <Card sx={{ position: 'relative', height: '100%' }}>
      <CardActionArea
        component={Link}
        to={`/locations/${location.id}`}
        sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}
      >
        <Box sx={{ position: 'relative' }}>
          <WaterCover waterType={location.water_type} imageUrl={location.image_url} alt={location.name} />
          <Chip
            size="small"
            label={label(waterTypeLabels, location.water_type)}
            sx={{ position: 'absolute', top: 12, left: 12, borderRadius: '999px', bgcolor: 'background.paper' }}
          />
        </Box>

        <Box sx={{ p: { xs: 2, sm: 3 }, flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Typography variant="h6" component="h3" sx={{ minWidth: 0 }}>
              {location.name}
            </Typography>
            {location.rating && <RatingValue average={location.rating.average} count={location.rating.count} />}
          </Stack>

          {details && (
            <Typography variant="body2" color="text.secondary">
              {details}
            </Typography>
          )}

          {activeTags.length > 0 && (
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
              {activeTags.map((key) => (
                <Chip
                  key={key}
                  size="small"
                  label={tagLabels[key]}
                  sx={{ bgcolor: tokens.chip.bg, color: tokens.chip.text }}
                />
              ))}
            </Stack>
          )}

          {showFooter && (
            <>
              <Divider sx={{ mt: 'auto', pt: 1 }} />
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', pt: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  {location.author ? `${location.author.first_name} ${location.author.last_name.charAt(0)}.` : ''}
                </Typography>
                {location.score !== undefined && <ScoreBadge score={location.score} />}
              </Stack>
            </>
          )}
        </Box>
      </CardActionArea>

      {isAuthenticated && onToggleFavorite && (
        <IconButton
          onClick={onToggleFavorite}
          aria-label={isFavorite ? 'Ukloni iz omiljenih' : 'Dodaj u omiljene'}
          aria-pressed={isFavorite}
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            bgcolor: 'background.paper',
            '&:hover': { bgcolor: 'background.paper' },
          }}
        >
          {isFavorite ? (
            <Favorite sx={{ color: tokens.favorite }} />
          ) : (
            <FavoriteBorderOutlined sx={{ color: tokens.favorite }} />
          )}
        </IconButton>
      )}
    </Card>
  )
}
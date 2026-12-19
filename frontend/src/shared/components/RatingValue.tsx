import { Star } from '@mui/icons-material'
import { Stack, Typography } from '@mui/material'
import { tokens } from '../../app/theme'
import { formatNumber } from '../format'

interface RatingValueProps {
  average: number | null | undefined
  count?: number
}

// Zvezdica i prosečna ocena sa jednom decimalom: ★ 4,7 (12). Bez ocena: „Još nema ocena”.
export default function RatingValue({ average, count }: RatingValueProps) {
  if (average === null || average === undefined || count === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        Još nema ocena
      </Typography>
    )
  }
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
      <Star fontSize="small" sx={{ color: tokens.star }} aria-hidden />
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {formatNumber(average, 1)}
      </Typography>
      {count !== undefined && (
        <Typography variant="body2" color="text.secondary">
          ({count})
        </Typography>
      )}
    </Stack>
  )
}
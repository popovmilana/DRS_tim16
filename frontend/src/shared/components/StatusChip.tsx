import { Chip } from '@mui/material'
import { tokens } from '../../app/theme'
import { label, requestStatusLabels } from '../format'

const colors: Record<string, { bg: string; text: string }> = {
  na_cekanju: tokens.score.umereno,
  odobren: tokens.score.povoljno,
  odbijen: tokens.score.nepovoljno,
}

// Status zahteva za ulogu autora: Na čekanju / Odobren / Odbijen. Uz boju uvek ide i reč.
export default function StatusChip({ status }: { status: string }) {
  const pair = colors[status] ?? tokens.chip
  return (
    <Chip
      size="small"
      label={label(requestStatusLabels, status)}
      sx={{ bgcolor: pair.bg, color: pair.text }}
    />
  )
}
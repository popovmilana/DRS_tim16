import { Chip } from '@mui/material'
import { tokens } from '../../app/theme'

// Kategorije i granice su iz specifikacije: 70–100 Povoljno, 40–69 Umereno, 0–39 Nepovoljno.
function scoreCategory(score: number) {
  if (score >= 70) return { name: 'Povoljno', pair: tokens.score.povoljno }
  if (score >= 40) return { name: 'Umereno', pair: tokens.score.umereno }
  return { name: 'Nepovoljno', pair: tokens.score.nepovoljno }
}

// Ocena povoljnosti: broj i kategorija, npr. „82 · Povoljno”.
export default function ScoreBadge({ score }: { score: number }) {
  const rounded = Math.round(score)
  const { name, pair } = scoreCategory(rounded)
  return (
    <Chip
      size="small"
      label={`${rounded} · ${name}`}
      sx={{ bgcolor: pair.bg, color: pair.text, borderRadius: '999px', fontWeight: 600 }}
    />
  )
}
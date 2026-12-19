import { Box } from '@mui/material'
import { tokens } from '../../app/theme'

type WaterPalette = (typeof tokens.water)[keyof typeof tokens.water]

// Talasi po tipu vode (vodič, odeljak 3). Tip koji nije na spisku koristi tirkiznu.
function paletteFor(waterType: string): WaterPalette {
  switch (waterType.toLowerCase()) {
    case 'jezero':
    case 'akumulacija':
      return tokens.water.plava
    case 'more':
      return tokens.water.tamna
    case 'sljuncara':
    case 'bara':
      return tokens.water.zelena
    default:
      return tokens.water.tirkizna
  }
}

interface WaterCoverProps {
  waterType: string
  imageUrl?: string | null
  height?: number
  alt?: string
}

// Slika lokacije; ako je nema, talasi u boji tipa vode.
export default function WaterCover({ waterType, imageUrl, height = 160, alt = '' }: WaterCoverProps) {
  if (imageUrl) {
    return (
      <Box
        component="img"
        src={imageUrl}
        alt={alt}
        sx={{ display: 'block', width: '100%', height, objectFit: 'cover' }}
      />
    )
  }

  const colors = paletteFor(waterType)
  return (
    <Box
      component="svg"
      viewBox="0 0 400 160"
      preserveAspectRatio="none"
      role="img"
      aria-label={alt || 'Lokacija bez slike'}
      sx={{ display: 'block', width: '100%', height }}
    >
      <rect width="400" height="160" fill={colors.sky} />
      <path d="M0 92 C 60 72, 120 112, 200 92 S 340 72, 400 92 L 400 160 L 0 160 Z" fill={colors.light} />
      <path d="M0 118 C 70 100, 130 136, 210 118 S 350 102, 400 118 L 400 160 L 0 160 Z" fill={colors.deep} />
    </Box>
  )
}
import { Box, Card, Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'

interface SectionCardProps {
  title?: string
  subtitle?: ReactNode
  action?: ReactNode
  children: ReactNode
}

// Bela kartica sa tankom ivicom za svaki odeljak stranice (vodič, odeljci 2 i 4).
export default function SectionCard({ title, subtitle, action, children }: SectionCardProps) {
  return (
    <Card component="section" sx={{ p: { xs: 2, sm: 3 } }}>
      {(title || action) && (
        <Stack
          direction="row"
          spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}
        >
          <Box sx={{ minWidth: 0 }}>
            {title && (
              <Typography variant="h5" component="h2">
                {title}
              </Typography>
            )}
            {subtitle && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
        </Stack>
      )}
      {children}
    </Card>
  )
}
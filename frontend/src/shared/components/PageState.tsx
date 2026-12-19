import { Alert, Box, Button, Card, Skeleton, Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'

interface PageStateProps {
  loading?: boolean
  /** Poruka servera; prikazuje se u crvenom Alert-u */
  error?: string | null
  /** Rečenica za prazno stanje, npr. „Još nemaš zabeležen ulov.” Prazno stanje se prikazuje kad nije false/undefined. */
  empty?: ReactNode | false
  /** Sledeći korak u praznom stanju, npr. dugme „Zabeleži ulov” */
  emptyAction?: ReactNode
  onRetry?: () => void
  /** Oblik skeleta dok traje učitavanje */
  variant?: 'cards' | 'rows'
  /** Sadržaj koji se prikazuje kad nema ni učitavanja, ni greške, ni praznog stanja */
  children?: ReactNode
}

// Tri stanja koja svaki ekran mora da ima (vodič, odeljak 7): učitavanje, greška i prazno.
export default function PageState({
  loading = false,
  error,
  empty,
  emptyAction,
  onRetry,
  variant = 'cards',
  children,
}: PageStateProps) {
  if (loading) {
    if (variant === 'rows') {
      return (
        <Stack spacing={1.5} aria-busy="true" aria-label="Učitavanje">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rounded" height={56} sx={{ borderRadius: '12px' }} />
          ))}
        </Stack>
      )
    }
    return (
      <Box
        aria-busy="true"
        aria-label="Učitavanje"
        sx={{
          display: 'grid',
          gap: { xs: 2, sm: 3 },
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
        }}
      >
        {[0, 1, 2].map((i) => (
          <Card key={i}>
            <Skeleton variant="rectangular" height={160} />
            <Box sx={{ p: { xs: 2, sm: 3 } }}>
              <Skeleton width="70%" height={28} />
              <Skeleton width="50%" />
              <Skeleton width="40%" />
            </Box>
          </Card>
        ))}
      </Box>
    )
  }

  if (error) {
    return (
      <Alert
        severity="error"
        action={
          onRetry && (
            <Button color="inherit" size="small" onClick={onRetry}>
              Pokušaj ponovo
            </Button>
          )
        }
      >
        {error}
      </Alert>
    )
  }

  if (empty !== undefined && empty !== false) {
    return (
      <Card sx={{ p: { xs: 2, sm: 3 }, textAlign: 'center' }}>
        <Typography color="text.secondary">{empty}</Typography>
        {emptyAction && <Box sx={{ mt: 2 }}>{emptyAction}</Box>}
      </Card>
    )
  }

  return <>{children}</>
}
import { Alert, Link, Snackbar } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { io } from 'socket.io-client'
import { tokens } from '../../app/theme'
import { tokenStore } from '../../shared/api/client'
import { useAuth } from '../../shared/auth/useAuth'
import type { Catch } from './catchForm'

export default function CatchNotifications() {
  const { user } = useAuth()
  const userId = user?.id
  const [latest, setLatest] = useState<Catch | null>(null)

  useEffect(() => {
    const token = tokenStore.get()
    if (!userId || !token) return

    const socket = io({ auth: { token } })
    socket.on('catch:new', (item: Catch) => setLatest(item))

    return () => {
      socket.disconnect()
    }
  }, [userId])

  return (
    <Snackbar
      open={Boolean(latest && userId)}
      autoHideDuration={6000}
      onClose={() => setLatest(null)}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
    >
      <Alert onClose={() => setLatest(null)} sx={{ bgcolor: tokens.info.bg, color: tokens.info.text }}>
        {latest && (
          <Link component={RouterLink} to={`/locations/${latest.location_id}`} color="inherit">
            Novi ulov: {latest.species}, {latest.weight_kg.toLocaleString('sr-Latn-RS')} kg – {latest.location_name}
          </Link>
        )}
      </Alert>
    </Snackbar>
  )
}
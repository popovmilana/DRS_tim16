import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog,
  DialogActions, DialogContent, DialogTitle, Paper, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography,
} from '@mui/material'
import { io } from 'socket.io-client'
import api, { errorMessage, tokenStore } from '../../shared/api/client'
import type {
  AdminUser, AuthorRequest, RequestStatus,
} from '../../shared/api/types'

type Action =
  | { kind: 'approve' | 'reject'; item: AuthorRequest }
  | { kind: 'delete'; user: AdminUser }

const statusLabels: Record<RequestStatus, string> = {
  na_cekanju: 'Na čekanju',
  odobren: 'Odobren',
  odbijen: 'Odbijen',
}

function formatDate(value: string | null) {
  if (!value) return '—'
  const date = new Date(value.endsWith('Z') ? value : `${value}Z`)
  return date.toLocaleString('sr-Latn-RS')
}

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [requests, setRequests] = useState<AuthorRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [live, setLive] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [action, setAction] = useState<Action | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const reasonLength = Array.from(reason.trim()).length

  const loadId = useRef(0)
  const token = tokenStore.get()

  const loadData = useCallback(async () => {
    const id = ++loadId.current

    try {
      const [usersResponse, requestsResponse] = await Promise.all([
        api.get<AdminUser[]>('/users'),
        api.get<AuthorRequest[]>('/users/author-requests'),
      ])

      if (id !== loadId.current) return

      setUsers(usersResponse.data)
      setRequests(requestsResponse.data)
      setError('')
    } catch (err) {
      if (id === loadId.current) {
        setError(errorMessage(err))
      }
    } finally {
      if (id === loadId.current) {
        setLoading(false)
      }
    }
  }, [])

  const refresh = useCallback(() => {
    setLoading(true)
    setError('')
    return loadData()
  }, [loadData])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      void loadData()
    }, 0)

    const socket = token
      ? io({ auth: { token } })
      : null

    socket?.on('connect', () => {
      setLive(true)
      void refresh()
    })

    socket?.on('disconnect', () => setLive(false))
    socket?.on('connect_error', () => setLive(false))

    socket?.on('author_request:new', () => {
      setNotice('Stigao je novi zahtev za ulogu autora.')
      void refresh()
    })

    return () => {
      window.clearTimeout(initialLoad)
      loadId.current += 1
      socket?.removeAllListeners()
      socket?.disconnect()
    }
  }, [loadData, refresh, token])

  function openAction(value: Action) {
    setReason('')
    setActionError('')
    setAction(value)
  }

  function closeAction() {
    setAction(null)
    setReason('')
    setActionError('')
  }

  async function confirmAction() {
    if (!action || busy) return

    if (action.kind === 'reject' && !reason.trim()) {
      setActionError('Razlog odbijanja je obavezan.')
      return
    }

    if (action.kind === 'reject' && reasonLength > 1000) {
      setActionError('Razlog može imati najviše 1000 karaktera.')
      return
    }

    setBusy(true)
    setActionError('')

    try {
      if (action.kind === 'delete') {
        await api.delete(`/users/${action.user.id}`)
        setNotice('Korisnik je uspešno obrisan.')
      } else {
        await api.patch(`/users/author-requests/${action.item.id}`, {
          status: action.kind === 'approve'
            ? 'odobren'
            : 'odbijen',

          rejection_reason: action.kind === 'reject'
            ? reason.trim()
            : null,
        })

        setNotice(
          action.kind === 'approve'
            ? 'Zahtev je odobren.'
            : 'Zahtev je odbijen.',
        )
      }

      closeAction()
      await refresh()
    } catch (err) {
      setActionError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const pending = requests.filter(
    (item) => item.status === 'na_cekanju',
  ).length

  return (
    <Stack spacing={4}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        sx={{
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
        }}
        spacing={2}
      >
        <Typography variant="h4">
          Administracija
        </Typography>

        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center' }}
        >
          <Chip
            label={live ? 'Povezano uživo' : 'Veza uživo nije dostupna'}
            color={live ? 'success' : 'default'}
            size="small"
          />

          <Button
            variant="outlined"
            disabled={loading}
            onClick={() => void refresh()}
          >
            Osveži
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error">
          {error}
        </Alert>
      )}

      {notice && (
        <Alert
          severity="success"
          onClose={() => setNotice('')}
        >
          {notice}
        </Alert>
      )}

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <CircularProgress size={28} />
        </Box>
      )}

      <Box>
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'center', mb: 2 }}
        >
          <Typography variant="h6">
            Zahtevi za ulogu autora
          </Typography>

          <Chip
            label={`${pending} na čekanju`}
            color={pending > 0 ? 'warning' : 'default'}
          />
        </Stack>

        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Korisnik</TableCell>
                <TableCell>Datum zahteva</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Razlog odbijanja</TableCell>
                <TableCell>Akcije</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {requests.map((item) => {
                const user = users.find(
                  (u) => u.id === item.user_id,
                )

                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      {user ? (
                        <>
                          <Typography variant="body2">
                            {user.first_name} {user.last_name}
                          </Typography>

                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            {user.email}
                          </Typography>
                        </>
                      ) : `Korisnik #${item.user_id}`}
                    </TableCell>

                    <TableCell>
                      {formatDate(item.created_at)}
                    </TableCell>

                    <TableCell>
                      <Chip
                        size="small"
                        label={statusLabels[item.status]}
                        color={
                          item.status === 'odobren'
                            ? 'success'
                            : item.status === 'odbijen'
                              ? 'error'
                              : 'warning'
                        }
                      />
                    </TableCell>

                    <TableCell>
                      {item.rejection_reason ?? '—'}
                    </TableCell>

                    <TableCell>
                      {item.status === 'na_cekanju' ? (
                        <Stack direction="row" spacing={1}>
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            onClick={() => openAction({
                              kind: 'approve',
                              item,
                            })}
                          >
                            Odobri
                          </Button>

                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            onClick={() => openAction({
                              kind: 'reject',
                              item,
                            })}
                          >
                            Odbij
                          </Button>
                        </Stack>
                      ) : '—'}
                    </TableCell>
                  </TableRow>
                )
              })}

              {!loading && !error && requests.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    Nema zahteva za ulogu autora.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Box>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Korisnici ({users.length})
        </Typography>

        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Ime i prezime</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Uloga</TableCell>
                <TableCell>Datum pridruživanja</TableCell>
                <TableCell>Akcije</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    {user.first_name} {user.last_name}
                  </TableCell>

                  <TableCell>
                    {user.email}
                  </TableCell>

                  <TableCell>
                    <Chip
                      size="small"
                      label={user.role}
                      color={user.role === 'admin'
                        ? 'primary'
                        : 'default'}
                    />
                  </TableCell>

                  <TableCell>
                    {formatDate(user.joined_at)}
                  </TableCell>

                  <TableCell>
                    <Button
                      size="small"
                      color="error"
                      disabled={user.role === 'admin'}
                      onClick={() => openAction({
                        kind: 'delete',
                        user,
                      })}
                    >
                      Obriši
                    </Button>
                  </TableCell>
                </TableRow>
              ))}

              {!loading && !error && users.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    Nema korisnika.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Dialog
        open={action !== null}
        onClose={busy ? undefined : closeAction}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {action?.kind === 'delete'
            ? 'Brisanje korisnika'
            : action?.kind === 'approve'
              ? 'Odobravanje zahteva'
              : 'Odbijanje zahteva'}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2}>
            {actionError && (
              <Alert severity="error">
                {actionError}
              </Alert>
            )}

            {action?.kind === 'delete' && (
              <Typography>
                Da li ste sigurni da želite da obrišete korisnika{' '}
                {action.user.first_name} {action.user.last_name}?
                Brisanje može ukloniti i povezane podatke.
              </Typography>
            )}

            {action?.kind === 'approve' && (
              <Typography>
                Korisnik će dobiti ulogu autora.
                Da li potvrđujete odluku?
              </Typography>
            )}

            {action?.kind === 'reject' && (
              <TextField
                label="Razlog odbijanja"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                multiline
                minRows={3}
                required
                fullWidth
                disabled={busy}
                error={reasonLength > 1000}
                helperText={`${reasonLength}/1000 karaktera`}
              />
            )}
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button
            disabled={busy}
            onClick={closeAction}
          >
            Odustani
          </Button>

          <Button
            variant="contained"
            color={action?.kind === 'approve' ? 'success' : 'error'}
            disabled={
              busy ||
              (action?.kind === 'reject' &&
                (!reason.trim() || reasonLength > 1000))
            }
            onClick={() => void confirmAction()}
          >
            {busy ? 'Obrada...' : 'Potvrdi'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
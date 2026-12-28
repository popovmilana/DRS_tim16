import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { io } from 'socket.io-client'
import api, {
  errorMessage,
  fieldErrors,
  tokenStore,
} from '../../shared/api/client'
import type {
  AdminUser,
  AuthorRequest,
  Location,
} from '../../shared/api/types'
import PageHeader from '../../shared/components/PageHeader'
import SectionCard from '../../shared/components/SectionCard'
import PageState from '../../shared/components/PageState'
import PersonRow from '../../shared/components/PersonRow'
import StatusChip from '../../shared/components/StatusChip'
import ConfirmDialog from '../../shared/components/ConfirmDialog'
import {
  formatDate,
  label,
  roleLabels,
} from '../../shared/format'
import { tokens as themeTokens } from '../../app/theme'

type Action =
  | { kind: 'approve' | 'reject'; item: AuthorRequest }
  | { kind: 'delete'; user: AdminUser }

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [requests, setRequests] = useState<AuthorRequest[]>([])
  const [locationCount, setLocationCount] = useState(0)

  const [loading, setLoading] = useState(true)
  const [live, setLive] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [liveNotice, setLiveNotice] = useState(false)

  const [action, setAction] = useState<Action | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [reasonError, setReasonError] = useState('')

  const reasonLength = Array.from(reason.trim()).length

  const loadId = useRef(0)
  const token = tokenStore.get()

  const loadData = useCallback(async () => {
    const id = ++loadId.current

    try {
      const [
        usersResponse,
        requestsResponse,
        locationsResponse,
      ] = await Promise.all([
        api.get<AdminUser[]>('/users'),
        api.get<AuthorRequest[]>('/users/author-requests'),
        api.get<Location[]>('/locations'),
      ])

      if (id !== loadId.current) return

      setUsers(usersResponse.data)
      setRequests(requestsResponse.data)
      setLocationCount(locationsResponse.data.length)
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
      setLiveNotice(true)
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
    setReasonError('')
    setActionError('')
    setAction(value)
  }

  function closeAction() {
    setAction(null)
    setReason('')
    setReasonError('')
    setActionError('')
  }

  async function confirmAction() {
    if (!action || busy) return

    if (action.kind === 'reject' && !reason.trim()) {
      setReasonError('Razlog odbijanja je obavezan.')
      return
    }

    if (action.kind === 'reject' && reasonLength > 1000) {
      setReasonError('Razlog može imati najviše 1000 karaktera.')
      return
    }

    setBusy(true)
    setActionError('')
    setReasonError('')

    try {
      if (action.kind === 'delete') {
        await api.delete(`/users/${action.user.id}`)

        setNotice('Korisnik je uspešno obrisan.')
      } else {
        await api.patch(
          `/users/author-requests/${action.item.id}`,
          {
            status:
              action.kind === 'approve'
                ? 'odobren'
                : 'odbijen',

            rejection_reason:
              action.kind === 'reject'
                ? reason.trim()
                : null,
          },
        )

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
      setReasonError(
        fieldErrors(err).rejection_reason ?? '',
      )
    } finally {
      setBusy(false)
    }
  }

  const authors = users.filter(
    (user) => user.role === 'autor',
  ).length

  const fishermen = users.filter(
    (user) => user.role === 'ribolovac',
  ).length

  const pending = requests.filter(
    (item) => item.status === 'na_cekanju',
  ).length

  const deleting = action?.kind === 'delete'
  const approving = action?.kind === 'approve'

  return (
    <>
      <PageHeader
        title="Administracija"
        subtitle={
          live
            ? 'Povezano uživo'
            : 'Veza uživo nije dostupna'
        }
        action={
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
          >
            <Button
              component={Link}
              to="/admin/reports"
              variant="outlined"
            >
              Izveštaji
            </Button>

            <Button
              variant="outlined"
              disabled={loading || busy}
              onClick={() => void refresh()}
            >
              Osveži
            </Button>
          </Stack>
        }
      />

      <PageState
        loading={loading}
        error={error}
        onRetry={() => void refresh()}
        variant="rows"
      >
        <Stack
          spacing={{ xs: 2, sm: 4 }}
          sx={{ minWidth: 0 }}
        >
          <Box
            sx={{
              display: 'grid',
              gap: { xs: 2, sm: 3 },
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(3, minmax(0, 1fr))',
              },
            }}
          >
            <SectionCard title="Autori">
              <Typography
                variant="h4"
                color="primary.main"
              >
                {authors}
              </Typography>
            </SectionCard>

            <SectionCard title="Ribolovci">
              <Typography
                variant="h4"
                color="primary.main"
              >
                {fishermen}
              </Typography>
            </SectionCard>

            <SectionCard title="Lokacije">
              <Typography
                variant="h4"
                color="primary.main"
              >
                {locationCount}
              </Typography>
            </SectionCard>
          </Box>

          <Box
            id="author-requests"
            sx={{
              minWidth: 0,
              scrollMarginTop: 88,
            }}
          >
            <SectionCard
              title="Zahtevi za ulogu autora"
              action={
                <Chip
                  size="small"
                  label={`${pending} na čekanju`}
                  sx={{
                    bgcolor:
                      pending > 0
                        ? themeTokens.score.umereno.bg
                        : themeTokens.chip.bg,
                    color:
                      pending > 0
                        ? themeTokens.score.umereno.text
                        : themeTokens.chip.text,
                  }}
                />
              }
            >
              {requests.length === 0 ? (
                <Typography color="text.secondary">
                  Nema zahteva za ulogu autora.
                </Typography>
              ) : (
                <TableContainer
                  sx={{
                    maxWidth: '100%',
                    overflowX: 'auto',
                  }}
                >
                  <Table
                    aria-label="Zahtevi za ulogu autora"
                  >
                    <TableHead>
                      <TableRow>
                        <TableCell>Korisnik</TableCell>
                        <TableCell>Datum zahteva</TableCell>
                        <TableCell>Status</TableCell>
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
                            <TableCell
                              sx={{ minWidth: 240 }}
                            >
                              {user ? (
                                <PersonRow
                                  person={user}
                                  secondary={user.email}
                                />
                              ) : (
                                `Korisnik #${item.user_id}`
                              )}
                            </TableCell>

                            <TableCell>
                              {formatDate(item.created_at)}
                            </TableCell>

                            <TableCell>
                              <Stack
                                spacing={1}
                                sx={{
                                  alignItems: 'flex-start',
                                }}
                              >
                                <StatusChip
                                  status={item.status}
                                />

                                {item.rejection_reason && (
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{
                                      maxWidth: 260,
                                      overflowWrap: 'anywhere',
                                      whiteSpace: 'pre-wrap',
                                    }}
                                  >
                                    Razlog: {item.rejection_reason}
                                  </Typography>
                                )}
                              </Stack>
                            </TableCell>

                            <TableCell>
                              {item.status === 'na_cekanju' ? (
                                <Stack
                                  direction="row"
                                  spacing={1}
                                >
                                  <Button
                                    size="small"
                                    variant="contained"
                                    disabled={busy}
                                    onClick={() =>
                                      openAction({
                                        kind: 'approve',
                                        item,
                                      })
                                    }
                                  >
                                    Odobri
                                  </Button>

                                  <Button
                                    size="small"
                                    variant="outlined"
                                    color="error"
                                    disabled={busy}
                                    onClick={() =>
                                      openAction({
                                        kind: 'reject',
                                        item,
                                      })
                                    }
                                  >
                                    Odbij
                                  </Button>
                                </Stack>
                              ) : (
                                '—'
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </SectionCard>
          </Box>

          <SectionCard title={`Korisnici (${users.length})`}>
            {users.length === 0 ? (
              <Typography color="text.secondary">
                Nema korisnika.
              </Typography>
            ) : (
              <TableContainer
                sx={{
                  maxWidth: '100%',
                  overflowX: 'auto',
                }}
              >
                <Table aria-label="Korisnici">
                  <TableHead>
                    <TableRow>
                      <TableCell>Korisnik</TableCell>
                      <TableCell>Uloga</TableCell>
                      <TableCell>
                        Datum pridruživanja
                      </TableCell>
                      <TableCell>Akcije</TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell sx={{ minWidth: 240 }}>
                          <PersonRow
                            person={user}
                            secondary={user.email}
                          />
                        </TableCell>

                        <TableCell>
                          <Chip
                            size="small"
                            label={label(roleLabels, user.role)}
                            sx={{
                              bgcolor: themeTokens.chip.bg,
                              color: themeTokens.chip.text,
                            }}
                          />
                        </TableCell>

                        <TableCell>
                          {formatDate(user.joined_at) || '—'}
                        </TableCell>

                        <TableCell>
                          {user.role !== 'admin' ? (
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              disabled={busy}
                              onClick={() =>
                                openAction({
                                  kind: 'delete',
                                  user,
                                })
                              }
                            >
                              Obriši
                            </Button>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </SectionCard>
        </Stack>
      </PageState>

      <ConfirmDialog
        open={deleting || approving}
        title={
          deleting
            ? 'Brisanje korisnika'
            : 'Odobravanje zahteva'
        }
        text={
          <>
            {action?.kind === 'delete'
              ? `Da li želiš da obrišeš korisnika ${action.user.first_name} ${action.user.last_name}? Ovom akcijom brišu se i povezani podaci, uključujući njegove lokacije ako je autor.`
              : 'Korisnik će dobiti ulogu autora. Da li potvrđuješ odluku?'}

            {actionError && (
              <Typography
                component="span"
                role="alert"
                color="error"
                sx={{ display: 'block', mt: 1 }}
              >
                {actionError}
              </Typography>
            )}
          </>
        }
        confirmLabel={
          deleting
            ? 'Obriši korisnika'
            : 'Odobri zahtev'
        }
        danger={deleting}
        onConfirm={confirmAction}
        onClose={closeAction}
      />

      <Dialog
        open={action?.kind === 'reject'}
        onClose={busy ? undefined : closeAction}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Odbijanje zahteva</DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {actionError && (
              <Alert severity="error">
                {actionError}
              </Alert>
            )}

            <TextField
              label="Razlog odbijanja"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value)
                setReasonError('')
              }}
              required
              multiline
              minRows={3}
              fullWidth
              disabled={busy}
              error={
                Boolean(reasonError) ||
                reasonLength > 1000
              }
              helperText={
                reasonError ||
                `${reasonLength}/1000 karaktera`
              }
            />
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            pb: 3,
            flexDirection: {
              xs: 'column',
              sm: 'row',
            },
            gap: 1,
            '& > .MuiButton-root': {
              width: { xs: '100%', sm: 'auto' },
              margin: 0,
            },
          }}
        >
          <Button
            disabled={busy}
            onClick={closeAction}
          >
            Odustani
          </Button>

          <Button
            variant="contained"
            color="error"
            disabled={
              busy ||
              !reason.trim() ||
              reasonLength > 1000
            }
            onClick={() => void confirmAction()}
          >
            {busy ? 'Obrada…' : 'Odbij zahtev'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={4000}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
        onClose={() => setNotice('')}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setNotice('')}
        >
          {notice}
        </Alert>
      </Snackbar>

      <Snackbar
        open={liveNotice}
        autoHideDuration={6000}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        onClose={() => setLiveNotice(false)}
      >
        <Alert
          severity="info"
          sx={{
            bgcolor: themeTokens.info.bg,
            color: themeTokens.info.text,
            '& .MuiAlert-icon': {
              color: 'inherit',
            },
          }}
          action={
            <Button
              href="#author-requests"
              size="small"
              color="inherit"
              onClick={() => setLiveNotice(false)}
            >
              Vidi zahteve
            </Button>
          }
        >
          Novi zahtev za ulogu autora
        </Alert>
      </Snackbar>
    </>
  )
}
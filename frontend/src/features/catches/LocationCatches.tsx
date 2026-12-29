import { Box, Typography } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { tokens } from '../../app/theme'
import api, { errorMessage } from '../../shared/api/client'
import PageState from '../../shared/components/PageState'
import PersonRow from '../../shared/components/PersonRow'
import SectionCard from '../../shared/components/SectionCard'
import { formatDate } from '../../shared/format'
import type { Catch } from './catchForm'

interface LocationCatchesData {
  catches: Catch[]
  record: Catch | null
}

const size = (item: Catch) =>
  `${item.weight_kg.toLocaleString('sr-Latn-RS')} kg · ${item.length_cm.toLocaleString('sr-Latn-RS')} cm`

export default function LocationCatches({ locationId }: { locationId: number }) {
  const [data, setData] = useState<LocationCatchesData | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const fetchCatches = useCallback(() => {
    return api
      .get<LocationCatchesData>(`/catches/location/${locationId}`)
      .then((response) => {
        setData(response.data)
        setLoadError(null)
      })
      .catch((error) => setLoadError(errorMessage(error)))
  }, [locationId])

  useEffect(() => {
    void fetchCatches()
  }, [fetchCatches])

  return (
    <SectionCard title="Ulovi">
      <PageState
        loading={data === null && !loadError}
        error={loadError}
        variant="rows"
        onRetry={() => {
          setLoadError(null)
          void fetchCatches()
        }}
      >
        {data?.record ? (
          <>
            <Box
              sx={{
                bgcolor: tokens.score.povoljno.bg,
                color: tokens.score.povoljno.text,
                borderRadius: '12px',
                p: 2,
                mb: 2,
              }}
            >
              <Typography variant="body2">Rekord lokacije</Typography>
              <Typography variant="h6" component="p">
                {data.record.species} · {size(data.record)}
              </Typography>
              <Typography variant="body2">
                {data.record.user.first_name} {data.record.user.last_name} · {formatDate(data.record.caught_on)}
              </Typography>
            </Box>
            {data.catches.map((item) => (
              <PersonRow
                key={item.id}
                person={item.user}
                secondary={`${item.species} · ${formatDate(item.caught_on)}`}
                right={<Typography variant="body2">{size(item)}</Typography>}
              />
            ))}
          </>
        ) : (
          <Typography color="text.secondary">Na ovoj lokaciji još nema zabeleženih ulova.</Typography>
        )}
      </PageState>
    </SectionCard>
  )
}
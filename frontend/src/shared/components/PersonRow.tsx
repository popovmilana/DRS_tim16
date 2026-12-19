import { Avatar, Box, Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { tokens } from '../../app/theme'
import { initials } from '../format'

export interface PersonRowPerson {
  first_name: string
  last_name: string
  profile_image_url?: string | null
}

interface PersonRowProps {
  person: PersonRowPerson
  /** Dodatni red ispod imena, npr. „14 lokacija” */
  secondary?: ReactNode
  /** Vrednost desno, npr. ocena ili težina ulova */
  right?: ReactNode
}

// Inicijali ili slika, ime, dodatni red i vrednost desno.
export default function PersonRow({ person, secondary, right }: PersonRowProps) {
  const name = `${person.first_name} ${person.last_name}`
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 1 }}>
      <Avatar
        src={person.profile_image_url ?? undefined}
        alt={name}
        sx={{ width: 40, height: 40, bgcolor: tokens.avatar.bg, color: tokens.avatar.text, fontSize: 14, fontWeight: 600 }}
      >
        {initials(person.first_name, person.last_name)}
      </Avatar>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography noWrap>{name}</Typography>
        {secondary && (
          <Typography variant="body2" color="text.secondary" noWrap>
            {secondary}
          </Typography>
        )}
      </Box>
      {right && <Box sx={{ flexShrink: 0 }}>{right}</Box>}
    </Stack>
  )
}
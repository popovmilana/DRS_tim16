// Tipovi podataka koje vraca backend (isti oblik kao to_dict() u modelima).
// Svaka celina dodaje svoje tipove ovde.

export type Role = 'ribolovac' | 'autor' | 'admin'

export interface Location {
  id: number
  author_id: number
  name: string
  latitude: number
  longitude: number
  water_type: string
  target_fish: string[]
  season: string | null
  time_of_day: string | null
  trip_duration: string | null
  difficulty: 'pocetnik' | 'srednji' | 'napredni'
  recommended_anglers: number | null
  equipment: string | null
  technique: string | null
  image_url: string | null
  tags: {
    night_fishing: boolean
    is_free: boolean
    kid_friendly: boolean
    permit_required: boolean
  }
  created_at: string
}

export interface AdminUser {
  id: number
  first_name: string
  last_name: string
  email: string
  role: Role
  joined_at: string | null
}

export type RequestStatus = 'na_cekanju' | 'odobren' | 'odbijen'

export interface AuthorRequest {
  id: number
  user_id: number
  status: RequestStatus
  rejection_reason: string | null
  created_at: string
  decided_at: string | null
}
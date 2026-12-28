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

// Celina 3: GET /locations/:id vraca lokaciju sa autorom, ocenama i omiljenima
export interface PersonSummary {
  id: number
  first_name: string
  last_name: string
}

export interface RatingSummary {
  average: number | null
  count: number
  mine: number | null
}

export interface LocationDetails extends Location {
  author: PersonSummary
  rating: RatingSummary
  favorites_count: number
  is_favorite: boolean
}

// Celina 3: GET /locations vraća za svaku lokaciju i autora, ocenu i da li je u omiljenima
export interface LocationSummary extends Location {
  author: PersonSummary
  rating: { average: number | null; count: number }
  is_favorite: boolean
}

export interface FavoriteState {
  is_favorite: boolean
  favorites_count: number
}

export interface LocationComment {
  id: number
  location_id: number
  title: string
  text: string
  image_url: string | null
  created_at: string
  user: PersonSummary | null
}


// Celina 4: GET /profile i PATCH /profile vraćaju ceo profil prijavljenog korisnika
export type Gender = 'muski' | 'zenski' | 'drugo'

export interface UserProfile {
  id: number
  first_name: string
  last_name: string
  email: string
  birth_date: string
  gender: Gender
  country: string
  street: string
  street_number: string
  role: Role
  profile_image_url: string | null
  joined_at: string | null
}

// Celina 2: javni profil autora
export interface AuthorProfile extends PersonSummary {
  profile_image_url: string | null
  joined_at: string | null
  location_count: number
  average_rating: number | null
  rating_count: number
  largest_catch: {
    species: string
    weight_kg: number
    length_cm: number
    location_id: number
  } | null
  locations: LocationSummary[]
}

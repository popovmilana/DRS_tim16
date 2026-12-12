// Jedini nacin da frontend pozove backend. Adrese su relativne (/api/...):
// u razvoju ih prosledjuje Vite, u Docker-u nginx.
import axios, { AxiosError } from 'axios'

const TOKEN_KEY = 'drs_token'

export const tokenStore = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export interface ApiErrorBody {
  error: string
  details?: Record<string, string>
}

const api = axios.create({ baseURL: '/api' })

// Svaki zahtev automatski nosi JWT
api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 401 = token vise ne vazi -> nazad na prijavu
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    if (error.response?.status === 401 && tokenStore.get()) {
      tokenStore.clear()
      window.location.assign('/login')
    }
    return Promise.reject(error)
  },
)

// Poruka i greske po poljima iz odgovora backend-a
export function errorMessage(error: unknown): string {
  return (error as AxiosError<ApiErrorBody>).response?.data?.error ?? 'Greska u komunikaciji sa serverom.'
}

export function fieldErrors(error: unknown): Record<string, string> {
  return (error as AxiosError<ApiErrorBody>).response?.data?.details ?? {}
}

export default api
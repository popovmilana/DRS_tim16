// Sve rute aplikacije. Svaka celina dodaje svoje rute u svoj blok.
import { createBrowserRouter, Navigate } from 'react-router-dom'
import LoginPage from '../features/auth/LoginPage'
import RegisterPage from '../features/auth/RegisterPage'
import CatchLogPage from '../features/catches/CatchLogPage'
import LocationDetailsPage from '../features/locations/LocationDetailsPage'
import LocationFormPage from '../features/locations/LocationFormPage'
import LocationListPage from '../features/locations/LocationListPage'
import ReportsPage from '../features/reports/ReportsPage'
import AdminPage from '../features/users/AdminPage'
import AuthorProfilePage from '../features/users/AuthorProfilePage'
import ProfilePage from '../features/profile/ProfilePage'
import ProtectedRoute from '../shared/auth/ProtectedRoute'
import Layout from '../shared/components/Layout'
import Placeholder from '../shared/components/Placeholder'
import AuthorRequestPage from '../features/users/AuthorRequestPage'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/locations" replace /> },

      // Javno
      { path: 'login', element: <LoginPage /> },                       // Celina 1
      { path: 'register', element: <RegisterPage /> },                 // Celina 1
      { path: 'locations', element: <LocationListPage /> },            // Celina 3
      { path: 'locations/:id', element: <LocationDetailsPage /> },     // Celina 3
      { path: 'authors/:id', element: <AuthorProfilePage /> },         // Celina 2

      // Bilo koji prijavljen korisnik
      {
        element: <ProtectedRoute />,
        children: [
          { path: 'profile', element: <ProfilePage /> },               // Celina 2
          { path: 'catches', element: <CatchLogPage /> },              // Celina 1
        ],
      },

      // Zahtev za ulogu autora - Celina 2
      {
        element: <ProtectedRoute roles={['ribolovac', 'autor']} />,
        children: [
          {
            path: 'author-request',
            element: <AuthorRequestPage />,
          },
        ],
      },

      // Samo autor
      {
        element: <ProtectedRoute roles={['autor']} />,
        children: [
          { path: 'locations/new', element: <LocationFormPage /> },    // Celina 3
          { path: 'locations/:id/edit', element: <LocationFormPage /> },
        ],
      },

      // Samo admin
      {
        element: <ProtectedRoute roles={['admin']} />,
        children: [
          { path: 'admin', element: <AdminPage /> },                   // Celina 2
          { path: 'admin/reports', element: <ReportsPage /> },         // Celina 2
        ],
      },

      { path: '*', element: <Placeholder title="Stranica ne postoji" owner="-" /> },
    ],
  },
])
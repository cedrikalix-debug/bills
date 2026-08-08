import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function RequireAgency({ children }) {
  const { profile, loading } = useAuth()

  if (loading) return null
  if (!profile?.agency_id) return <Navigate to="/onboarding" replace />

  return children
}

import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function RequireSubscription({ children }) {
  const { isSubscribed, loading } = useAuth()

  if (loading) return null
  if (!isSubscribed) return <Navigate to="/dashboard" replace />

  return children
}

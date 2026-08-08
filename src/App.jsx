import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import Onboarding from './pages/Onboarding.jsx'
import Settings from './pages/Settings.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Learning from './pages/Learning.jsx'
import LessonRouter from './pages/LessonRouter.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import RequireAgency from './components/RequireAgency.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <Onboarding />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <RequireAgency>
              <Dashboard />
            </RequireAgency>
          </ProtectedRoute>
        }
      />
      <Route
        path="/learning"
        element={
          <ProtectedRoute>
            <RequireAgency>
              <Learning />
            </RequireAgency>
          </ProtectedRoute>
        }
      />
      <Route
        path="/lesson/:slug"
        element={
          <ProtectedRoute>
            <RequireAgency>
              <LessonRouter />
            </RequireAgency>
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App

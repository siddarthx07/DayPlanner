import { Routes, Route, Navigate } from 'react-router-dom'
import { useApp } from './context/AppContext'
import Layout from './components/Layout'
import AuthPage from './pages/AuthPage'
import Dashboard from './pages/Dashboard'
import TaskInbox from './pages/TaskInbox'
import Habits from './pages/Habits'
import TimeBlock from './pages/TimeBlock'
import Review from './pages/Review'
import Settings from './pages/Settings'
import NotificationToast from './components/NotificationToast'

function ProtectedRoute({ children }) {
  const { user, loading } = useApp()
  if (loading) return (
    <div className="flex items-center justify-center h-screen bg-bg">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-text-muted text-sm font-mono">loading...</p>
      </div>
    </div>
  )
  if (!user) return <Navigate to="/auth" replace />
  return children
}

export default function App() {
  const { notification } = useApp()
  return (
    <>
      {notification && <NotificationToast {...notification} />}
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<Dashboard />} />
          <Route path="tasks" element={<TaskInbox />} />
          <Route path="habits" element={<Habits />} />
          <Route path="timeblock" element={<TimeBlock />} />
          <Route path="review" element={<Review />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

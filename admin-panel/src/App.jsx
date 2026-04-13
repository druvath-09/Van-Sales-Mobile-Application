import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { MockDataProvider } from './context/MockDataContext'
import { AuthProvider } from './context/AuthContext'
import DashboardLayout from './layouts/DashboardLayout'
import Dashboard from './pages/Dashboard'
import CreateJourneyPlan from './pages/CreateJourneyPlan'
import JourneyPlans from './pages/JourneyPlans'
import PlanDetails from './pages/PlanDetails'
import Login from './pages/Login'
import ProtectedRoute from './components/ProtectedRoute'
import './App.css'

function App() {
  return (
    <AuthProvider>
      <MockDataProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route path="/" element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }>
              <Route index element={<Dashboard />} />
              <Route path="create-plan" element={<CreateJourneyPlan />} />
              <Route path="plans" element={<JourneyPlans />} />
              <Route path="plans/:id" element={<PlanDetails />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </MockDataProvider>
    </AuthProvider>
  )
}

export default App

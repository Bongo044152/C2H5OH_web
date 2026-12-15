import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Shell } from './components/layout/Shell'
import { FeedbackLayer } from './components/common/FeedbackLayer'
import { useProject } from './store/project'
import { saveWorkspace } from './store/persistence'
import { DamagedPage, SetupWizardPage } from './pages/SetupWizardPage'
import { DroneManagementPage } from './pages/DroneManagementPage'
import { FormationPage } from './pages/FormationPage'
import { DashboardPage } from './pages/DashboardPage'
import { MonitoringPage } from './pages/MonitoringPage'
import { SettingsPage } from './pages/SettingsPage'

function SetupRoute() {
  const location = useLocation()
  return (
    <>
      {(location.pathname !== '/' || location.search) && <Navigate to="/" replace />}
      <SetupWizardPage />
    </>
  )
}

export default function App() {
  const stage = useProject((s) => s.stage)
  const dirty = useProject((s) => s.dirty || Object.keys(s.fieldIssues).length > 0)
  const enabled = useProject((s) => s.config.settings.simulation)
  useEffect(() => {
    if (!dirty) return
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  return (
    <>
      <HashRouter>
        {stage === 'damaged' ? (
          <DamagedPage />
        ) : stage === 'setup' ? (
          <SetupRoute />
        ) : (
          <Routes>
            <Route element={<Shell dirty={dirty} enabled={enabled} onSave={saveWorkspace} />}>
              <Route index element={<DashboardPage />} />
              <Route path="drones" element={<DroneManagementPage />} />
              <Route path="formations" element={<FormationPage />} />
              <Route path="monitor" element={<MonitoringPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        )}
      </HashRouter>
      <FeedbackLayer />
    </>
  )
}

import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ThemeProvider } from './context/ThemeContext'
import Landing from './pages/Landing'
import Overview from './pages/Overview'
import Repos from './pages/Repos'
import Activity from './pages/Activity'
import Insights from './pages/Insights'
import Compare from './pages/Compare'
import Report from './pages/Report'
import CardPage from './pages/Card'
import Settings from './pages/Settings'

export default function App() {
  return (
    <ThemeProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/u/:login" element={<AppShell />}>
            <Route index element={<Overview />} />
            <Route path="repos" element={<Repos />} />
            <Route path="activity" element={<Activity />} />
            <Route path="insights" element={<Insights />} />
            <Route path="compare" element={<Compare />} />
            <Route path="report" element={<Report />} />
            <Route path="card" element={<CardPage />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </ThemeProvider>
  )
}

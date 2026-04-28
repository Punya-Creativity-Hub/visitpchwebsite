import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

const AlumniPage = lazy(() => import('./pages/AlumniPage.jsx'))
const BudgetDataPage = lazy(() => import('./pages/BudgetDataPage.jsx'))
const ChampaignsPage = lazy(() => import('./pages/ChampaignsPage.jsx'))
const FounderMsgPage = lazy(() => import('./pages/FounderMsgPage.jsx'))
const FundPage = lazy(() => import('./pages/FundPage.jsx'))
const Gallery = lazy(() => import('./pages/Gallery.jsx'))
const HomePage = lazy(() => import('./pages/HomePage.jsx'))
const NewPage = lazy(() => import('./pages/NewPage.jsx'))
const TeamPage = lazy(() => import('./pages/TeamPage.jsx'))

function App() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/alumni" element={<AlumniPage />} />
        <Route path="/alumini" element={<Navigate to="/alumni" replace />} />
        <Route path="/champaigns" element={<ChampaignsPage />} />
        <Route path="/new" element={<NewPage />} />
        <Route path="/budgetData" element={<BudgetDataPage />} />
        <Route path="/fund" element={<FundPage />} />
        <Route path="/foundermsg" element={<FounderMsgPage />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default App

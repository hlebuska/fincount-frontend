import { Navigate, Outlet, Route, Routes } from 'react-router-dom'

import AppHeader from './components/app-header'
import CategoriesPage from './pages/categories'
import FileUploadPage from './pages/file-upload'
import TransactionsPage from './pages/transactions'

function AppLayout() {
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <Outlet />
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/file-upload" replace />} />
        <Route path="/file-upload" element={<FileUploadPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/categories" element={<CategoriesPage />} />
      </Route>
    </Routes>
  )
}

export default App

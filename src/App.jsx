import { Navigate, Route, Routes } from 'react-router-dom'
import { configured } from './lib/supabase'
import { useAuth } from './context/AuthContext'
import { useCustomization } from './context/CustomizationContext'
import { Loading } from './components/ui'
import Layout from './components/Layout'
import { Login, Register, Forgot, Reset } from './pages/Auth'
import Home from './pages/Home'
import Diary from './pages/Diary'
import Tasks from './pages/Tasks'
import Goals from './pages/Goals'
import Photos from './pages/Photos'
import Habits from './pages/Habits'
import Favorites from './pages/Favorites'
import Customize from './pages/Customize'
import Settings from './pages/Settings'

function Setup() {
  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <h1 className="brand">Meu Cantinho</h1>
        <p>O Supabase ainda não está configurado.</p>
        <ol className="muted">
          <li>Crie um projeto em supabase.com.</li>
          <li>Rode <b>supabase/schema.sql</b> no SQL Editor.</li>
          <li>Copie <b>.env.example</b> para <b>.env</b> e preencha URL e chave anon.</li>
          <li>Rode <b>npm run seed</b> para criar o usuário de teste e reinicie o <b>npm run dev</b>.</li>
        </ol>
      </div>
    </div>
  )
}

function Protected({ children }) {
  const { user, loading, recovery } = useAuth()
  const { ready } = useCustomization()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace />
  if (recovery) return <Navigate to="/redefinir" replace />
  if (!ready) return <Loading />
  return children
}

function Guest({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  return user ? <Navigate to="/" replace /> : children
}

export default function App() {
  if (!configured) return <Setup />
  return (
    <Routes>
      <Route path="/login" element={<Guest><Login /></Guest>} />
      <Route path="/cadastro" element={<Guest><Register /></Guest>} />
      <Route path="/esqueci" element={<Guest><Forgot /></Guest>} />
      <Route path="/redefinir" element={<Reset />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Home />} />
        <Route path="diario" element={<Diary />} />
        <Route path="fotos" element={<Photos />} />
        <Route path="metas" element={<Goals />} />
        <Route path="tarefas" element={<Tasks />} />
        <Route path="habitos" element={<Habits />} />
        <Route path="favoritos" element={<Favorites />} />
        <Route path="personalizar" element={<Customize />} />
        <Route path="configuracoes" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

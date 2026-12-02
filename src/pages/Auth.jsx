import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Field } from '../components/ui'

const traduz = (m = '') => {
  if (/invalid login/i.test(m)) return 'E-mail ou senha incorretos.'
  if (/already registered|already been registered/i.test(m)) return 'Este e-mail já está cadastrado.'
  if (/email not confirmed/i.test(m)) return 'Confirme seu e-mail antes de entrar.'
  if (/rate limit|too many/i.test(m)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.'
  if (/password/i.test(m) && /least|short|weak/i.test(m)) return 'A senha é muito fraca (mínimo 6 caracteres).'
  return m
}
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

function Shell({ title, children, footer }) {
  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <div className="bow">🎀</div>
        <h1 className="brand">Meu Cantinho</h1>
        <p className="tagline">Seu espaço. Seu mundo. Seu jeito.</p>
        <h2>{title}</h2>
        {children}
        <div className="auth-foot">{footer}</div>
      </div>
    </div>
  )
}

function useSubmit(fn) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const run = async (e) => {
    e.preventDefault()
    setErr(''); setInfo(''); setBusy(true)
    try { await fn({ setErr, setInfo }) } catch (x) { setErr(traduz(x.message)) }
    setBusy(false)
  }
  return { busy, err, info, run }
}

export function Login() {
  const { signIn } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const f = useSubmit(async ({ setErr }) => {
    if (!validEmail(email)) return setErr('Informe um e-mail válido.')
    if (!password) return setErr('Informe a senha.')
    const { error } = await signIn(email.trim(), password)
    if (error) return setErr(traduz(error.message))
    nav('/')
  })
  return (
    <Shell title="Entrar" footer={<>Ainda não tem conta? <Link to="/cadastro">Criar conta</Link></>}>
      <form onSubmit={f.run} className="stack" noValidate>
        <Field label="E-mail"><input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Senha"><input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {f.err && <div className="alert error">{f.err}</div>}
        <button className="btn primary" disabled={f.busy}>{f.busy ? 'Entrando…' : 'Entrar'}</button>
        <Link to="/esqueci" className="center small">Esqueci minha senha</Link>
      </form>
    </Shell>
  )
}

export function Register() {
  const { signUp, user } = useAuth()
  const [v, setV] = useState({ name: '', email: '', password: '', confirm: '' })
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const f = useSubmit(async ({ setErr, setInfo }) => {
    if (v.name.trim().length < 2) return setErr('Informe seu nome.')
    if (!validEmail(v.email)) return setErr('Informe um e-mail válido.')
    if (v.password.length < 8) return setErr('A senha precisa ter ao menos 8 caracteres.')
    if (v.password !== v.confirm) return setErr('As senhas não conferem.')
    const { data, error } = await signUp(v.name.trim(), v.email.trim(), v.password)
    if (error) return setErr(traduz(error.message))
    if (!data.session) setInfo('Conta criada! Verifique seu e-mail para confirmar o cadastro e depois entre.')
  })
  if (user) return <Navigate to="/" replace />
  return (
    <Shell title="Criar conta" footer={<>Já tem conta? <Link to="/login">Entrar</Link></>}>
      <form onSubmit={f.run} className="stack" noValidate>
        <Field label="Nome"><input className="input" autoComplete="name" value={v.name} onChange={set('name')} /></Field>
        <Field label="E-mail"><input className="input" type="email" autoComplete="email" value={v.email} onChange={set('email')} /></Field>
        <Field label="Senha" hint="Mínimo de 8 caracteres"><input className="input" type="password" autoComplete="new-password" value={v.password} onChange={set('password')} /></Field>
        <Field label="Confirmar senha"><input className="input" type="password" autoComplete="new-password" value={v.confirm} onChange={set('confirm')} /></Field>
        {f.err && <div className="alert error">{f.err}</div>}
        {f.info && <div className="alert ok">{f.info}</div>}
        <button className="btn primary" disabled={f.busy}>{f.busy ? 'Criando…' : 'Criar conta'}</button>
      </form>
    </Shell>
  )
}

export function Forgot() {
  const { sendReset } = useAuth()
  const [email, setEmail] = useState('')
  const f = useSubmit(async ({ setErr, setInfo }) => {
    if (!validEmail(email)) return setErr('Informe um e-mail válido.')
    const { error } = await sendReset(email.trim())
    if (error) return setErr(traduz(error.message))
    setInfo('Se o e-mail existir, enviamos um link para redefinir a senha.')
  })
  return (
    <Shell title="Recuperar senha" footer={<Link to="/login">Voltar para o login</Link>}>
      <form onSubmit={f.run} className="stack" noValidate>
        <Field label="E-mail"><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        {f.err && <div className="alert error">{f.err}</div>}
        {f.info && <div className="alert ok">{f.info}</div>}
        <button className="btn primary" disabled={f.busy}>{f.busy ? 'Enviando…' : 'Enviar link'}</button>
      </form>
    </Shell>
  )
}

export function Reset() {
  const { updatePassword, session, loading, setRecovery } = useAuth()
  const nav = useNavigate()
  const [p, setP] = useState('')
  const [c, setC] = useState('')
  const f = useSubmit(async ({ setErr }) => {
    if (p.length < 8) return setErr('A senha precisa ter ao menos 8 caracteres.')
    if (p !== c) return setErr('As senhas não conferem.')
    const { error } = await updatePassword(p)
    if (error) return setErr(traduz(error.message))
    setRecovery(false)
    nav('/')
  })
  if (!loading && !session) return <Navigate to="/login" replace />
  return (
    <Shell title="Nova senha" footer={null}>
      <form onSubmit={f.run} className="stack" noValidate>
        <Field label="Nova senha"><input className="input" type="password" autoComplete="new-password" value={p} onChange={(e) => setP(e.target.value)} /></Field>
        <Field label="Confirmar nova senha"><input className="input" type="password" autoComplete="new-password" value={c} onChange={(e) => setC(e.target.value)} /></Field>
        {f.err && <div className="alert error">{f.err}</div>}
        <button className="btn primary" disabled={f.busy}>{f.busy ? 'Salvando…' : 'Salvar nova senha'}</button>
      </form>
    </Shell>
  )
}

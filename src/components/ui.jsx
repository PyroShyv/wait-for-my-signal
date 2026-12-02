import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { X, Loader2 } from 'lucide-react'

const ToastCtx = createContext(() => {})
const ConfirmCtx = createContext(async () => false)
export const useToast = () => useContext(ToastCtx)
export const useConfirm = () => useContext(ConfirmCtx)

export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [conf, setConf] = useState(null)
  const toast = useCallback((msg, type = 'ok') => {
    const id = Math.random()
    setToasts((t) => [...t, { id, msg, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])
  const confirm = useCallback((msg, label = 'Excluir') => new Promise((res) => setConf({ msg, res, label })), [])
  const close = (v) => { conf.res(v); setConf(null) }
  return (
    <ToastCtx.Provider value={toast}>
      <ConfirmCtx.Provider value={confirm}>
        {children}
        <div className="toasts" role="status" aria-live="polite">
          {toasts.map((t) => <div key={t.id} className={`toast ${t.type}`}>{t.msg}</div>)}
        </div>
        {conf && (
          <Modal title="Tem certeza?" onClose={() => close(false)}>
            <p>{conf.msg}</p>
            <div className="row end">
              <button className="btn ghost" onClick={() => close(false)}>Cancelar</button>
              <button className="btn danger" onClick={() => close(true)}>{conf.label}</button>
            </div>
          </Modal>
        )}
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  )
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal card ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      <div className="row">{children}</div>
    </div>
  )
}

export const Loading = () => <div className="loading"><Loader2 className="spin" size={22} /> Carregando…</div>

export const Empty = ({ icon, text, children }) => (
  <div className="empty">
    <div className="empty-icon">{icon}</div>
    <p>{text}</p>
    {children}
  </div>
)

export const Field = ({ label, children, hint }) => (
  <label className="field">
    <span>{label}</span>
    {children}
    {hint && <small className="muted">{hint}</small>}
  </label>
)

export const fmtDate = (d) => (d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR') : '')

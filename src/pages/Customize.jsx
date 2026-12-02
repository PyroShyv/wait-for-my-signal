import { useAuth } from '../context/AuthContext'
import { BODY_FONTS, DEFAULT_LAYOUT, HEAD_FONTS, THEMES, useCustomization } from '../context/CustomizationContext'
import { SignedImg, removeFiles, uploadImage } from '../lib/storage'
import { Field, PageHeader, useToast } from '../components/ui'

export default function Customize() {
  const { user } = useAuth()
  const { cfg, save, status } = useCustomization()
  const toast = useToast()
  const lc = cfg.layout_config
  const t = THEMES[cfg.theme] || THEMES.vintage

  const wallpaper = async (file) => {
    if (!file) return
    try {
      const path = await uploadImage(user.id, file, 'papel-de-parede')
      if (cfg.background_url) removeFiles(cfg.background_url)
      save({ background_url: path })
      toast('Papel de parede atualizado.')
    } catch (e) { toast(e.message, 'error') }
  }

  return (
    <>
      <PageHeader title="Personalização" subtitle="As mudanças aparecem na hora e ficam salvas na sua conta.">
        <small className="muted">{status === 'saving' ? 'Salvando…' : status === 'saved' ? 'Salvo ✓' : status === 'error' ? 'Erro ao salvar' : ''}</small>
      </PageHeader>

      <section className="card pad-lg stack">
        <h3>Tema</h3>
        <div className="themes">
          {Object.entries(THEMES).map(([k, th]) => (
            <button key={k} className={`theme-tile ${cfg.theme === k ? 'on' : ''}`} onClick={() => save({ theme: k, primary_color: null, secondary_color: null, font_family: null })}
              style={{ background: th.bg, color: th.text, fontFamily: `'${th.head}', serif` }}>
              <span className="swatches"><i style={{ background: th.primary }} /><i style={{ background: th.secondary }} /><i style={{ background: th.card }} /></span>
              {th.label}
            </button>
          ))}
        </div>
      </section>

      <section className="card pad-lg stack">
        <h3>Cores</h3>
        <div className="grid2">
          <Field label="Cor principal">
            <div className="row"><input type="color" value={cfg.primary_color || t.primary} onChange={(e) => save({ primary_color: e.target.value })} />
              {cfg.primary_color && <button className="btn ghost sm" onClick={() => save({ primary_color: null })}>Usar a do tema</button>}</div>
          </Field>
          <Field label="Cor secundária">
            <div className="row"><input type="color" value={cfg.secondary_color || t.secondary} onChange={(e) => save({ secondary_color: e.target.value })} />
              {cfg.secondary_color && <button className="btn ghost sm" onClick={() => save({ secondary_color: null })}>Usar a do tema</button>}</div>
          </Field>
        </div>
      </section>

      <section className="card pad-lg stack">
        <h3>Fontes</h3>
        <div className="grid2">
          <Field label="Títulos (serifada elegante)">
            <select className="input" value={cfg.font_family || t.head} onChange={(e) => save({ font_family: e.target.value })} style={{ fontFamily: `'${cfg.font_family || t.head}'` }}>
              {HEAD_FONTS.map((f) => <option key={f} style={{ fontFamily: f }}>{f}</option>)}
            </select>
          </Field>
          <Field label="Textos">
            <select className="input" value={lc.bodyFont || 'Inter'} onChange={(e) => save({ layout_config: { bodyFont: e.target.value } })}>
              {BODY_FONTS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </Field>
        </div>
        <Field label={`Tamanho do texto: ${Math.round((lc.fontScale || 1) * 100)}%`}>
          <input type="range" min="0.85" max="1.25" step="0.05" value={lc.fontScale || 1} onChange={(e) => save({ layout_config: { fontScale: Number(e.target.value) } })} />
        </Field>
        <p className="preview-title">Assim ficam seus títulos ♡</p>
      </section>

      <section className="card pad-lg stack">
        <h3>Formato dos cartões</h3>
        <div className="row gap">
          {[['square', 'Retos'], ['soft', 'Suaves'], ['round', 'Bem redondos']].map(([k, l]) => (
            <button key={k} className={`chip btn-chip ${lc.cardStyle === k ? 'on' : ''}`} onClick={() => save({ layout_config: { cardStyle: k } })}>{l}</button>
          ))}
        </div>
      </section>

      <section className="card pad-lg stack">
        <h3>Papel de parede</h3>
        {cfg.background_url && <SignedImg path={cfg.background_url} className="wall-preview" alt="Papel de parede atual" />}
        <div className="row gap wrap">
          <label className="btn primary">Enviar imagem
            <input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { wallpaper(e.target.files[0]); e.target.value = '' }} />
          </label>
          {cfg.background_url && <button className="btn ghost" onClick={() => { removeFiles(cfg.background_url); save({ background_url: null }) }}>Remover</button>}
        </div>
        <small className="muted">JPG, PNG ou WEBP até 5 MB. Para figurinhas e ícones próprios, adicione o widget “Figurinha” na página inicial.</small>
      </section>

      <div className="row end">
        <button className="btn ghost" onClick={() => save({ layout_config: { widgets: DEFAULT_LAYOUT.widgets } })}>Restaurar widgets padrão</button>
      </div>
    </>
  )
}

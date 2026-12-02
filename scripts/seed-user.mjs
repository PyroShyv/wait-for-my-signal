// Cria (ou atualiza) o usuário de demonstração e alguns dados de exemplo.
// Uso: npm run seed   (precisa de .env com VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY)
import { createClient } from '@supabase/supabase-js'

const EMAIL = 'email@email.com'
const PASSWORD = 'Email@2026'
const NAME = 'Ray'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Faltam VITE_SUPABASE_URL e/ou SUPABASE_SERVICE_ROLE_KEY no .env')
  process.exit(1)
}
const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

async function findUser() {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 })
    if (error) throw error
    const u = data.users.find((x) => x.email?.toLowerCase() === EMAIL)
    if (u) return u
    if (data.users.length < 200) return null
  }
  return null
}

let user = await findUser()
if (user) {
  const { error } = await admin.auth.admin.updateUserById(user.id, {
    password: PASSWORD, email_confirm: true, user_metadata: { name: NAME },
  })
  if (error) throw error
  console.log('Usuário já existia: senha redefinida e e-mail confirmado.')
} else {
  const { data, error } = await admin.auth.admin.createUser({
    email: EMAIL, password: PASSWORD, email_confirm: true, user_metadata: { name: NAME },
  })
  if (error) throw error
  user = data.user
  console.log('Usuário criado.')
}
const uid = user.id

// garante perfil/personalização (caso o trigger ainda não existisse)
await admin.from('profiles').upsert({ user_id: uid, name: NAME }, { onConflict: 'user_id' })
await admin.from('user_customization').upsert({ user_id: uid }, { onConflict: 'user_id' })

// dados de exemplo (só se o usuário ainda estiver vazio)
const { count } = await admin.from('tasks').select('id', { count: 'exact', head: true }).eq('user_id', uid)
if (!count) {
  const today = new Date().toLocaleDateString('sv-SE')
  await admin.from('tasks').insert([
    { user_id: uid, title: 'Estudar para a prova', priority: 'alta', category: 'Estudos', due_date: today, completed: true },
    { user_id: uid, title: 'Ler um livro', priority: 'media', category: 'Pessoal' },
    { user_id: uid, title: 'Fazer exercícios', priority: 'baixa', category: 'Saúde', due_date: today },
    { user_id: uid, title: 'Organizar o quarto', priority: 'media', category: 'Casa' },
    { user_id: uid, title: 'Beber água ♡', priority: 'baixa', category: 'Saúde' },
  ])
  await admin.from('goals').insert([
    { user_id: uid, title: 'Viajar pelo mundo ✈️', description: 'Conhecer um país novo por ano.', progress: 60 },
    { user_id: uid, title: 'Ler 50 livros', description: 'Meta do ano.', progress: 24 },
  ])
  const { data: habits } = await admin.from('habits').insert([
    { user_id: uid, name: 'Ler 20 minutos', description: 'Um pouquinho por dia' },
    { user_id: uid, name: 'Beber 2L de água' },
  ]).select()
  const logs = []
  for (const h of habits) for (let i = 0; i < 3; i++) {
    const d = new Date(); d.setDate(d.getDate() - i)
    logs.push({ user_id: uid, habit_id: h.id, completed_at: d.toLocaleDateString('sv-SE') })
  }
  await admin.from('habit_logs').insert(logs)
  await admin.from('diary_entries').insert({
    user_id: uid, title: 'Primeira página do meu cantinho',
    content: 'Hoje comecei meu diário aqui. Que este espaço seja leve e cheio de boas coisas ♡',
  })
  await admin.from('favorites').insert([
    { user_id: uid, type: 'frase', title: 'Sonhe, planeje, conquiste.', content: 'Sonhe, planeje, conquiste. ♡' },
    { user_id: uid, type: 'frase', title: 'Um passo de cada vez', content: 'Um passo de cada vez ainda é caminhar.' },
  ])
  console.log('Dados de exemplo criados.')
}
console.log(`\nPronto! Entre com:\n  e-mail: ${EMAIL}\n  senha:  ${PASSWORD}`)

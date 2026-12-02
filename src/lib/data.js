import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/ui'

export const iso = (d = new Date()) => d.toLocaleDateString('sv-SE') // AAAA-MM-DD local
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export const today = () => iso()

/** CRUD genérico de uma tabela (a RLS garante que só vêm linhas do próprio usuário). */
export function useTable(table, { order = 'created_at', asc = false } = {}) {
  const { user } = useAuth()
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const { data, error } = await supabase.from(table).select('*').order(order, { ascending: asc })
    if (error) toast(`Erro ao carregar: ${error.message}`, 'error')
    else setRows(data)
    setLoading(false)
  }, [table, order, asc, toast])
  useEffect(() => { load() }, [load])

  const add = async (values) => {
    const { data, error } = await supabase.from(table).insert({ ...values, user_id: user.id }).select().single()
    if (error) { toast(`Não foi possível salvar: ${error.message}`, 'error'); return null }
    await load()
    return data
  }
  const update = async (id, values) => {
    const { data, error } = await supabase.from(table).update(values).eq('id', id).select().single()
    if (error) { toast(`Não foi possível atualizar: ${error.message}`, 'error'); return null }
    setRows((r) => r.map((x) => (x.id === id ? data : x)))
    return data
  }
  const remove = async (id) => {
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) { toast(`Não foi possível excluir: ${error.message}`, 'error'); return false }
    setRows((r) => r.filter((x) => x.id !== id))
    return true
  }
  return { rows, loading, add, update, remove, reload: load }
}

/** Hábitos + registros diários + sequência de dias. */
export function useHabits() {
  const { user } = useAuth()
  const toast = useToast()
  const habits = useTable('habits', { order: 'created_at', asc: true })
  const [logs, setLogs] = useState([])
  const [loadingLogs, setLoadingLogs] = useState(true)

  const loadLogs = useCallback(async () => {
    const since = iso(addDays(new Date(), -400))
    const { data, error } = await supabase.from('habit_logs').select('*').gte('completed_at', since)
    if (error) toast(`Erro ao carregar registros: ${error.message}`, 'error')
    else setLogs(data)
    setLoadingLogs(false)
  }, [toast])
  useEffect(() => { loadLogs() }, [loadLogs])

  const byHabit = useMemo(() => {
    const m = {}
    for (const l of logs) (m[l.habit_id] ||= new Set()).add(l.completed_at)
    return m
  }, [logs])

  const streak = (habitId) => {
    const set = byHabit[habitId]
    if (!set) return 0
    let d = new Date()
    if (!set.has(iso(d))) d = addDays(d, -1) // ainda dá tempo de fazer hoje
    let n = 0
    while (set.has(iso(d))) { n++; d = addDays(d, -1) }
    return n
  }
  const done = (habitId, date) => Boolean(byHabit[habitId]?.has(date))

  const toggle = async (habitId, date = today()) => {
    if (done(habitId, date)) {
      const { error } = await supabase.from('habit_logs').delete().eq('habit_id', habitId).eq('completed_at', date)
      if (error) return toast(error.message, 'error')
      setLogs((l) => l.filter((x) => !(x.habit_id === habitId && x.completed_at === date)))
    } else {
      const { data, error } = await supabase.from('habit_logs')
        .insert({ user_id: user.id, habit_id: habitId, completed_at: date }).select().single()
      if (error) return toast(error.message, 'error')
      setLogs((l) => [...l, data])
    }
  }
  const total = (habitId) => byHabit[habitId]?.size || 0
  return { ...habits, loading: habits.loading || loadingLogs, streak, done, toggle, total }
}

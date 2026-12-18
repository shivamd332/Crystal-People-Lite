import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigured = Boolean(url && key)
export const supabase = supabaseConfigured ? createClient(url, key) : null

// First day of month as YYYY-MM-DD, in local time (avoids UTC off-by-one).
export function monthStart(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

export function monthLabel(iso) {
  const [y, m] = iso.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' })
}

export async function getEmployeeReviews(employeeId) {
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('employee_id', employeeId)
    .order('month', { ascending: false })
  if (error) throw error
  return data
}

export async function getMonthReviews(month) {
  const { data, error } = await supabase.from('reviews').select('*').eq('month', month)
  if (error) throw error
  return data
}

// One row per employee per month: resubmitting updates the existing review.
export async function saveReview(row) {
  const { data, error } = await supabase
    .from('reviews')
    .upsert(row, { onConflict: 'employee_id,month' })
    .select()
    .single()
  if (error) throw error
  return data
}

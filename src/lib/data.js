import { supabase } from './supabaseClient.js'

export async function fetchAgency(agencyId) {
  const { data, error } = await supabase.from('agencies').select('*').eq('id', agencyId).single()
  if (error) throw error
  return data
}

export async function startCheckout(priceId) {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session) throw new Error('Not signed in')

  const res = await fetch('/api/create-checkout-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ priceId }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Could not start checkout')
  return data.url
}

export async function fetchTeamWithProgress(agencyId) {
  const { data: members, error: mErr } = await supabase
    .from('profiles')
    .select('id, full_name, job_title, role')
    .eq('agency_id', agencyId)
  if (mErr) throw mErr

  const ids = members.map((m) => m.id)
  let progressByUser = {}
  if (ids.length) {
    const { data: progress, error: pErr } = await supabase
      .from('lesson_progress')
      .select('user_id, lesson_id, status, current_step, completed_at')
      .in('user_id', ids)
    if (pErr) throw pErr
    progressByUser = progress.reduce((acc, p) => {
      ;(acc[p.user_id] ||= []).push(p)
      return acc
    }, {})
  }

  return members.map((m) => ({ ...m, progress: progressByUser[m.id] ?? [] }))
}

export async function fetchPendingInvites(agencyId) {
  const { data, error } = await supabase
    .from('agency_invites')
    .select('*')
    .eq('agency_id', agencyId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createInvite(agencyId, email, invitedBy) {
  const { data, error } = await supabase
    .from('agency_invites')
    .insert({ agency_id: agencyId, email: email || null, invited_by: invitedBy })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function fetchPublishedLessons() {
  const { data, error } = await supabase
    .from('lessons')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data
}

export async function assignLessonToTeam(agencyId, lessonId, memberIds, assignedBy) {
  const rows = memberIds.map((assigned_to) => ({
    agency_id: agencyId,
    lesson_id: lessonId,
    assigned_to,
    assigned_by: assignedBy,
  }))
  const { error } = await supabase
    .from('lesson_assignments')
    .upsert(rows, { onConflict: 'lesson_id,assigned_to', ignoreDuplicates: true })
  if (error) throw error
}

export async function fetchMyAssignments(userId) {
  const { data, error } = await supabase
    .from('lesson_assignments')
    .select('lesson_id, created_at, lessons ( id, title, description, category, kind, est_minutes, time_saved_label )')
    .eq('assigned_to', userId)
  if (error) throw error

  const lessonIds = data.map((a) => a.lesson_id)
  let progressById = {}
  if (lessonIds.length) {
    const { data: progress, error: pErr } = await supabase
      .from('lesson_progress')
      .select('lesson_id, status, current_step, completed_at')
      .eq('user_id', userId)
      .in('lesson_id', lessonIds)
    if (pErr) throw pErr
    progressById = Object.fromEntries(progress.map((p) => [p.lesson_id, p]))
  }

  return data.map((a) => ({
    ...a.lessons,
    assignedAt: a.created_at,
    progress: progressById[a.lesson_id] ?? null,
  }))
}

export async function upsertLessonProgress(userId, lessonId, fields) {
  const { error } = await supabase
    .from('lesson_progress')
    .upsert(
      { user_id: userId, lesson_id: lessonId, ...fields },
      { onConflict: 'user_id,lesson_id' }
    )
  if (error) throw error
}

export async function fetchMyProgress(userId, lessonId) {
  const { data, error } = await supabase
    .from('lesson_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('lesson_id', lessonId)
    .maybeSingle()
  if (error) throw error
  return data
}

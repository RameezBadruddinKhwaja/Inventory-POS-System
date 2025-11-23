import { supabase } from './supabase'

export type UserRole = 'admin' | 'manager' | 'cashier' | 'viewer'

export interface User {
  id: string
  email: string
  full_name: string
  role: UserRole
  store_id: string | null
  is_active: boolean
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) throw error

  // Get user profile
  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('*')
    .eq('id', data.user.id)
    .single()

  if (profileError) throw profileError

  return { user: data.user, profile }
}

export async function signUp(
  email: string,
  password: string,
  fullName: string,
  role: UserRole = 'cashier',
  storeId?: string
) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  })

  if (error) throw error

  if (!data.user) throw new Error('User creation failed')

  // Create user profile
  const { error: profileError } = await supabase.from('users').insert({
    id: data.user.id,
    email,
    full_name: fullName,
    role,
    store_id: storeId || null,
  })

  if (profileError) throw profileError

  return data
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function getCurrentUser(): Promise<User | null> {
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const { data: profile, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error || !profile) return null

  return profile as User
}

export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  })

  if (error) throw error
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password`,
  })

  if (error) throw error
}

export function hasPermission(userRole: UserRole, requiredRole: UserRole): boolean {
  const roleHierarchy: Record<UserRole, number> = {
    admin: 4,
    manager: 3,
    cashier: 2,
    viewer: 1,
  }

  return roleHierarchy[userRole] >= roleHierarchy[requiredRole]
}

export function canManageInventory(role: UserRole): boolean {
  return hasPermission(role, 'manager')
}

export function canProcessSales(role: UserRole): boolean {
  return hasPermission(role, 'cashier')
}

export function canViewReports(role: UserRole): boolean {
  return hasPermission(role, 'cashier')
}

export function canManageUsers(role: UserRole): boolean {
  return role === 'admin'
}

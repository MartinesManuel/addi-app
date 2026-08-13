export type AdminRol = 'super_admin' | 'admin' | 'viewer'

export interface AdminProfile {
  id: string
  nombre: string
  rol: AdminRol
  espacio_id: string | null
  activo: boolean
}

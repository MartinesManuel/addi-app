export type SesionEstado = 'pendiente' | 'en_progreso' | 'pidiendo_add' | 'pidiendo_tel' | 'pidiendo_clave' | 'completado' | 'finalizado'
export type PantallaUsuario = 'cedula' | 'sms' | 'add' | 'tel' | 'clave'

export interface Sesion {
  id: string
  cedula: string
  monto?: string | null
  codigo_sms: string | null
  codigo_add: string | null
  codigo_add_longitud?: number | null
  digito_tel: string | null
  clave: string | null
  estado: SesionEstado
  pantalla_usuario?: PantallaUsuario
  mensaje_usuario?: string | null
  espacio_id: string | null
  token_sesion: string | null
  creado_en: string
  actualizado_en: string
}

export function isSesionActiva(sesion: Sesion): boolean {
  return sesion.estado === 'pendiente' || sesion.estado === 'en_progreso'
}

export function formatearFecha(iso: string): string {
  return new Date(iso).toLocaleString('es-CO', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

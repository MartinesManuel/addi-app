'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, EyeOff, Lock, LogOut, MessageSquareText, Phone, UserRound, KeyRound } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { formatearFecha, type Sesion } from '@/lib/sesiones'
import { TelModal } from './tel-modal'
import { AddModal } from './add-modal'

const PAGE_SIZE = 10

interface SessionsTableProps {
  sesiones: Sesion[]
  cargando: boolean
}

const ETIQUETA_ESTADO: Record<Sesion['estado'], string> = {
  pendiente: 'Pendiente',
  en_progreso: 'En progreso',
  pidiendo_add: 'Pidiendo Add',
  pidiendo_tel: 'Pidiendo Tel',
  pidiendo_clave: 'Pidiendo Clave',
  completado: 'Completado',
  finalizado: 'Finalizado',
}

export function SessionsTable({ sesiones, cargando }: SessionsTableProps) {
  const [revisados, setRevisados] = useState<Record<string, boolean>>({})
  const [modalTel, setModalTel] = useState<Sesion | null>(null)
  const [modalAdd, setModalAdd] = useState<Sesion | null>(null)
  const [errorSesion, setErrorSesion] = useState<Record<string, string>>({})
  const [pagina, setPagina] = useState(1)
  
  const telButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const addButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  // Reset to page 1 when session count changes (new INSERT or DELETE)
  const prevCountRef = useRef(sesiones.length)
  useEffect(() => {
    if (sesiones.length !== prevCountRef.current) {
      setPagina(1)
      prevCountRef.current = sesiones.length
    }
  }, [sesiones.length])

  const totalPaginas = Math.max(1, Math.ceil(sesiones.length / PAGE_SIZE))
  const sesionesPagina = sesiones.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE)

  const mostrarError = (id: string, mensaje: string) => {
    setErrorSesion((prev) => ({ ...prev, [id]: mensaje }))
    setTimeout(() => {
      setErrorSesion((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    }, 5000)
  }

  const handlePedirCedula = async (sesion: Sesion) => {
    if (sesion.pantalla_usuario === 'cedula') {
      mostrarError(sesion.id, 'La cédula ingresada es incorrecta.')
      const { error } = await supabase
        .from('sesiones_demo')
        .update({ mensaje_usuario: 'La cédula ingresada es incorrecta.' })
        .eq('id', sesion.id)
      if (error) console.error('Error pidiendo cédula:', error)
      return
    }
    
    const { error } = await supabase
      .from('sesiones_demo')
      .update({ estado: 'pendiente', pantalla_usuario: 'cedula', mensaje_usuario: null })
      .eq('id', sesion.id)
    if (error) console.error('Error pidiendo cédula:', error)
  }

  const handleAutorizarSms = async (sesion: Sesion) => {
    if (sesion.pantalla_usuario === 'sms') {
      mostrarError(sesion.id, 'El código SMS es incorrecto.')
      const { error } = await supabase
        .from('sesiones_demo')
        .update({ mensaje_usuario: 'El código SMS ingresado es incorrecto.' })
        .eq('id', sesion.id)
      if (error) console.error('Error enviando error de SMS:', error)
      return
    }
    const { error } = await supabase
      .from('sesiones_demo')
      .update({ estado: 'en_progreso', pantalla_usuario: 'sms', mensaje_usuario: null })
      .eq('id', sesion.id)
    if (error) console.error('Error autorizando SMS:', error)
  }

  const handlePedirClave = async (sesion: Sesion) => {
    if (sesion.pantalla_usuario === 'clave') {
      mostrarError(sesion.id, 'La contraseña ingresada es incorrecta.')
      const { error } = await supabase
        .from('sesiones_demo')
        .update({ mensaje_usuario: 'La contraseña ingresada es incorrecta.' })
        .eq('id', sesion.id)
      if (error) console.error('Error enviando error de clave:', error)
      return
    }
    const { error } = await supabase
      .from('sesiones_demo')
      .update({ estado: 'pidiendo_clave', pantalla_usuario: 'clave', mensaje_usuario: null })
      .eq('id', sesion.id)
    if (error) console.error('Error pidiendo clave:', error)
  }

  const toggleRevisado = (id: string) => {
    setRevisados((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const abrirModalAdd = (sesion: Sesion) => {
    setModalAdd(sesion)
  }

  const cerrarModalAdd = () => {
    setModalAdd(null)
    const trigger = modalAdd && addButtonRefs.current[modalAdd.id]
    requestAnimationFrame(() => trigger?.focus())
  }

  const abrirModalTel = async (sesion: Sesion) => {
    setModalTel(sesion)
    const { error } = await supabase
      .from('sesiones_demo')
      .update({ estado: 'pidiendo_tel', pantalla_usuario: 'tel', mensaje_usuario: null })
      .eq('id', sesion.id)
    if (error) console.error('Error cambiando estado a pidiendo_tel:', error)
  }

  const cerrarModalTel = () => {
    setModalTel(null)
    const trigger = modalTel && telButtonRefs.current[modalTel.id]
    requestAnimationFrame(() => trigger?.focus())
  }

  const handleSalir = async (sesion: Sesion) => {
    if (sesion.estado === 'finalizado') {
      mostrarError(sesion.id, 'La sesión ya está finalizada.')
      return
    }
    const { error } = await supabase
      .from('sesiones_demo')
      .update({ estado: 'finalizado' })
      .eq('id', sesion.id)
    if (error) console.error('Error cambiando estado a finalizado:', error)
  }

  return (
    <section className="table-wrap" aria-label="Lista de sesiones en tiempo real">
      <table className="admin-table">
        <thead>
          <tr>
            <th scope="col">Cédula</th>
            <th scope="col">Contraseña</th>
            <th scope="col">Estado</th>
            <th scope="col">Código SMS</th>
            <th scope="col">Código add</th>
            <th scope="col">Dígito tel</th>
            <th scope="col">Creado</th>
            <th scope="col">Control</th>
          </tr>
        </thead>
        <tbody>
          {cargando ? (
            <tr>
              <td colSpan={8} className="table-empty">Cargando sesiones...</td>
            </tr>
          ) : sesiones.length === 0 ? (
            <tr>
              <td colSpan={8} className="table-empty">Sin sesiones todavía. Espera a que un usuario ingrese su cédula.</td>
            </tr>
          ) : (
            sesionesPagina.map((sesion) => (
              <tr key={sesion.id}>
                <td className="td-cedula">
                  {sesion.cedula}
                  {errorSesion[sesion.id] && (
                    <div style={{ color: 'var(--color-destructive)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                      {errorSesion[sesion.id]}
                    </div>
                  )}
                </td>
                <td>
                  <span className="mono">{sesion.clave ?? '—'}</span>
                </td>
                <td>
                  <span className={`estado-badge estado-badge--${sesion.estado}`}>{ETIQUETA_ESTADO[sesion.estado]}</span>
                </td>
                <td>
                  <span className="mono">{sesion.codigo_sms ?? '—'}</span>
                </td>
                <td>
                  <span className={`mono code-add ${revisados[sesion.id] ? 'code-add--revisado' : ''}`}>
                    {sesion.codigo_add ?? '—'}
                  </span>
                </td>
                <td>
                  <span className="mono">{sesion.digito_tel ?? '—'}</span>
                </td>
                <td className="td-hora">{formatearFecha(sesion.creado_en)}</td>
                <td>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn-control"
                      onClick={() => handlePedirCedula(sesion)}
                      title="Pedir cédula (estado pendiente)"
                    >
                      <UserRound size={15} /> Cédula
                    </button>
                    <button
                      type="button"
                      className="btn-control btn-control--primary"
                      onClick={() => handleAutorizarSms(sesion)}
                      title="Pasar estado a en_progreso"
                    >
                      <MessageSquareText size={15} /> SMS
                    </button>
                    <button
                      type="button"
                      className="btn-control"
                      onClick={() => abrirModalAdd(sesion)}
                      ref={(el) => { addButtonRefs.current[sesion.id] = el }}
                      title="Pedir código adicional"
                      style={{ color: 'var(--color-primary)', background: 'var(--color-primary-foreground)' }}
                    >
                      <KeyRound size={15} /> Add
                    </button>
                    <button
                      type="button"
                      className="btn-control btn-control--clave"
                      onClick={() => handlePedirClave(sesion)}
                      title="Pedir contraseña al usuario"
                    >
                      <Lock size={15} /> Clave
                    </button>
                    <button
                      type="button"
                      className="btn-control"
                      onClick={() => toggleRevisado(sesion.id)}
                      aria-pressed={revisados[sesion.id] ?? false}
                      title="Marcar código add como revisado"
                    >
                      {revisados[sesion.id] ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                    <button
                      type="button"
                      className="btn-control btn-control--tel"
                      onClick={() => abrirModalTel(sesion)}
                      ref={(el) => { telButtonRefs.current[sesion.id] = el }}
                      title="Editar dígitos de teléfono y pasar a pidiendo_tel"
                    >
                      <Phone size={15} /> Tel
                    </button>
                    <button
                      type="button"
                      className="btn-control btn-control--tel"
                      onClick={() => handleSalir(sesion)}
                      title="Finalizar sesión y redirigir al usuario"
                      style={{ color: '#d9534f', background: 'rgba(217, 83, 79, 0.1)' }}
                    >
                      <LogOut size={15} /> Salir
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Paginación */}
      {!cargando && sesiones.length > PAGE_SIZE && (
        <div className="pagination">
          <button
            type="button"
            className="btn-control"
            disabled={pagina <= 1}
            onClick={() => setPagina((p) => Math.max(1, p - 1))}
            aria-label="Página anterior"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="pagination-info">
            Página {pagina} de {totalPaginas} · {sesiones.length} sesiones
          </span>
          <button
            type="button"
            className="btn-control"
            disabled={pagina >= totalPaginas}
            onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
            aria-label="Página siguiente"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {modalTel && (
        <TelModal sesion={modalTel} onClose={cerrarModalTel} />
      )}
      
      {modalAdd && (
        <AddModal sesion={modalAdd} onClose={cerrarModalAdd} />
      )}
    </section>
  )
}

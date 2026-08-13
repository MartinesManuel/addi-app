'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Copy, ExternalLink, LogOut, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import type { AdminProfile } from '@/lib/admin'
import type { Sesion } from '@/lib/sesiones'
import type { EspacioTrabajo } from '@/lib/espacios'
import { LoginForm } from '@/components/admin/login-form'
import { KpiCards } from '@/components/admin/kpi-cards'
import { SessionsTable } from '@/components/admin/sessions-table'

export default function AdminPage() {
  const [listo, setListo] = useState(false)
  const [perfil, setPerfil] = useState<AdminProfile | null>(null)
  const [perfilError, setPerfilError] = useState<string | null>(null)
  const [espacio, setEspacio] = useState<EspacioTrabajo | null>(null)
  const [sesiones, setSesiones] = useState<Sesion[]>([])
  const [cargando, setCargando] = useState(false)
  const [urlCopied, setUrlCopied] = useState(false)
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)

  // Carga sesiones del espacio del admin (o todas si espacio_id es null)
  const cargarSesiones = useCallback(async (espacioId: string | null) => {
    setCargando(true)
    let query = supabase.from('sesiones_demo').select('*').order('creado_en', { ascending: false })
    if (espacioId) query = query.eq('espacio_id', espacioId)
    const { data, error } = await query
    if (error) console.error('Error cargando sesiones:', error)
    else if (data) setSesiones(data as Sesion[])
    setCargando(false)
  }, [])

  const suscribirRealtime = useCallback((espacioId: string | null) => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current)
      channelRef.current = null
    }

    // Notification sound using Web Audio API (no file needed)
    const playNotificationSound = () => {
      try {
        const ctx = new AudioContext()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.type = 'sine'
        osc.frequency.setValueAtTime(830, ctx.currentTime)
        osc.frequency.setValueAtTime(990, ctx.currentTime + 0.1)
        osc.frequency.setValueAtTime(830, ctx.currentTime + 0.2)
        gain.gain.setValueAtTime(0.3, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4)
        osc.start(ctx.currentTime)
        osc.stop(ctx.currentTime + 0.4)
      } catch {
        // Audio not available — ignore silently
      }
    }

    const channel = supabase
      .channel('admin-sesiones')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sesiones_demo' }, (payload) => {
        const nueva = payload.new as Sesion
        if (!espacioId || nueva.espacio_id === espacioId) {
          setSesiones((prev) => [nueva, ...prev])
          playNotificationSound()
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'sesiones_demo' }, (payload) => {
        const actualizada = payload.new as Sesion
        setSesiones((prev) =>
          prev.map((s) => (s.id === actualizada.id ? actualizada : s))
        )
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'sesiones_demo' }, (payload) => {
        const borrada = payload.old as Sesion
        setSesiones((prev) => prev.filter((s) => s.id !== borrada.id))
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setCargando(false)
      })

    channelRef.current = channel
  }, [])

  const limpiarSesion = useCallback(() => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current)
      channelRef.current = null
    }
    setPerfil(null)
    setPerfilError(null)
    setEspacio(null)
    setSesiones([])
  }, [])

  // Escuchar cambios de sesión Auth
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!session?.user) {
        limpiarSesion()
        setListo(true)
        return
      }

      // Consultar perfil admin
      const { data: profileData, error: profileError } = await supabase
        .from('admin_profiles')
        .select('*')
        .eq('id', session.user.id)
        .single()

      if (profileError || !profileData) {
        setPerfilError('Tu cuenta no tiene perfil de administrador. Contacta al responsable del sistema.')
        setListo(true)
        return
      }

      const adminPerfil = profileData as AdminProfile

      if (!adminPerfil.activo) {
        setPerfilError('Tu cuenta está desactivada. Contacta al responsable del sistema.')
        setListo(true)
        return
      }

      if (adminPerfil.espacio_id) {
        const { data: espacioData, error: espacioError } = await supabase
          .from('espacios_trabajo')
          .select('*')
          .eq('id', adminPerfil.espacio_id)
          .single()
        
        if (espacioError || !espacioData) {
          setPerfilError('Tu espacio asignado no fue encontrado.')
          setListo(true)
          return
        }
        setEspacio(espacioData as EspacioTrabajo)
      } else {
        setPerfilError('No tienes un espacio asignado. Contacta al responsable del sistema.')
        setListo(true)
        return
      }

      setPerfil(adminPerfil)
      setPerfilError(null)
      setListo(true)
      cargarSesiones(adminPerfil.espacio_id)
      suscribirRealtime(adminPerfil.espacio_id)
    })

    return () => {
      subscription.unsubscribe()
      limpiarSesion()
    }
  }, [cargarSesiones, suscribirRealtime, limpiarSesion])

  const handleLoginSuccess = useCallback(() => {
    // onAuthStateChange reacciona automáticamente al signInWithPassword
  }, [])

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut()
    // onAuthStateChange limpia el estado
  }, [])

  const copyUrl = async () => {
    if (!espacio) return
    const url = `${window.location.origin}/perfil/${espacio.slug}`
    try {
      await navigator.clipboard.writeText(url)
      setUrlCopied(true)
      setTimeout(() => setUrlCopied(false), 2000)
    } catch (error) {
      console.error('Error copiando URL:', error)
    }
  }

  if (!listo) return null

  if (perfilError) {
    return (
      <main className="demo-shell">
        <section className="auth-card" aria-label="Error de acceso">
          <div className="auth-content">
            <p className="login-error" role="alert" style={{ textAlign: 'center' }}>{perfilError}</p>
            <button type="button" onClick={handleLogout} style={{ marginTop: '1rem' }}>
              <LogOut size={17} /> Cerrar sesión
            </button>
          </div>
        </section>
      </main>
    )
  }

  if (!perfil) {
    return <LoginForm onSuccess={handleLoginSuccess} />
  }

  const espacioUrl = espacio ? `${window.location.origin}/perfil/${espacio.slug}` : ''

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <div>
          <p className="brand-name">Addi</p>
          <p className="admin-header-subtitle">
            {perfil.nombre}
            {espacio && <span className="admin-espacio"> · {espacio.nombre} ({espacio.slug})</span>}
          </p>
        </div>
        <div className="admin-header-actions">
          <button type="button" className="admin-logout" onClick={handleLogout}>
            <LogOut size={17} /> Cerrar sesión
          </button>
          <Link href="/admin/clave" className="admin-change-pass btn-primary ml-2">
            Cambiar contraseña
          </Link>
        </div>
      </header>

      <div className="admin-body">
        {espacio && (
          <section className="admin-url-section" style={{ marginBottom: '2rem', padding: '1rem', background: 'var(--color-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Enlace de acceso del espacio</h3>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <code style={{ padding: '0.5rem', background: 'var(--color-muted)', borderRadius: 'var(--radius-md)', flex: 1, fontSize: '0.875rem' }}>
                {espacioUrl}
              </code>
              <button onClick={copyUrl} className="btn-control" title="Copiar enlace">
                <Copy size={16} /> {urlCopied ? 'Copiado' : 'Copiar'}
              </button>
              <a href={espacioUrl} target="_blank" rel="noopener noreferrer" className="btn-control btn-control--primary" title="Abrir en otra pestaña">
                <ExternalLink size={16} /> Abrir
              </a>
            </div>
          </section>
        )}

        <KpiCards sesiones={sesiones} />

        <div className="admin-table-section">
          <div className="admin-section-title">
            <h2>Sesiones</h2>
            <span className="admin-section-hint">Actualización en tiempo real</span>
          </div>
          <SessionsTable sesiones={sesiones} cargando={cargando} />
        </div>
      </div>

      <footer className="security-footer admin-footer">
        <ShieldCheck size={16} /> Panel de demostración
      </footer>
    </main>
  )
}

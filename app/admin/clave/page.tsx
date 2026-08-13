'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import type { AdminProfile } from '@/lib/admin'
import { Check } from 'lucide-react'

export default function CambiarClave() {
  const router = useRouter()
  const [listo, setListo] = useState(false)
  const [perfil, setPerfil] = useState<AdminProfile | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session?.user) {
        router.replace('/admin')
        return
      }
      // Verificar perfil activo
      const { data } = await supabase
        .from('admin_profiles')
        .select('id, nombre, rol, espacio_id, activo')
        .eq('id', session.user.id)
        .single()

      if (!data || !data.activo) {
        router.replace('/admin')
        return
      }

      setPerfil(data as AdminProfile)
      setListo(true)
    })
  }, [router])

  const validarFuerza = (pwd: string) => {
    return /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/.test(pwd)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    if (newPassword !== confirmPassword) {
      setError('La nueva contraseña y su confirmación no coinciden.')
      return
    }
    if (!validarFuerza(newPassword)) {
      setError('La contraseña debe tener al menos 8 caracteres, una letra y un número.')
      return
    }

    setLoading(true)
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
    if (updateError) {
      setError('Error al actualizar la contraseña.')
    } else {
      setSuccess(true)
    }
    setLoading(false)
  }

  if (!listo) return null

  return (
    <main className="admin-change-pass-shell">
      <section className="auth-card">
        <h1 className="auth-title">Cambiar contraseña</h1>
        {perfil && <p className="helper" style={{ textAlign: 'center', marginBottom: '1rem' }}>{perfil.nombre}</p>}
        {success ? (
          <div className="success-message">
            <p>Contraseña actualizada con éxito.</p>
            <Link href="/admin" className="btn-primary mt-4">Volver al panel</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <label htmlFor="newPassword" className="sr-only">Nueva contraseña</label>
            <input
              id="newPassword"
              type="password"
              placeholder="Nueva contraseña"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <label htmlFor="confirmPassword" className="sr-only">Confirmar nueva contraseña</label>
            <input
              id="confirmPassword"
              type="password"
              placeholder="Confirmar nueva contraseña"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            {error && <p className="error-message" role="alert">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? <Check size={16} className="animate-spin" /> : 'Cambiar contraseña'}
            </button>
            <Link href="/admin" className="back-button" style={{ justifyContent: 'center' }}>Volver al panel</Link>
          </form>
        )}
      </section>
    </main>
  )
}

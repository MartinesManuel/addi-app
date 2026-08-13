'use client'

import { useState } from 'react'
import { Lock, LogIn } from 'lucide-react'
import { supabase } from '@/lib/supabase'

interface LoginFormProps {
  onSuccess: () => void
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setCargando(true)

    const { error: authError } = await supabase.auth.signInWithPassword({ email, password: contrasena })

    if (authError) {
      setError('Credenciales incorrectas. Verifica e intenta de nuevo.')
      setCargando(false)
      return
    }

    onSuccess()
  }

  return (
    <main className="demo-shell">
      <section className="auth-card" aria-label="Panel de administración">
        <header className="brand-header">
          <div>
            <p className="brand-name">Addi</p>
            <p className="brand-tagline">Panel de administración</p>
          </div>
        </header>

        <div className="auth-content">
          <div className="icon-orb" aria-hidden="true"><Lock size={42} strokeWidth={2.4} /></div>
          <h1>Inicia sesión</h1>
          <p className="helper">Acceso restringido para operadores del evento.</p>

          <form onSubmit={handleSubmit} className="auth-form auth-form--compact">
            <div>
              <label htmlFor="admin-email" className="field-label">Correo electrónico</label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="correo@ejemplo.com"
                autoComplete="email"
                required
              />
            </div>
            <div>
              <label htmlFor="admin-contrasena" className="field-label">Contraseña</label>
              <input
                id="admin-contrasena"
                type="password"
                value={contrasena}
                onChange={(event) => setContrasena(event.target.value)}
                placeholder="Contraseña"
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <p className="login-error" role="alert">{error}</p>
            )}

            <button type="submit" disabled={cargando || !email || !contrasena}>
              <LogIn size={20} /> {cargando ? 'Verificando...' : 'Entrar'}
            </button>
          </form>
        </div>
      </section>
    </main>
  )
}

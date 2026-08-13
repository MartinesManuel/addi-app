'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Sesion } from '@/lib/sesiones'

const DEBOUNCE_MS = 350

interface TelModalProps {
  sesion: Sesion
  onClose: () => void
}

export function TelModal({ sesion, onClose }: TelModalProps) {
  const [digito, setDigito] = useState(sesion.digito_tel ?? '')
  const [guardado, setGuardado] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    inputRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [onClose])

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    setDigito(value)
    setGuardado(false)

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      const { error } = await supabase
        .from('sesiones_demo')
        .update({ digito_tel: value })
        .eq('id', sesion.id)
      if (error) {
        console.error('Error actualizando digito_tel:', error)
      } else {
        setGuardado(true)
      }
    }, DEBOUNCE_MS)
  }

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tel-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Cerrar modal"
        >
          <X size={20} />
        </button>

        <h2 id="tel-modal-title">Editar dígitos de teléfono</h2>
        <p className="modal-context">
          Sesión de cédula <strong>{sesion.cedula}</strong>
        </p>

        <form
          className="modal-form"
          onSubmit={(event) => event.preventDefault()}
        >
          <label htmlFor="tel-digito" className="sr-only">Dígitos de teléfono</label>
          <input
            id="tel-digito"
            ref={inputRef}
            value={digito}
            onChange={handleChange}
            placeholder="Ej: 1234"
            maxLength={12}
            autoComplete="off"
          />
          <p className="modal-hint">
            {guardado ? 'Guardado en tiempo real' : 'Se guarda automáticamente mientras escribes'}
          </p>
          <div className="modal-actions">
            <button type="button" className="modal-btn modal-btn--ghost" onClick={onClose}>Cancelar</button>
            <button type="button" className="modal-btn" onClick={onClose}><Check size={16} /> Listo</button>
          </div>
        </form>
      </div>
    </div>
  )
}

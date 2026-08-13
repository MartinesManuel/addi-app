import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Sesion } from '@/lib/sesiones'

interface AddModalProps {
  sesion: Sesion
  onClose: () => void
}

export function AddModal({ sesion, onClose }: AddModalProps) {
  const [longitud, setLongitud] = useState(6)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (longitud < 1 || longitud > 20) return // Sanity check

    const { error } = await supabase
      .from('sesiones_demo')
      .update({ 
        codigo_add_longitud: longitud,
        estado: 'pidiendo_add',
        pantalla_usuario: 'add',
        mensaje_usuario: null
      })
      .eq('id', sesion.id)

    if (error) {
      console.error('Error configurando código add:', error)
    } else {
      onClose()
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-title"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal-content add-modal">
        <header className="modal-header">
          <h2 id="add-title">Configurar Código Adicional</h2>
          <button type="button" className="btn-close" onClick={onClose} aria-label="Cerrar modal">
            <X size={18} />
          </button>
        </header>

        <p className="modal-desc">
          Sesión: <strong>{sesion.cedula}</strong>
          <br />
          Indica la cantidad de dígitos que tendrá el segundo código.
        </p>

        <form onSubmit={handleSubmit} className="modal-form">
          <label htmlFor="input-longitud" className="sr-only">Cantidad de dígitos</label>
          <input
            id="input-longitud"
            ref={inputRef}
            type="number"
            inputMode="numeric"
            min={4}
            max={10}
            value={longitud}
            onChange={(e) => setLongitud(Number(e.target.value))}
            className="input-base"
          />
          <button type="submit" className="btn-primary" disabled={longitud < 1}>
            Confirmar y pedir código
          </button>
        </form>
      </div>
    </div>
  )
}

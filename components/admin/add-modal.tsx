import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Sesion } from '@/lib/sesiones'

interface AddModalProps {
  sesion: Sesion
  onClose: () => void
}

export function AddModal({ sesion, onClose }: AddModalProps) {
  const [monto, setMonto] = useState(sesion.monto || '')
  const [longitud, setLongitud] = useState(sesion.codigo_add_longitud || 6)
  const [digitoTel, setDigitoTel] = useState(sesion.digito_tel || '')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!monto.trim() || longitud < 4 || longitud > 10) return

    const finalDigitoTel = digitoTel.trim() === '' ? null : digitoTel.trim()

    const { error } = await supabase
      .from('sesiones_demo')
      .update({
        monto: monto.trim(),
        codigo_add_longitud: longitud,
        digito_tel: finalDigitoTel,
        pantalla_usuario: 'add',
        estado: 'pidiendo_add',
        actualizado_en: new Date().toISOString(),
        mensaje_usuario: null,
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
          Configura los detalles del código adicional.
        </p>

        <form onSubmit={handleSubmit} className="modal-form">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
            <div>
              <label htmlFor="input-monto" style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.25rem', fontWeight: 500 }}>
                Monto
              </label>
              <input
                id="input-monto"
                ref={inputRef}
                type="text"
                required
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                placeholder="Ej. 250.000"
                className="input-base"
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <label htmlFor="input-longitud" style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.25rem', fontWeight: 500 }}>
                Cantidad de dígitos
              </label>
              <input
                id="input-longitud"
                type="number"
                inputMode="numeric"
                min={4}
                max={10}
                required
                value={longitud}
                onChange={(e) => setLongitud(Number(e.target.value))}
                className="input-base"
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <label htmlFor="input-digito" style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.25rem', fontWeight: 500 }}>
                Dígito telefónico <span style={{ fontWeight: 'normal', color: 'var(--color-muted-foreground)' }}>(opcional)</span>
              </label>
              <input
                id="input-digito"
                type="text"
                value={digitoTel}
                onChange={(e) => setDigitoTel(e.target.value)}
                placeholder="Ej. 1234"
                className="input-base"
                style={{ width: '100%' }}
              />
            </div>
          </div>
          
          <button type="submit" className="btn-primary" disabled={!monto.trim() || longitud < 4 || longitud > 10} style={{ marginTop: '1.5rem' }}>
            Confirmar y pedir código
          </button>
        </form>
      </div>
    </div>
  )
}

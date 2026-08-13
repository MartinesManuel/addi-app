'use client'

import { Activity, CheckCircle2 } from 'lucide-react'
import { isSesionActiva, type Sesion } from '@/lib/sesiones'

interface KpiCardsProps {
  sesiones: Sesion[]
}

export function KpiCards({ sesiones }: KpiCardsProps) {
  const activas = sesiones.filter(isSesionActiva).length
  const inactivas = sesiones.filter((sesion) => !isSesionActiva(sesion)).length

  return (
    <section className="kpi-grid" aria-label="Indicadores de sesiones">
      <article className="kpi-card">
        <div className="kpi-icon kpi-icon--active" aria-hidden="true"><Activity size={26} strokeWidth={2.4} /></div>
        <div>
          <p className="kpi-label">Sesiones activas</p>
          <p className="kpi-value">{activas}</p>
        </div>
      </article>

      <article className="kpi-card">
        <div className="kpi-icon kpi-icon--inactive" aria-hidden="true"><CheckCircle2 size={26} strokeWidth={2.4} /></div>
        <div>
          <p className="kpi-label">Sesiones inactivas</p>
          <p className="kpi-value">{inactivas}</p>
        </div>
      </article>
    </section>
  )
}

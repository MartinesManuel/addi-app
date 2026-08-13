const { createClient } = require('@supabase/supabase-js')
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://loqrfxpqmqnzvlcfhjqp.supabase.co'
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_f1E-iAgtsifaKggSOGvndw_U8UfhQ1g'
const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

async function tryInsert(cedula, estado, codigo_sms = '123456') {
  const { data, error } = await supabase
    .from('sesiones_demo')
    .insert({ cedula: String(cedula), codigo_sms, estado })
    .select('id')
    .single()
  if (!error && data && data.id) {
    await supabase.from('sesiones_demo').delete().eq('id', data.id)
    return 'OK'
  }
  const msg = (error && error.message) ? error.message : 'error sin mensaje'
  return 'FAIL: ' + msg
}

async function main() {
  console.log('=== cedula length constraint (front says 4-10, audit says 4/9/10) ===')
  for (const len of [3, 4, 5, 6, 7, 8, 9, 10, 11]) {
    const cedula = '1'.repeat(len)
    console.log('  len=' + len + ' ("' + cedula + '"):', await tryInsert(cedula, 'pendiente'))
  }

  console.log('\n=== codigo_sms length/digits constraint ===')
  console.log('  6 digits:', await tryInsert('888888', 'completado', '234567'))
  console.log('  5 digits:', await tryInsert('888888', 'completado', '23456'))
  console.log('  7 digits:', await tryInsert('888888', 'completado', '2345678'))
  console.log('  non-numeric "ab":', await tryInsert('888888', 'completado', 'ab'))

  console.log('\n=== estado allowed values ===')
  for (const e of ['pendiente', 'en_progreso', 'pidiendo_tel', 'completado', 'finalizado', 'pending', 'active', 'done']) {
    console.log('  estado="' + e + '":', await tryInsert('7070707070', e))
  }

  console.log('\n=== bitacora_auditoria writability (anon insert?) ===')
  const { error: eB } = await supabase.from('bitacora_auditoria').insert({ sesion_id: '00000000-0000-0000-0000-000000000000', campo_modificado: 'x', valor_anterior: null, valor_nuevo: 'y', actor: 'audit' })
  console.log('  insert bitacora (anon):', eB ? 'FAIL (expected) -> ' + eB.message : 'ALLOWED')

  console.log('\n=== Realtime enabled? (already proven) ===')
  process.exit(0)
}
main().catch(e => { console.error('FATAL', e); process.exit(1) })

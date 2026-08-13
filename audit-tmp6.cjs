const { createClient } = require('@supabase/supabase-js')
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://loqrfxpqmqnzvlcfhjqp.supabase.co'
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_f1E-iAgtsifaKggSOGvndw_U8UfhQ1g'
const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

async function insertRow(cedula, overrides = {}) {
  const payload = { cedula: String(cedula), codigo_sms: '123456', estado: 'pendiente', ...overrides }
  const { data, error } = await supabase.from('sesiones_demo').insert(payload).select('*').single()
  return { data, error }
}

function errMsg(e) { return e ? 'FAIL: ' + e.message : 'OK' }

async function main() {
  const C = '8888888888' // valid 10-digit

  console.log('=== codigo_sms constraint (valid cedula 8888888888) ===')
  const cases = [
    ['6 digits 234567', '234567'],
    ['5 digits 23456', '23456'],
    ['7 digits 2345678', '2345678'],
    ['non-numeric "ab"', 'ab'],
    ['empty ""', ''],
    ['null-ish "12345a"', '12345a'],
  ]
  for (const [label, val] of cases) {
    const { error, data } = await insertRow(C, { codigo_sms: val })
    console.log('  ' + label.padEnd(24), errMsg(error))
    if (data && data.id) await supabase.from('sesiones_demo').delete().eq('id', data.id)
  }

  console.log('\n=== token_sesion auto-generation on insert ===')
  const { data: t, error: et } = await insertRow('7777777777')
  if (et) { console.log('  insert error:', et.message) }
  else {
    console.log('  token_sesion:', t.token_sesion ? ('present (len=' + t.token_sesion.length + ')') : 'NULL')
    console.log('  id generated:', t.id, 'type:', t.id ? typeof t.id : 'n/a')
    console.log('  creado_en:', t.creado_en)
    console.log('  actualizado_en:', t.actualizado_en)
    console.log('  creado==actualizado?', t.creado_en === t.actualizado_en)

    // now update codigo_add (only updatable column) and check actualizado_en changes
    await new Promise(r => setTimeout(r, 1100))
    const { data: after, error: ea } = await supabase.from('sesiones_demo').update({ codigo_add: 'TRIGGER' }).eq('id', t.id).select('actualizado_en,creado_en,codigo_add').single()
    if (ea) console.log('  update error:', ea.message)
    else {
      console.log('  after update actualizado_en:', after.actualizado_en)
      console.log('  actualizado_en changed?', after.actualizado_en !== t.actualizado_en)
      console.log('  codigo_add:', after.codigo_add)
    }
    await supabase.from('sesiones_demo').delete().eq('id', t.id)
    console.log('  cleaned up test row')
  }

  console.log('\n=== Verify UNIQUE not required on cedula (duplicate insert allowed) ===')
  const r1 = await insertRow('6060606060')
  const r2 = await insertRow('6060606060')
  console.log('  first insert:', errMsg(r1.error))
  console.log('  duplicate insert:', errMsg(r2.error))
  if (r1.data) await supabase.from('sesiones_demo').delete().eq('id', r1.data.id)
  if (r2.data) await supabase.from('sesiones_demo').delete().eq('id', r2.data.id)

  process.exit(0)
}
main().catch(e => { console.error('FATAL', e); process.exit(1) })

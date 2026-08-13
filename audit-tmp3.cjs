const { createClient } = require('@supabase/supabase-js')
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://loqrfxpqmqnzvlcfhjqp.supabase.co'
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_f1E-iAgtsifaKggSOGvndw_U8UfhQ1g'
const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

function row(label, res) {
  const d = res.data, e = res.error
  const len = Array.isArray(d) ? d.length : 'n/a'
  const body = e ? `ERR: ${e.message} (code=${e.code})` : `OK data_len=${len} data=${JSON.stringify(d)}`
  console.log(label.padEnd(46), body)
}

async function freshRow() {
  const { data, error } = await supabase.from('sesiones_demo').insert({ cedula: '3333333333', codigo_sms: '000000', estado: 'pendiente' }).select('id').single()
  if (error || !data) throw new Error('insert failed: ' + (error && error.message))
  return data.id
}

async function main() {
  console.log('=== UPDATE: per-column, fresh row each ===')

  // codigo_add
  let id = await freshRow()
  row('UPDATE own codigo_add', await supabase.from('sesiones_demo').update({ codigo_add: 'ZZZ' }).eq('id', id).select())
  // verify it landed
  row('  -> verify codigo_add', await supabase.from('sesiones_demo').select('codigo_add').eq('id', id).single())

  id = await freshRow()
  row('UPDATE own digito_tel', await supabase.from('sesiones_demo').update({ digito_tel: '5555' }).eq('id', id).select())

  id = await freshRow()
  row('UPDATE own codigo_sms', await supabase.from('sesiones_demo').update({ codigo_sms: '998877' }).eq('id', id).select())

  id = await freshRow()
  row('UPDATE own estado->en_progreso', await supabase.from('sesiones_demo').update({ estado: 'en_progreso' }).eq('id', id).select())

  // Workflow: estado transitions on a single row
  id = await freshRow()
  console.log('\n=== Estado workflow (same row) ===')
  row('START (select)', await supabase.from('sesiones_demo').select('estado,codigo_sms,codigo_add,digito_tel').eq('id', id).single())
  row('pendiente -> en_progreso', await supabase.from('sesiones_demo').update({ estado: 'en_progreso', codigo_sms: '123456' }).eq('id', id).select())
  row('  verify after', await supabase.from('sesiones_demo').select('estado,codigo_sms,codigo_add,digito_tel').eq('id', id).single())

  // Try the no- eq filter (update all) just to see privilege
  // cleanup
  await supabase.rpc? null : null
  process.exit(0)
}
main().catch(e => { console.error('FATAL', e); process.exit(1) })

const { createClient } = require('@supabase/supabase-js')
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://loqrfxpqmqnzvlcfhjqp.supabase.co'
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_f1E-iAgtsifaKggSOGvndw_U8UfhQ1g'
const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

async function insertRow(cedula) {
  const { data, error } = await supabase.from('sesiones_demo').insert({ cedula, codigo_sms: '000000', estado: 'pendiente' }).select('id').single()
  if (error) throw new Error('insert: ' + error.message)
  return data.id
}

async function main() {
  // Row-scoping test for codigo_add: insert TWO rows, update codigo_add on row2 (not created by the "session").
  const id1 = await insertRow('4444444444')
  const id2 = await insertRow('5555555555')

  console.log('=== Row-scoping: can anon update codigo_add on a row it did NOT just insert? ===')
  const r = await supabase.from('sesiones_demo').update({ codigo_add: 'OTHER-ROW' }).eq('id', id2).select()
  console.log('UPDATE codigo_add on row2:', r.error ? 'BLOCKED -> ' + r.error.message : 'ALLOWED (no row-scoping on codigo_add)')
  // verify
  const v = await supabase.from('sesiones_demo').select('codigo_add').eq('id', id2).single()
  console.log('  verify row2.codigo_add:', v.data && v.data.codigo_add)

  // Realtime test: subscribe to UPDATE on row1, then update codigo_add on row1 (the only updatable column)
  console.log('\n=== Realtime: subscribe UPDATES on row1, then update codigo_add ===')
  const channel = supabase
    .channel('audit-rt2')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'sesiones_demo', filter: 'id=eq.' + id1 }, (payload) => {
      console.log('   RT payload.new:', JSON.stringify(payload.new).slice(0, 200))
    })
    .subscribe((status) => console.log('   channel status:', status))

  setTimeout(async () => {
    const { error } = await supabase.from('sesiones_demo').update({ codigo_add: 'RTCODE' }).eq('id', id1).select()
    console.log('   -> UPDATE source:', error ? 'ERR ' + error.message : 'OK')
    setTimeout(async () => {
      await supabase.removeChannel(channel)
      await supabase.from('sesiones_demo').delete().eq('id', id1)
      await supabase.from('sesiones_demo').delete().eq('id', id2)
      console.log('\n=== Realtime: INSERT event test ===')
      const ch2 = supabase.channel('audit-rt3').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sesiones_demo' }, (p) => console.log('   RT INSERT:', JSON.stringify(p.new).slice(0, 120))).subscribe()
      const id3 = await insertRow('6666666666')
      setTimeout(async () => {
        await supabase.removeChannel(ch2)
        await supabase.from('sesiones_demo').delete().eq('id', id3)
        console.log('\nAll cleanup done. Exiting.')
        process.exit(0)
      }, 3000)
    }, 3500)
  }, 2500)
}
main().catch(e => { console.error('FATAL', e); process.exit(1) })

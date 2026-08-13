const { createClient } = require('@supabase/supabase-js')

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://loqrfxpqmqnzvlcfhjqp.supabase.co'
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_f1E-iAgtsifaKggSOGvndw_U8UfhQ1g'

console.log('=== AUDIT CONNECTIVITY ===')
console.log('URL:', url)
console.log('KEY is publishable:', key.startsWith('sb_publishable_'))
console.log('KEY prefix:', key.slice(0, 16) + '...')

const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

async function main() {
  const { data: ses, error: e1 } = await supabase.from('sesiones_demo').select('id, cedula, estado')
  console.log('\n1. SELECT sesiones_demo (anon):', e1 ? 'ERROR -> ' + e1.message : 'OK, rows=' + (ses?.length || 0))
  if (ses && ses.length > 0) console.log('   sample:', JSON.stringify(ses[0]))

  const { data: bita, error: e2 } = await supabase.from('bitacora_auditoria').select('id, sesion_id, campo_modificado, valor_nuevo').limit(5)
  console.log('\n2. SELECT bitacora_auditoria (anon):', e2 ? 'ERROR -> ' + e2.message : 'OK, rows=' + (bita?.length || 0))
  if (bita && bita.length > 0) console.log('   sample:', JSON.stringify(bita[0]))

  const cedula = '1111111111'
  const { data: inserted, error: e3 } = await supabase
    .from('sesiones_demo')
    .insert({ cedula, codigo_sms: '000000', estado: 'pendiente' })
    .select('id')
    .single()
  console.log('\n3. INSERT own test row (cedula=' + cedula + '):', e3 ? 'ERROR -> ' + e3.message : 'OK, id=' + (inserted && inserted.id))

  if (inserted && inserted.id) {
    const { data: upd, error: e4 } = await supabase
      .from('sesiones_demo')
      .update({ estado: 'en_progreso', codigo_add: 'abc' })
      .eq('id', inserted.id)
      .select()
    console.log('\n4. UPDATE own row:', e4 ? 'ERROR -> ' + e4.message : 'OK, rows=' + (upd?.length || 0))

    const { data: others } = await supabase.from('sesiones_demo').select('id').neq('id', inserted.id).limit(1)
    if (others && others.length > 0) {
      const otherId = others[0].id
      const { data: updOther, error: e5 } = await supabase.from('sesiones_demo').update({ estado: 'finalizado' }).eq('id', otherId).select()
      console.log('\n5. UPDATE OTHER row (id=' + otherId + '):', e5 ? 'BLOCKED -> ' + e5.message : 'ALLOWED! rows=' + (updOther && updOther.length))
    } else {
      console.log('\n5. UPDATE OTHER row: SKIPPED (no other rows)')
    }

    console.log('\n6. Realtime test (subscribing)...')
    const channel = supabase
      .channel('audit-rt')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'sesiones_demo', filter: 'id=eq.' + inserted.id }, (payload) => {
        console.log('   RT received UPDATE on own row:', JSON.stringify(payload.new).slice(0, 160))
      })
      .subscribe((status) => console.log('   channel status:', status))

    setTimeout(async () => {
      const { error: e6 } = await supabase.from('sesiones_demo').update({ digito_tel: '5555' }).eq('id', inserted.id)
      console.log('   -> triggered UPDATE for digito_tel:', e6 ? 'ERROR -> ' + e6.message : 'OK (check RT event above)')
      setTimeout(async () => {
        await supabase.removeChannel(channel)
        const { error: delErr } = await supabase.from('sesiones_demo').delete().eq('id', inserted.id)
        console.log('\n7. DELETE own test row:', delErr ? 'ERROR -> ' + delErr.message : 'OK (cleaned up)')
        process.exit(0)
      }, 3000)
    }, 3500)
  } else {
    process.exit(0)
  }
}

main().catch((err) => { console.error('FATAL', err); process.exit(1) })

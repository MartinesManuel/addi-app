const { createClient } = require('@supabase/supabase-js')

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://loqrfxpqmqnzvlcfhjqp.supabase.co'
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_f1E-iAgtsifaKggSOGvndw_U8UfhQ1g'
const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

async function main() {
  // A. Confirm UPDATE (single column) on OWN row - mimicking user codigo_add
  const cedula = '2222222222'
  const { data: ins, error: eIns } = await supabase.from('sesiones_demo').insert({ cedula, codigo_sms: '000000', estado: 'pendiente' }).select('id').single()
  console.log('A. INSERT:', eIns ? 'ERR ' + eIns.message : 'OK id=' + (ins && ins.id))
  const id = ins && ins.id

  if (id) {
    console.log('\n--- UPDATE tests on OWN row (id=' + id + ') ---')
    const { error: eCadd } = await supabase.from('sesiones_demo').update({ codigo_add: 'XYZ' }).eq('id', id)
    console.log('B. UPDATE codigo_add          :', eCadd ? 'BLOCKED -> ' + eCadd.message : 'OK')

    const { error: eTel } = await supabase.from('sesiones_demo').update({ digito_tel: '5555' }).eq('id', id)
    console.log('C. UPDATE digito_tel         :', eTel ? 'BLOCKED -> ' + eTel.message : 'OK')

    const { error: eSms } = await supabase.from('sesiones_demo').update({ codigo_sms: '998877' }).eq('id', id)
    console.log('D. UPDATE codigo_sms         :', eSms ? 'BLOCKED -> ' + eSms.message : 'OK')

    const { error: eEst } = await supabase.from('sesiones_demo').update({ estado: 'en_progreso' }).eq('id', id)
    console.log('E. UPDATE estado             :', eEst ? 'BLOCKED -> ' + eEst.message : 'OK')

    // combined update
    const { error: eCombo } = await supabase.from('sesiones_demo').update({ codigo_sms: '998877', estado: 'en_progreso' }).eq('id', id)
    console.log('F. UPDATE combo sms+estado    :', eCombo ? 'BLOCKED -> ' + eCombo.message : 'OK')

    // cleanup
    await supabase.from('sesiones_demo').delete().eq('id', id)
    console.log('\nG. DELETE own row            : cleaned up')
  }

  // Inspect policies via rpc / pg_catalog
  console.log('\n--- Policy / role inspection ---')
  try {
    const { data: policies, error: ep } = await supabase.rpc('exec', {
      sql: "SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, withcheck FROM pg_policies WHERE tablename='sesiones_demo'"
    })
    console.log('pg_policies via rpc:', ep ? 'ERR -> ' + ep.message : (policies ? JSON.stringify(policies,null,2) : 'null'))
  } catch (e) {
    console.log('rpc exec no disponible:', e.message)
  }

  try {
    const { data: p2, error: ep2 } = await supabase.from('pg_policies').select('policyname, cmd, qual, withcheck')
    console.log('pg_policies select:', ep2 ? 'ERR -> ' + ep2.message : (p2 ? JSON.stringify(p2) : 'null'))
  } catch (e) {
    console.log('pg_policies select no disponible:', e.message)
  }

  process.exit(0)
}
main().catch((e) => { console.error('FATAL', e); process.exit(1) })

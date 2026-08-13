import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://loqrfxpqmqnzvlcfhjqp.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_f1E-iAgtsifaKggSOGvndw_U8UfhQ1g';

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testSupabaseInsertAndUpdate() {
  console.log("=== Testing Anon Insert/Update ===");

  // 1. Insert a new session
  const { data: insertData, error: insertError } = await supabase
    .from('sesiones_demo')
    .insert({ cedula: '99999999', estado: 'pendiente', codigo_sms: '000000' })
    .select('id')
    .single();

  if (insertError) {
    console.error("Insert failed:", insertError.message);
    return;
  }
  
  const newId = insertData.id;
  console.log("Inserted new session with ID:", newId);

  // 2. Fetch all sessions
  const { data: allSessions, error: allErr } = await supabase
    .from('sesiones_demo')
    .select('id');
  
  console.log(`Total sessions now: ${allSessions?.length}`);

  // 3. Try to update a session that is NOT ours (if we can find one)
  const otherSession = allSessions?.find(s => s.id !== newId);
  if (otherSession) {
    console.log(`Attempting to update another session (ID: ${otherSession.id})`);
    const { data: updateData, error: updateError } = await supabase
      .from('sesiones_demo')
      .update({ estado: 'finalizado' })
      .eq('id', otherSession.id)
      .select();

    if (updateError) {
      console.error("Update failed (which is good if RLS works):", updateError.message);
    } else {
      console.log("Update succeeded! Returned rows:", updateData?.length);
      if (updateData && updateData.length > 0) {
         console.warn("WARNING: Anon was able to update another session!");
      } else {
         console.log("Update returned 0 rows (RLS prevented it implicitly).");
      }
    }
  }
}

testSupabaseInsertAndUpdate();

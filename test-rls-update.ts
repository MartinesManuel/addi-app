import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://loqrfxpqmqnzvlcfhjqp.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_f1E-iAgtsifaKggSOGvndw_U8UfhQ1g';

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testSupabaseUpdate() {
  console.log("=== Testing Anon Update on existing sessions ===");

  const { data: allSessions, error: allErr } = await supabase
    .from('sesiones_demo')
    .select('id, cedula, estado');
  
  console.log(`Total sessions now: ${allSessions?.length}`);

  if (allSessions && allSessions.length > 0) {
    const otherSession = allSessions[0];
    console.log(`Attempting to update another session (ID: ${otherSession.id}) as anon`);
    const { data: updateData, error: updateError } = await supabase
      .from('sesiones_demo')
      .update({ estado: 'pidiendo_tel' }) // updating something innocuous
      .eq('id', otherSession.id)
      .select();

    if (updateError) {
      console.error("Update failed (which is good if RLS works):", updateError.message);
    } else {
      console.log("Update succeeded! Returned rows:", updateData?.length);
      if (updateData && updateData.length > 0) {
         console.warn("WARNING: Anon was able to update a session!");
      } else {
         console.log("Update returned 0 rows (RLS prevented it implicitly).");
      }
    }
  }
}

testSupabaseUpdate();

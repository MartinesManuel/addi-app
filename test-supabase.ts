import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://loqrfxpqmqnzvlcfhjqp.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_f1E-iAgtsifaKggSOGvndw_U8UfhQ1g';

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testSupabase() {
  console.log("=== Testing Anon Access ===");

  // 1. Test RLS on sesiones_demo
  console.log("\n1. Fetching sesiones_demo as anon...");
  const { data: sesiones, error: errSesiones } = await supabase
    .from('sesiones_demo')
    .select('*');
  
  if (errSesiones) {
    console.error("Error fetching sesiones_demo:", errSesiones.message);
  } else {
    console.log(`Fetched ${sesiones?.length} rows from sesiones_demo`);
  }

  // 2. Test RLS on bitacora_auditoria
  console.log("\n2. Fetching bitacora_auditoria as anon...");
  const { data: bitacora, error: errBitacora } = await supabase
    .from('bitacora_auditoria')
    .select('*');
  
  if (errBitacora) {
    console.error("Error fetching bitacora_auditoria:", errBitacora.message);
  } else {
    console.log(`Fetched ${bitacora?.length} rows from bitacora_auditoria`);
  }
}

testSupabase();

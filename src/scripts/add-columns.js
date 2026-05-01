// Quick script to add missing columns to the businesses table
// Uses Supabase's REST API with service role key

const SUPABASE_URL = 'https://sgyidgcarvmhxzlsmyac.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNneWlkZ2NhcnZtaHh6bHNteWFjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NzMxMjA0OSwiZXhwIjoyMDkyODg4MDQ5fQ.YckaLeNtAGodvCzS0aKXuCXoGaQBrvrk-feta8-NRtM';

// Supabase exposes a postgres endpoint we can use via the SQL API
// We'll create a helper function via RPC first, then call it

async function run() {
  // Step 1: Create a temporary function to run our DDL
  const createFnSQL = `
    CREATE OR REPLACE FUNCTION public.exec_sql(sql text)
    RETURNS void
    LANGUAGE plpgsql
    SECURITY DEFINER
    AS $$
    BEGIN
      EXECUTE sql;
    END;
    $$;
  `;

  // Use the Supabase Management API pg endpoint
  // Alternative: use the direct postgres connection
  // The Supabase project's postgres connection string:
  const pgHost = 'db.sgyidgcarvmhxzlsmyac.supabase.co';
  
  console.log('Attempting to add columns via Supabase...');
  
  // Try using the PostgREST RPC approach
  // First, let's try to call the SQL directly via fetch to the pg-meta endpoint
  
  const headers = {
    'apikey': SERVICE_ROLE_KEY,
    'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=minimal'
  };

  // Try creating the function via the Supabase SQL endpoint
  const sqlEndpoint = `${SUPABASE_URL}/rest/v1/rpc/exec_sql`;
  
  // First, try to see if exec_sql already exists
  try {
    const res = await fetch(sqlEndpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ sql: "SELECT 1" })
    });
    const text = await res.text();
    console.log('exec_sql test:', res.status, text);
    
    if (res.ok) {
      // Function exists, use it to add columns
      console.log('Adding email column...');
      const r1 = await fetch(sqlEndpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sql: "ALTER TABLE businesses ADD COLUMN IF NOT EXISTS email TEXT" })
      });
      console.log('email column:', r1.status, await r1.text());

      console.log('Adding metadata column...');
      const r2 = await fetch(sqlEndpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sql: "ALTER TABLE businesses ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'" })
      });
      console.log('metadata column:', r2.status, await r2.text());
    } else {
      console.log('exec_sql function not found. You need to run this SQL in the Supabase dashboard:');
      console.log('');
      console.log('ALTER TABLE businesses ADD COLUMN IF NOT EXISTS email TEXT;');
      console.log("ALTER TABLE businesses ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';");
      console.log('');
      console.log('Go to: https://supabase.com/dashboard/project/sgyidgcarvmhxzlsmyac/sql/new');
    }
  } catch (err) {
    console.error('Error:', err.message);
  }
}

run();

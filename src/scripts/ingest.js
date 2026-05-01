import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import Papa from 'papaparse';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from the parent directory
dotenv.config({ path: path.join(__dirname, '../../.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function ingest() {
  const csvPath = path.join(__dirname, '../../../base_consolidada_2026.csv');
  console.log(`Reading CSV from ${csvPath}`);
  
  let raw;
  try {
    raw = fs.readFileSync(csvPath, 'utf-8');
  } catch (err) {
    console.error(`Failed to read CSV file: ${err.message}`);
    process.exit(1);
  }

  const parsed = Papa.parse(raw, { header: true, skipEmptyLines: true });
  const rows = parsed.data;

  const businesses = rows.map(r => ({
    business_name: r['Nombre de la empresa']?.trim() || 'Sin nombre',
    phone:         r['Teléfono']?.trim()            || null,
    category:      r['Clasificación']?.trim()       || null,
    address:       r['Dirección']?.trim()           || null,
    website:       r['Página web']?.trim()          || null,
    website_type:  r['Tipo de sitio web']?.trim()   || 'Sin web',
    rating:        parseFloat(r['Rating de estrellas']) || 0,
    reviews_count: Math.abs(parseInt(r['Número de comentarios']) || 0),
    claimed:       r['Reclamado']?.trim() === 'SI',
    comments_text: r['Comentarios']?.replace(/^"+|"+$/g, '').trim() || null,
    maps_url:      r['Google Maps link']?.trim()    || null,
    schedule:      r['Horario']?.trim()             || null,
  })).filter(b => b.business_name !== 'Sin nombre');

  // Insertar en lotes de 100
  console.log(`Found ${businesses.length} valid businesses to insert.`);
  for (let i = 0; i < businesses.length; i += 100) {
    const chunk = businesses.slice(i, i + 100);
    const { error } = await supabase.from('businesses').insert(chunk);
    if (error) {
      console.error(`Error in batch ${i}:`, error.message);
    } else {
      console.log(`✅ Insertados ${Math.min(i + 100, businesses.length)} / ${businesses.length}`);
    }
  }
  console.log('Ingesta completada');
}

ingest();

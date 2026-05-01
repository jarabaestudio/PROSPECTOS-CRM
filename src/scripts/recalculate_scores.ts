import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { calculateLeadScore, Prospect } from '../lib/scoring';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.error("Faltan variables de entorno de Supabase.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  console.log("Obteniendo prospectos...");
  const { data: businesses, error } = await supabase
    .from('businesses')
    .select('*');

  if (error) {
    console.error("Error obteniendo negocios:", error);
    return;
  }

  console.log(`Recalculando puntajes para ${businesses.length} prospectos...`);

  let count = 0;
  for (const b of businesses) {
    const prospect: Prospect = {
      id: b.id,
      name: b.business_name,
      business_name: b.business_name,
      phone: b.phone || '',
      website: b.website,
      website_type: b.website_type,
      category: b.category,
      rating: Number(b.rating),
      reviewsCount: b.reviews_count,
      claimed: b.claimed,
    };

    const scored = calculateLeadScore(prospect);

    if (scored.score !== b.score || scored.tier !== b.tier || b.eligible === false) {
      const { error: updateError } = await supabase
        .from('businesses')
        .update({
          score: scored.score,
          tier: scored.tier,
          eligible: true // Siempre true ahora
        })
        .eq('id', b.id);

      if (updateError) {
        console.error(`Error actualizando ${b.id}:`, updateError);
      } else {
        count++;
      }
    }
  }

  console.log(`¡Proceso completado! Se actualizaron los puntajes de ${count} prospectos.`);
}

run();

export interface Prospect {
  id: string;
  name?: string;
  business_name?: string;
  phone: string;
  website: string | null;
  website_type?: string;
  category?: string;
  rating: number;
  reviewsCount: number;
  claimed: boolean | string;
  maps_url: string | null;
  status?: "pending" | "contacted" | "proposed" | "closed";
}

export type Tier = "Tier A" | "Tier B" | "Tier C" | "No Elegible";

export interface Interaction {
  id: string;
  type: string;
  timestamp: number;
  notes: string;
}

export interface ScoredProspect extends Prospect {
  score: number;
  tier: Tier;
  eligible: boolean;
  interactions?: Interaction[];
  proposedPackageId?: string;
  proposalUrl?: string;
  pipeline_stage?: string;
  hasPrototype?: boolean;
}

export function calculateLeadScore(business: Prospect): ScoredProspect {
  // Validación de datos
  const reviewsCount = Math.abs(business.reviewsCount || 0);
  const rating = business.rating || 0;
  const websiteType = (business.website_type || '').toLowerCase().trim();
  const websiteUrl = (business.website || '').toLowerCase();

  const hasRealWeb =
    websiteType === 'sitio web' &&
    !websiteUrl.includes('instagram') &&
    !websiteUrl.includes('facebook') &&
    !websiteUrl.includes('wa.me') &&
    !websiteUrl.includes('sites.google') &&
    !websiteUrl.includes('blogspot') &&
    !websiteUrl.includes('beacons') &&
    !websiteUrl.includes('linktr');

  const isClaimed = business.claimed === true || business.claimed === 'SI';
  const hasPhone = business.phone && business.phone !== 'N/A' && business.phone.trim() !== '';

  let score = 0;

  // 1. Falta de Sitio Web (Prioridad Máxima)
  if (!business.website || business.website.trim() === '') {
    score += 40; // Sin web = prospecto ideal
  } else if (!hasRealWeb) {
    score += 30; // Solo RRSS = muy buen prospecto
  } else {
    // Tiene web real, le damos puntos si la web es mala (reflejado en rating/reviews bajos)
    if (rating < 3.5) score += 15;
  }

  // 2. Falta de Teléfono (Oportunidad de digitalización/contacto corporativo)
  if (!hasPhone) {
    score += 25;
  }

  // 3. Falta de Reviews o Rating Bajo (Oportunidad de reputación)
  if (reviewsCount === 0) {
    score += 20;
  } else if (reviewsCount < 10) {
    score += 10;
  }

  if (rating > 0 && rating < 4.0) {
    score += 10;
  }

  // 4. Ficha de Google No Reclamada
  if (!isClaimed) {
    score += 15;
  }

  // 5. Bonus por Categoría de Alto Valor (Médicos, Abogados, etc)
  const highValueCategories = [
    'cirujano', 'ginecologo', 'oftalmologo',
    'pediatra', 'dentista', 'clinica dental', 'medico', 'clinica',
    'abogado', 'legal', 'spa', 'estetica', 'veterinaria'
  ];
  const categoryLower = (business.category || '').toLowerCase();
  const isHighValue = highValueCategories.some(c => categoryLower.includes(c));
  
  if (isHighValue) {
    score += 10;
  }

  // ── CLASIFICACIÓN DE TIER ──
  score = Math.min(score, 100);
  let tier: Tier = "Tier C";
  
  if (score >= 60)      tier = "Tier A";
  else if (score >= 35) tier = "Tier B";

  // Todos son elegibles ahora para permitir propuestas
  return { ...business, score, tier, eligible: true };
}

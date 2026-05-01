import { supabase } from './supabase';
import { ScoredProspect } from './scoring';
import html2pdf from 'html2pdf.js';

export async function uploadProspectsBatch(prospects: ScoredProspect[]) {
  // En Supabase podemos insertar en lotes de hasta 1000 fácilmente
  const businesses = prospects.map(p => ({
    business_name: p.name || p.business_name || "",
    phone: p.phone || "",
    website: p.website || "",
    website_type: p.website_type || 'Sin web',
    category: p.category || '',
    rating: p.rating || 0,
    reviews_count: p.reviewsCount || 0,
    claimed: p.claimed === true || p.claimed === 'SI',
    score: p.score || 0,
    tier: p.tier || "Tier C",
    eligible: p.eligible !== false
  }));

  const { error } = await supabase.from('businesses').insert(businesses);
  if (error) throw new Error(`Error subiendo prospectos: ${error.message}`);
}

export interface GeneralSettings {
  whatsappNumber: string;
  whatsappTemplate: string;
}

export interface PackageConfig {
  name: string;
  setupPrice: number;
  monthlyPrice: number;
}

export interface PackagesSettings {
  esencial: PackageConfig;
  corporativo: PackageConfig;
  businessPro: PackageConfig;
  elite: PackageConfig;
}

export interface AIAgentsSettings {
  webhookUrl: string;
  apiKey: string;
}

export interface AppSettings {
  general: GeneralSettings;
  packages: PackagesSettings;
  ai: AIAgentsSettings;
}

export async function getAppSettings(): Promise<AppSettings> {
  const { data, error } = await supabase.from('app_config').select('*');
  if (error) throw new Error(`Error obteniendo configuración: ${error.message}`);

  const configMap = data.reduce((acc, row) => ({ ...acc, [row.key]: row.value }), {});

  const defaultGeneral: GeneralSettings = {
    whatsappNumber: "+584167284081",
    whatsappTemplate: "Hola {{nombre}}, un gusto saludarte. Soy el administrador. He finalizado el Diagnóstico Estratégico de {{negocio}} que conversamos. Puedes revisar el informe interactivo aquí: {{link}}. Quedo atento."
  };
  
  const defaultPackages: PackagesSettings = {
    esencial: { name: "Plan Esencial Local", setupPrice: 150, monthlyPrice: 85 },
    corporativo: { name: "Plan Corporativo Plus", setupPrice: 350, monthlyPrice: 160 },
    businessPro: { name: "Plan Business Pro", setupPrice: 500, monthlyPrice: 200 },
    elite: { name: "Plan Élite 360", setupPrice: 800, monthlyPrice: 300 }
  };
  
  const defaultAI: AIAgentsSettings = {
    webhookUrl: "",
    apiKey: ""
  };

  return {
    general: configMap.general || defaultGeneral,
    packages: configMap.packages || defaultPackages,
    ai: configMap.ai_webhook || defaultAI
  };
}

export async function saveGeneralSettings(settings: GeneralSettings) {
  const { error } = await supabase.from('app_config').upsert({ key: 'general', value: settings });
  if (error) throw error;
}

export async function savePackagesSettings(settings: PackagesSettings) {
  const { error } = await supabase.from('app_config').upsert({ key: 'packages', value: settings });
  if (error) throw error;
}

export async function saveAIAgentsSettings(settings: AIAgentsSettings) {
  const { error } = await supabase.from('app_config').upsert({ key: 'ai_webhook', value: settings });
  if (error) throw error;
}

export async function registerInteraction(businessId: string, notes: string = "", type: string = "CALL") {
  const { error } = await supabase.from('interactions').insert({
    business_id: businessId,
    interaction_type: type,
    notes: notes,
    outcome: 'pendiente'
  });
  if (error) throw error;
}

export async function updateInteractionNote(interactionId: string, notes: string) {
  const { error } = await supabase.from('interactions').update({ notes }).eq('id', interactionId);
  if (error) throw error;
}

export async function updateProspectStatus(businessId: string, status: string) {
  // Update in_pipeline based on status
  const inPipeline = status !== 'pending' && status !== 'rejected';
  // Note: Since we are changing to a Kanban board, we will use an interaction or another field
  // For now, let's assume 'status' might map to a custom field or interaction
  const { error } = await supabase.from('businesses').update({ in_pipeline: inPipeline }).eq('id', businessId);
  if (error) throw error;
}

export async function saveProposal(businessId: string, htmlContent: string, packageTier: string): Promise<string> {
  const baseUrl = window.location.origin;
  const proposalUrl = `${baseUrl}/view-proposal/${businessId}`;

  const { error } = await supabase.from('proposals').insert({
    business_id: businessId,
    package_tier: packageTier,
    ai_content: htmlContent,
    status: 'draft'
  });

  if (error) throw error;
  
  return proposalUrl;
}

export async function uploadPdfToStorage(prospectId: string, htmlContent: string, prospectName: string): Promise<string> {
  // Generación local vía iframe o html2pdf ya que Playwright no corre en Shared Hosting
  throw new Error("Generación PDF no configurada en Frontend. Usar htmlUrl.");
}

import { determinePaquete, parseWhatsAppTemplate, generateProposalHtml } from './proposalGenerator';

export async function processFullProposal(prospect: ScoredProspect) {
  const settings = await getAppSettings();
  
  const dateStr = new Date().toISOString().substring(0, 7);
  const ref = `SJ-${dateStr}-${(prospect.id || "").substring(0, 4) || '0001'}`;
  const paqueteId = determinePaquete(prospect, settings.packages);
  
  const htmlContent = generateProposalHtml(prospect, paqueteId, ref, settings.general.whatsappNumber, settings.packages);

  const htmlUrl = await saveProposal(prospect.id, htmlContent, paqueteId);
  
  let finalUrl = htmlUrl;
  try {
    const tinyUrlRes = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(finalUrl)}`);
    if (tinyUrlRes.ok) {
      finalUrl = await tinyUrlRes.text();
    }
  } catch (e) {
    console.log("Could not shorten URL", e);
  }

  const { text: whatsappMsg, link: whatsappLink } = parseWhatsAppTemplate(settings.general.whatsappTemplate, prospect, finalUrl, settings.general.whatsappNumber);

  return {
    htmlUrl,
    pdfUrl: htmlUrl, // Fallback
    whatsappMsg,
    whatsappLink,
    referencia: ref,
    paquete: paqueteId,
    whatsappNumber: settings.general.whatsappNumber
  };
}




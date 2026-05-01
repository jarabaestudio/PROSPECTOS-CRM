import { ScoredProspect } from './scoring';
import { AppSettings } from './prospectsService';

export interface AgentConfig {
  mode: 'ollama' | 'webhook';
  ollamaUrl?: string;
  webhookUrl?: string;
  apiKey?: string;
  model?: string;
}

export async function analyzeProspectData(prospect: ScoredProspect, settings: AppSettings) {
  const config: AgentConfig = {
    mode: settings.ai.webhookUrl ? 'webhook' : 'ollama',
    ollamaUrl: 'http://localhost:11434/api/generate',
    webhookUrl: settings.ai.webhookUrl,
    apiKey: settings.ai.apiKey,
    model: 'gemma:2b'
  };

  if (config.mode === 'webhook' && config.webhookUrl) {
    return await analyzeWithWebhook(prospect, config.webhookUrl, config.apiKey);
  } else {
    return await analyzeWithOllama(prospect, config.ollamaUrl || 'http://localhost:11434/api/generate', config.model || 'gemma:2b');
  }
}

async function analyzeWithOllama(prospect: ScoredProspect, url: string, model: string) {
  const prompt = `Analiza este prospecto para un servicio de marketing/web:
  Nombre: ${prospect.name}
  Sitio Web: ${prospect.website || 'No tiene'}
  Rating: ${prospect.rating} (${prospect.reviewsCount} reseñas)
  Reclamado en Google: ${prospect.claimed ? 'Sí' : 'No'}
  Puntaje de prioridad: ${prospect.score}
  
  Identifica 3 puntos débiles específicos y recomienda una estrategia de abordaje. Responde en español, de forma concisa y profesional.`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model,
        prompt: prompt,
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`Error de Ollama: ${response.statusText}. ¿Está Ollama corriendo localmente?`);
    }

    const data = await response.json();
    return data.response;
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
      throw new Error('No se pudo conectar con Ollama. Verifica que esté activo en http://localhost:11434 y que los permisos de CORS permitan el acceso.');
    }
    throw error;
  }
}

async function analyzeWithWebhook(prospect: ScoredProspect, url: string, apiKey?: string) {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prospect,
        timestamp: new Date().toISOString(),
        source: 'CRM-Rector'
      })
    });

    if (!response.ok) {
      throw new Error(`Error en Webhook: ${response.statusText}`);
    }

    const data = await response.json();
    // Asumimos que el webhook devuelve un campo 'analysis' o similar
    return data.analysis || data.message || JSON.stringify(data);
  } catch (error) {
    throw new Error(`Error al conectar con el Agente (Webhook): ${error instanceof Error ? error.message : 'Error desconocido'}`);
  }
}

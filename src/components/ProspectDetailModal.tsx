import React, { useState } from 'react';
import { X, Loader2, FileText, CheckCircle, AlertCircle, Building, Globe, Phone, Mail, Bot, Sparkles, MapPin, Save, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { Badge } from '@/src/components/ui/Badge';
import { ScoredProspect } from '@/src/lib/scoring';
import { processFullProposal, registerInteraction, getAppSettings } from '@/src/lib/prospectsService';
import { analyzeProspectData } from '@/src/lib/aiAgentService';
import { supabase } from '@/src/lib/supabase';

interface ProspectDetailModalProps {
  prospect: ScoredProspect | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ProspectDetailModal({ prospect: initialProspect, isOpen, onClose }: ProspectDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'audit' | 'proposals' | 'gestion'>('info');
  const [prospect, setProspect] = useState<ScoredProspect | null>(initialProspect);
  
  // Standardized states for generation
  const [agentStatus, setAgentStatus] = useState<'idle' | 'processing' | 'done'>('idle');
  const [proposalData, setProposalData] = useState<any>(null);
  const [isAnalyzingIA, setIsAnalyzingIA] = useState(false);

  // Editable fields state
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editFields, setEditFields] = useState({
    business_name: '',
    phone: '',
    website: '',
    email: '',
    address: '',
  });
  const [customFields, setCustomFields] = useState<{key: string, value: string}[]>([]);

  const startEditing = () => {
    if (!prospect) return;
    const meta = (prospect as any).metadata || {};
    setEditFields({
      business_name: prospect.name || '',
      phone: prospect.phone || '',
      website: prospect.website || '',
      email: (prospect as any).email || '',
      address: (prospect as any).address || '',
    });
    setCustomFields(Object.entries(meta).map(([key, value]) => ({ key, value: String(value) })));
    setIsEditing(true);
  };

  const addCustomField = () => {
    setCustomFields(prev => [...prev, { key: '', value: '' }]);
  };

  const removeCustomField = (index: number) => {
    setCustomFields(prev => prev.filter((_, i) => i !== index));
  };

  const updateCustomField = (index: number, field: 'key' | 'value', val: string) => {
    setCustomFields(prev => prev.map((cf, i) => i === index ? { ...cf, [field]: val } : cf));
  };

  const handleSaveFields = async () => {
    if (!prospect) return;
    setIsSaving(true);
    try {
      // Build metadata from custom fields
      const metadata: Record<string, string> = {};
      customFields.forEach(cf => {
        if (cf.key.trim()) metadata[cf.key.trim()] = cf.value;
      });

      const updates: Record<string, any> = {
        business_name: editFields.business_name,
        phone: editFields.phone,
        website: editFields.website || null,
        email: editFields.email || null,
        address: editFields.address || null,
        metadata,
      };
      const { error } = await supabase.from('businesses').update(updates).eq('id', prospect.id);
      if (error) throw error;
      
      // Update local prospect state
      setProspect(prev => prev ? {
        ...prev,
        name: editFields.business_name,
        business_name: editFields.business_name,
        phone: editFields.phone,
        website: editFields.website || null,
        email: editFields.email,
        address: editFields.address,
        metadata,
      } as any : null);
      setIsEditing(false);
    } catch (err: any) {
      alert('Error al guardar: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };
  
  // Sync prospect
  React.useEffect(() => {
    setProspect(initialProspect);
    if (initialProspect?.id !== prospect?.id) {
       setAgentStatus('idle');
       setProposalData(null);
    }
  }, [initialProspect]);

  const handleCopyWhatsapp = () => {
    if (proposalData?.whatsappMsg) {
      navigator.clipboard.writeText(proposalData.whatsappMsg);
      alert("¡Mensaje de WhatsApp copiado al portapapeles!");
    }
  };

  if (!isOpen || !prospect) return null;

  const handleGenerateProposal = async () => {
    if (agentStatus === 'processing') return;
    
    setAgentStatus('processing');
    setActiveTab('proposals'); 
    
    try {
      const result = await processFullProposal(prospect);
      setProposalData(result);
      setAgentStatus('done');
    } catch (error: any) {
      console.error("Critical error in generation:", error);
      alert("Error crítico al generar: " + (error.message || "Fallo en la comunicación con el servidor"));
      setAgentStatus('idle');
    }
  };

  const handleAIAnalysis = async () => {
    if (isAnalyzingIA || !prospect) return;
    setIsAnalyzingIA(true);
    try {
      const settings = await getAppSettings();
      const analysis = await analyzeProspectData(prospect, settings);
      
      await registerInteraction(
        prospect.id, 
        `[AUDITORÍA IA]\n${analysis}`, 
        'AI_ANALYSIS'
      );
      
      alert("Análisis completado y guardado en el historial de interacciones.");
      setActiveTab('gestion');
    } catch (error: any) {
      alert("Error en el Agente IA: " + error.message);
    } finally {
      setIsAnalyzingIA(false);
    }
  };

  const isTierA = prospect.tier === 'Tier A';

  const getBadgeVariant = (tier: string) => {
    switch(tier) {
      case 'Tier A': return 'tierA';
      case 'Tier B': return 'tierB';
      case 'Tier C': return 'tierC';
      default: return 'default';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-xl bg-white shadow-2xl overflow-hidden flex flex-col h-[80vh] sm:h-[600px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">{prospect.name}</h2>
            <Badge variant={getBadgeVariant(prospect.tier)}>{prospect.tier}</Badge>
            <span className="text-sm font-semibold text-gray-500">{prospect.score} pts</span>
          </div>
          <button
            onClick={() => {
              if (agentStatus !== 'processing' && !isAnalyzingIA) {
                onClose();
              }
            }}
            disabled={agentStatus === 'processing' || isAnalyzingIA}
            className="rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs Navigation */}
        <div className="flex border-b px-6 bg-gray-50">
          <button
            onClick={() => setActiveTab('info')}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'info' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            Info General
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'audit' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            Auditoría Ligera
          </button>
          <button
            onClick={() => setActiveTab('gestion')}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'gestion' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            Gestión
          </button>
          <button
            onClick={() => setActiveTab('proposals')}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'proposals' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            Propuestas
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50/50">
          {activeTab === 'info' && (
            <div className="animate-in fade-in duration-300">
              {/* Edit / Save toolbar */}
              <div className="flex justify-end mb-3">
                {isEditing ? (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setIsEditing(false)} disabled={isSaving}>Cancelar</Button>
                    <Button size="sm" className="h-8 text-xs gap-1.5 bg-green-600 hover:bg-green-700 text-white" onClick={handleSaveFields} disabled={isSaving}>
                      {isSaving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                      Guardar
                    </Button>
                  </div>
                ) : (
                  <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={startEditing}>
                    <Pencil className="h-3 w-3" />
                    Editar
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Negocio */}
                <div className="rounded-lg border border-gray-200 bg-white p-4 flex items-start gap-3">
                  <Building className="h-5 w-5 text-gray-400 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <label className="text-xs uppercase font-bold text-gray-400">Negocio</label>
                    {isEditing ? (
                      <input type="text" value={editFields.business_name} onChange={e => setEditFields(f => ({...f, business_name: e.target.value}))} className="w-full mt-1 px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400" />
                    ) : (
                      <p className="font-medium text-gray-900 truncate" title={prospect.name}>{prospect.name}</p>
                    )}
                  </div>
                </div>
                {/* Teléfono */}
                <div className="rounded-lg border border-gray-200 bg-white p-4 flex items-start gap-3">
                  <Phone className="h-5 w-5 text-gray-400 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <label className="text-xs uppercase font-bold text-gray-400">Teléfono</label>
                    {isEditing ? (
                      <input type="tel" value={editFields.phone} onChange={e => setEditFields(f => ({...f, phone: e.target.value}))} placeholder="+58 412 1234567" className="w-full mt-1 px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400" />
                    ) : (
                      <p className="font-medium text-gray-900">{prospect.phone || 'No disponible'}</p>
                    )}
                  </div>
                </div>
                {/* Sitio Web */}
                <div className="rounded-lg border border-gray-200 bg-white p-4 flex items-start gap-3">
                  <Globe className="h-5 w-5 text-gray-400 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <label className="text-xs uppercase font-bold text-gray-400">Sitio Web</label>
                    {isEditing ? (
                      <input type="url" value={editFields.website} onChange={e => setEditFields(f => ({...f, website: e.target.value}))} placeholder="https://ejemplo.com" className="w-full mt-1 px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400" />
                    ) : (
                      <p className="font-medium text-blue-600 truncate">
                        {prospect.website ? (
                          <a href={prospect.website.startsWith('http') ? prospect.website : `https://${prospect.website}`} target="_blank" rel="noopener noreferrer" className="hover:underline">{prospect.website}</a>
                        ) : (
                          <span className="text-gray-900">No tiene</span>
                        )}
                      </p>
                    )}
                  </div>
                </div>
                {/* Email */}
                <div className="rounded-lg border border-gray-200 bg-white p-4 flex items-start gap-3">
                  <Mail className="h-5 w-5 text-gray-400 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <label className="text-xs uppercase font-bold text-gray-400">Email</label>
                    {isEditing ? (
                      <input type="email" value={editFields.email} onChange={e => setEditFields(f => ({...f, email: e.target.value}))} placeholder="correo@ejemplo.com" className="w-full mt-1 px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400" />
                    ) : (
                      <p className="font-medium text-gray-900 truncate" title={(prospect as any).email || `contacto@${prospect.name.toLowerCase().replace(/\s/g,'')}.com`}>
                        {(prospect as any).email || `contacto@${prospect.name.toLowerCase().replace(/\s/g,'')}.com`}
                      </p>
                    )}
                  </div>
                </div>
                {/* Dirección */}
                <div className="rounded-lg border border-gray-200 bg-white p-4 flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-gray-400 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <label className="text-xs uppercase font-bold text-gray-400">Dirección</label>
                    {isEditing ? (
                      <input type="text" value={editFields.address} onChange={e => setEditFields(f => ({...f, address: e.target.value}))} placeholder="Calle, Ciudad, País" className="w-full mt-1 px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400" />
                    ) : (
                      <div className="mt-1">
                        <Button variant="outline" size="sm" className="h-8 text-xs gap-2 border-blue-200 text-blue-600 hover:bg-blue-50"
                          onClick={() => {
                            const url = prospect.maps_url ? prospect.maps_url : `https://www.google.com/maps/search/${encodeURIComponent(prospect.name)}`;
                            window.open(url, '_blank');
                          }}
                        >
                          <MapPin className="h-3 w-3" />
                          Google Maps
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Custom fields from metadata */}
              {!isEditing && Object.entries((prospect as any).metadata || {}).length > 0 && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries((prospect as any).metadata || {}).map(([key, value]) => (
                    <div key={key} className="rounded-lg border border-dashed border-gray-300 bg-white p-4 flex items-start gap-3">
                      <FileText className="h-5 w-5 text-gray-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <label className="text-xs uppercase font-bold text-gray-400">{key}</label>
                        <p className="font-medium text-gray-900 truncate" title={String(value)}>{String(value)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Custom fields editor */}
              {isEditing && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs uppercase font-bold text-gray-400">Campos Personalizados</h4>
                    <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={addCustomField}>
                      <Plus className="h-3 w-3" />
                      Agregar Campo
                    </Button>
                  </div>
                  {customFields.map((cf, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-lg border border-dashed border-gray-300 bg-white p-3">
                      <input
                        type="text"
                        value={cf.key}
                        onChange={e => updateCustomField(i, 'key', e.target.value)}
                        placeholder="Nombre del campo"
                        className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400"
                      />
                      <input
                        type="text"
                        value={cf.value}
                        onChange={e => updateCustomField(i, 'value', e.target.value)}
                        placeholder="Valor"
                        className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400"
                      />
                      <button onClick={() => removeCustomField(i)} className="text-red-400 hover:text-red-600 p-1">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'gestion' && (
            <div className="animate-in fade-in duration-300 space-y-6">
              <div className="text-center py-8">
                <h3 className="text-xl font-bold text-gray-900 mb-2">Registro de Interacción</h3>
                <p className="text-sm text-gray-500 mb-8 max-w-md mx-auto">Selecciona si has contactado a este prospecto. Al marcarlo como llamado, automáticamente se moverá a tu pipeline de Seguimiento para continuar la gestión.</p>
                
                {prospect.status === 'contacted' ? (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-50 text-green-700 font-medium">
                    <CheckCircle className="h-5 w-5" />
                    Prospecto Contactado (Llamado)
                  </div>
                ) : (
                  <Button 
                    variant="outline" 
                    className="border-primary text-primary hover:bg-primary/5 px-8 py-6 text-lg"
                    onClick={async () => {
                      try {
                        const { updateProspectStatus, registerInteraction } = await import('@/src/lib/prospectsService');
                        await updateProspectStatus(prospect.id, 'contacted');
                        await registerInteraction(prospect.id, 'Llamada Inicial (Lead a Seguimiento)');
                        alert("Prospecto marcado como contactado.");
                        onClose();
                      } catch (e) {
                         alert("Error al actualizar: " + e);
                      }
                    }}
                  >
                    <Phone className="h-5 w-5 mr-3" />
                    Sí, llamé a este prospecto
                  </Button>
                )}
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="animate-in fade-in duration-300 space-y-4">
              <h3 className="font-bold text-gray-900 mb-2">Desglose del Puntuaje ({prospect.score} pts)</h3>
              <ul className="space-y-3">
                <li className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Puntuación Base</span>
                  </div>
                  <span className="font-semibold text-gray-900">+20 pts</span>
                </li>
                {(!prospect.website || prospect.website.includes('instagram.com')) && (
                  <li className="flex items-center justify-between rounded-lg border-l-4 border-l-primary bg-white p-3 shadow-sm">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-primary" />
                      <span>Falta de sitio web propio u optimizado</span>
                    </div>
                    <span className="font-semibold text-primary">+40 pts</span>
                  </li>
                )}
                {!prospect.claimed && (
                  <li className="flex items-center justify-between rounded-lg border-l-4 border-l-amber-500 bg-white p-3 shadow-sm">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                      <span>Ficha de Google no reclamada</span>
                    </div>
                    <span className="font-semibold text-amber-600">+20 pts</span>
                  </li>
                )}
                 {(prospect.rating < 4.0 || prospect.rating === 0) && (
                  <li className="flex items-center justify-between rounded-lg border-l-4 border-l-amber-500 bg-white p-3 shadow-sm">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                      <span>Rating bajo o nulo ({prospect.rating} ⭐)</span>
                    </div>
                    <span className="font-semibold text-amber-600">{prospect.rating === 0 ? '+20 pts' : '+15 pts'}</span>
                  </li>
                )}
              </ul>
            </div>
          )}

          {activeTab === 'proposals' && (
            <div className="flex flex-col items-center justify-center min-h-[400px] py-10 transition-all duration-300 text-center">
              {agentStatus === 'idle' && (
                <div className="animate-in fade-in duration-500 flex flex-col items-center">
                  <FileText className="h-12 w-12 text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Sin propuestas generadas</h3>
                  <p className="text-gray-500 max-w-sm mb-6">
                    Inicia el motor de IA para analizar este prospecto y generar una propuesta comercial personalizada.
                  </p>
                  
                  <div className="flex items-center gap-3 mb-6 bg-gray-50 px-4 py-3 rounded-lg border">
                    <label htmlFor="prototype-toggle" className="text-sm font-medium text-gray-700 cursor-pointer select-none">
                      ¿Incluir prototipo de página web?
                    </label>
                    <div className="relative inline-block w-10 flex-col align-middle select-none">
                      <input 
                        type="checkbox" 
                        name="prototype-toggle" 
                        id="prototype-toggle" 
                        disabled={agentStatus === 'processing'}
                        className="peer cursor-pointer appearance-none rounded-full h-5 w-10 bg-gray-300 checked:bg-primary transition-colors focus:outline-none disabled:opacity-50"
                        onChange={(e) => {
                          if (prospect) {
                            prospect.hasPrototype = e.target.checked;
                          }
                        }}
                      />
                      <span className="absolute left-[2px] top-[2px] w-4 h-4 rounded-full bg-white transition-all peer-checked:left-[22px] pointer-events-none"></span>
                    </div>
                  </div>

                  <Button onClick={handleGenerateProposal} className="gap-2">
                    <Sparkles className="h-4 w-4" /> Generar Propuesta con IA
                  </Button>
                </div>
              )}

              {agentStatus === 'processing' && (
                <div className="flex flex-col items-center w-full animate-in fade-in zoom-in duration-300 px-8">
                  <div className="relative mb-6">
                    <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                    <Loader2 className="h-14 w-14 text-primary animate-spin" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2 uppercase tracking-wider">Generando Propuesta</h3>
                  <p className="text-sm text-gray-500 text-center mb-6 max-w-sm">
                    El ecosistema de agentes está estructurando la propuesta y <strong className="text-primary">renderizando el PDF en el servidor</strong>. Esto puede tomar unos segundos...
                  </p>
                  
                  {/* Progress Bar (Indeterminate) */}
                  <div className="w-full max-w-md bg-gray-200 rounded-full h-2.5 mb-2 overflow-hidden">
                    <div className="bg-primary h-2.5 rounded-full animate-[progress_2s_ease-in-out_infinite]" style={{ width: '100%', transformOrigin: 'left' }}></div>
                  </div>
                </div>
              )}

              {agentStatus === 'done' && proposalData && (
                <div className="flex flex-col items-center w-full animate-in fade-in slide-in-from-bottom-4 duration-500 text-left">
                  <div className="h-16 w-16 mx-auto rounded-full bg-green-100 flex items-center justify-center mb-4">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                  <h3 className="text-xl mx-auto text-center font-medium text-gray-900 mb-2">¡Propuesta Generada Correctamente!</h3>
                  <p className="text-sm mx-auto text-center text-gray-500 mb-6 font-mono">
                    Ref: {proposalData.referencia}
                  </p>
                  
                  <div className="w-full text-left space-y-4">
                    <div className="bg-white border rounded-lg p-4 shadow-sm">
                      <h4 className="font-semibold text-gray-800 flex justify-between items-center mb-3">
                        Mensaje para WhatsApp
                        <div className="space-x-2">
                          <Button variant="ghost" size="sm" onClick={handleCopyWhatsapp} className="text-primary text-xs">Copiar Texto</Button>
                          <Button variant="secondary" size="sm" className="text-xs bg-green-50 text-green-700 hover:bg-green-100 border-green-200" onClick={() => {
                            if (proposalData.whatsappLink) {
                              window.open(proposalData.whatsappLink, '_blank');
                            } else {
                              const phone = prospect.phone ? prospect.phone.replace(/\D/g, '') : '';
                              const text = encodeURIComponent(proposalData.whatsappMsg);
                              window.open(`https://wa.me/${phone}?text=${text}`, '_blank');
                            }
                          }}>
                            Enviar por WhatsApp
                          </Button>
                        </div>
                      </h4>
                      <div className="bg-gray-50 p-3 rounded-md border whitespace-pre-wrap font-mono text-sm text-gray-700 max-h-40 overflow-y-auto">
                        {proposalData.whatsappMsg}
                      </div>
                    </div>
                    
                    <div className="flex justify-center mt-4 gap-3">
                      <Button variant="outline" className="gap-2" onClick={() => window.open(proposalData.htmlUrl, '_blank')}>
                        <Globe className="h-4 w-4" />
                        Ver HTML
                      </Button>
                      
                      {proposalData.pdfUrl && (
                        <Button variant="primary" className="gap-2" onClick={() => window.open(proposalData.pdfUrl, '_blank')}>
                          <FileText className="h-4 w-4" />
                          Descargar PDF
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer actions for other tabs */}
        {activeTab !== 'proposals' && (
          <div className="flex items-center justify-between border-t bg-white px-6 py-4">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                disabled={isAnalyzingIA || agentStatus === 'processing'}
                onClick={handleAIAnalysis}
                className="gap-2 text-indigo-600 border-indigo-200 hover:bg-indigo-50"
              >
                {isAnalyzingIA ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {isAnalyzingIA ? "Analizando..." : "Auditar con Agente IA"}
              </Button>
            </div>

            <div className="flex items-center gap-3">
              <Button 
                variant="ghost" 
                onClick={onClose} 
                disabled={agentStatus === 'processing' || isAnalyzingIA}
              >
                Cerrar
              </Button>
              <Button 
                onClick={handleGenerateProposal} 
                disabled={agentStatus === 'processing' || isAnalyzingIA} 
                variant="primary"
              >
                {agentStatus === 'processing' ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Generar Propuesta
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

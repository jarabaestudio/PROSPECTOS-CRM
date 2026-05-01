import React, { useState, useEffect } from 'react';
import { getAppSettings, saveGeneralSettings, savePackagesSettings, saveAIAgentsSettings, GeneralSettings, PackagesSettings, AIAgentsSettings } from '../lib/prospectsService';
import { Button } from '../components/ui/Button';
import { Settings, Save, Smartphone, MessageSquare, Package, Bot, LayoutTemplate } from 'lucide-react';
import { useSettings } from '../components/SettingsContext';
import { cn } from '../lib/utils';

type TabType = 'comunicacion' | 'paquetes' | 'ia';

export function Configuracion() {
  const { refreshSettings } = useSettings();
  
  const [activeTab, setActiveTab] = useState<TabType>('comunicacion');

  const [general, setGeneral] = useState<GeneralSettings>({
    whatsappNumber: '',
    whatsappTemplate: ''
  });
  
  const [packages, setPackages] = useState<PackagesSettings>({
    esencial: { name: '', setupPrice: 0, monthlyPrice: 0 },
    corporativo: { name: '', setupPrice: 0, monthlyPrice: 0 },
    businessPro: { name: '', setupPrice: 0, monthlyPrice: 0 },
    elite: { name: '', setupPrice: 0, monthlyPrice: 0 }
  });

  const [ai, setAi] = useState<AIAgentsSettings>({
    webhookUrl: '',
    apiKey: ''
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await getAppSettings();
        setGeneral(data.general);
        setPackages(data.packages);
        setAi(data.ai);
      } catch (error) {
        console.error("Error loading settings", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadSettings();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (activeTab === 'comunicacion') {
        const cleanNumber = general.whatsappNumber.replace(/[^0-9]/g, '');
        if (!cleanNumber || cleanNumber.length < 10) {
           setToastMessage({ type: 'error', text: 'El número de WhatsApp debe incluir el código de país y tener un formato válido.' });
           setTimeout(() => setToastMessage(null), 3000);
           setIsSaving(false);
           return;
        }
        const newSettings = {
          whatsappNumber: cleanNumber,
          whatsappTemplate: general.whatsappTemplate
        };
        await saveGeneralSettings(newSettings);
      } else if (activeTab === 'paquetes') {
        await savePackagesSettings(packages);
      } else if (activeTab === 'ia') {
        await saveAIAgentsSettings(ai);
      }
      
      await refreshSettings();
      setToastMessage({ type: 'success', text: 'Configuración guardada correctamente.' });
    } catch (error) {
      console.error("Error saving settings", error);
      setToastMessage({ type: 'error', text: 'Error al guardar la configuración.' });
    } finally {
      setIsSaving(false);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-gray-500">Cargando configuración...</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
            <Settings className="h-8 w-8 text-primary" />
            Configuración
          </h1>
          <p className="text-sm text-gray-500 mt-1">Administra tus canales de comunicación, paquetes y agentes de IA.</p>
        </div>
        <Button onClick={handleSave} disabled={isSaving} className="gap-2 shadow-sm">
           <Save className="h-4 w-4" /> {isSaving ? 'Guardando...' : 'Guardar Configuración'}
        </Button>
      </div>

      {toastMessage && (
        <div className={`p-4 rounded-md mb-4 ${toastMessage.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {toastMessage.text}
        </div>
      )}

      {/* Tabs Layout */}
      <div className="flex flex-col md:flex-row gap-6">
        {/* Navigation Sidebar */}
        <div className="w-full md:w-64 flex-shrink-0 space-y-1">
          <button
            onClick={() => setActiveTab('comunicacion')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium transition-colors",
              activeTab === 'comunicacion' 
                ? "bg-primary text-white" 
                : "text-gray-600 hover:bg-gray-100"
            )}
          >
            <Smartphone className="h-5 w-5" />
            Comunicación
          </button>
          <button
            onClick={() => setActiveTab('paquetes')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium transition-colors",
              activeTab === 'paquetes' 
                ? "bg-primary text-white" 
                : "text-gray-600 hover:bg-gray-100"
            )}
          >
            <Package className="h-5 w-5" />
            Paquetes y Precios
          </button>
          <button
            onClick={() => setActiveTab('ia')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium transition-colors",
              activeTab === 'ia' 
                ? "bg-primary text-white" 
                : "text-gray-600 hover:bg-gray-100"
            )}
          >
            <Bot className="h-5 w-5" />
            Integración IA
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 min-w-0">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            
            {activeTab === 'comunicacion' && (
              <>
                <div className="p-6 border-b border-gray-100 bg-gray-50 flex items-center gap-3">
                   <Smartphone className="h-5 w-5 text-gray-500" />
                   <h2 className="text-lg font-semibold text-gray-800">Canales de Comunicación</h2>
                </div>
                <div className="p-6 space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700 block">Número de WhatsApp (Formato Internacional)</label>
                    <p className="text-xs text-gray-500 mb-2">Asegúrate de incluir el código de país sin el símbolo "+". Ejemplo: 584167284081.</p>
                    <input 
                      type="text" 
                      className="w-full max-w-md border border-gray-300 rounded-md p-2.5 shadow-sm focus:ring-primary focus:border-primary transition-colors text-sm"
                      placeholder="Ej: 584167284081"
                      value={general.whatsappNumber}
                      onChange={e => setGeneral({ ...general, whatsappNumber: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2 pt-4 border-t border-gray-100">
                    <div className="flex items-center gap-2 mb-1">
                      <MessageSquare className="h-4 w-4 text-gray-500" />
                      <label className="text-sm font-semibold text-gray-700 block">Plantilla base de Propuesta</label>
                    </div>
                    <p className="text-xs text-gray-500 mb-2">Personaliza el mensaje que se enviará por WhatsApp. Variables disponibles: <code className="bg-gray-100 px-1 py-0.5 rounded text-primary font-mono text-[10px]">{"{{nombre}}"}</code >, <code className="bg-gray-100 px-1 py-0.5 rounded text-primary font-mono text-[10px]">{"{{link}}"}</code ></p>
                    <textarea 
                      className="w-full border border-gray-300 rounded-md p-3 shadow-sm focus:ring-primary focus:border-primary transition-colors text-sm min-h-[160px] resize-y"
                      value={general.whatsappTemplate}
                      onChange={e => setGeneral({ ...general, whatsappTemplate: e.target.value })}
                    />
                  </div>
                </div>
              </>
            )}

            {activeTab === 'paquetes' && (
              <>
                <div className="p-6 border-b border-gray-100 bg-gray-50 flex items-center gap-3">
                   <Package className="h-5 w-5 text-gray-500" />
                   <h2 className="text-lg font-semibold text-gray-800">Paquetes y Precios</h2>
                </div>
                <div className="p-6 space-y-6">
                  {(Object.keys(packages) as Array<keyof PackagesSettings>).map((key) => (
                    <div key={key} className="p-4 border border-gray-200 rounded-lg bg-gray-50/50 space-y-4">
                       <h3 className="text-md font-semibold text-gray-800 capitalize">{key.replace('businessPro', 'Business Pro')}</h3>
                       <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                         <div className="space-y-1">
                           <label className="text-xs font-semibold text-gray-600 block">Nombre del Paquete</label>
                           <input 
                             type="text" 
                             className="w-full border border-gray-300 rounded-md p-2 shadow-sm focus:ring-primary focus:border-primary transition-colors text-sm"
                             value={packages[key].name}
                             onChange={e => setPackages(prev => ({...prev, [key]: {...prev[key], name: e.target.value}}))}
                           />
                         </div>
                         <div className="space-y-1">
                           <label className="text-xs font-semibold text-gray-600 block">Precio Setup ($)</label>
                           <input 
                             type="number" 
                             className="w-full border border-gray-300 rounded-md p-2 shadow-sm focus:ring-primary focus:border-primary transition-colors text-sm"
                             value={packages[key].setupPrice}
                             onChange={e => setPackages(prev => ({...prev, [key]: {...prev[key], setupPrice: parseFloat(e.target.value) || 0}}))}
                           />
                         </div>
                         <div className="space-y-1">
                           <label className="text-xs font-semibold text-gray-600 block">Precio Mensual ($)</label>
                           <input 
                             type="number" 
                             className="w-full border border-gray-300 rounded-md p-2 shadow-sm focus:ring-primary focus:border-primary transition-colors text-sm"
                             value={packages[key].monthlyPrice}
                             onChange={e => setPackages(prev => ({...prev, [key]: {...prev[key], monthlyPrice: parseFloat(e.target.value) || 0}}))}
                           />
                         </div>
                       </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {activeTab === 'ia' && (
              <>
                <div className="p-6 border-b border-gray-100 bg-gray-50 flex items-center gap-3">
                   <Bot className="h-5 w-5 text-gray-500" />
                   <h2 className="text-lg font-semibold text-gray-800">Integración IA</h2>
                </div>
                <div className="p-6 space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700 block">Webhook URL (OpenClaw / n8n / etc)</label>
                    <p className="text-xs text-gray-500 mb-2">Endpoint para enviar los datos del prospecto y generar el análisis.</p>
                    <input 
                      type="url" 
                      className="w-full border border-gray-300 rounded-md p-2.5 shadow-sm focus:ring-primary focus:border-primary transition-colors text-sm"
                      placeholder="https://hook.us1.make.com/..."
                      value={ai.webhookUrl}
                      onChange={e => setAi({ ...ai, webhookUrl: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700 block">API Key (Opcional)</label>
                    <p className="text-xs text-gray-500 mb-2">Si el webhook requiere autenticación, introdúcela aquí.</p>
                    <input 
                      type="password" 
                      className="w-full max-w-md border border-gray-300 rounded-md p-2.5 shadow-sm focus:ring-primary focus:border-primary transition-colors text-sm"
                      placeholder="sk-..."
                      value={ai.apiKey}
                      onChange={e => setAi({ ...ai, apiKey: e.target.value })}
                    />
                  </div>
                </div>
              </>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}


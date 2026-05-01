import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../lib/supabase';
import { ScoredProspect, Interaction } from '../lib/scoring';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Clock, Phone, Calendar, ArrowRight, ExternalLink, CalendarDays, PlusCircle, CheckCircle, Edit2, Check, X, LayoutDashboard, List } from 'lucide-react';
import { KanbanBoard } from '../components/KanbanBoard';

export function Seguimiento() {
  const [prospects, setProspects] = useState<ScoredProspect[]>([]);
  const [selectedProspect, setSelectedProspect] = useState<ScoredProspect | null>(null);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('kanban');

  // Form State
  const [noteForm, setNoteForm] = useState({
    type: 'CALL',
    notes: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');

  const fetchProspects = async () => {
    setIsLoadingList(true);
    try {
      const { data, error } = await supabase
        .from('businesses')
        .select('*, interactions(*), proposals(*)')
        .eq('in_pipeline', true)
        .order('score', { ascending: false });

      if (error) {
        console.error(error);
        return;
      }

      const mapped: ScoredProspect[] = data.map(row => {
        // Obtenemos la propuesta principal para tener su url
        const mainProposal = row.proposals && row.proposals.length > 0 ? row.proposals[0] : null;
        const proposalUrl = mainProposal ? `${window.location.origin}/view-proposal/${row.id}` : undefined;

        return {
          id: row.id,
          name: row.business_name,
          business_name: row.business_name,
          phone: row.phone || '',
          website: row.website,
          website_type: row.website_type,
          category: row.category,
          rating: Number(row.rating),
          reviewsCount: row.reviews_count,
          claimed: row.claimed,
          score: row.score,
          tier: row.tier as "Tier A" | "Tier B" | "Tier C" | "No Elegible",
          eligible: row.eligible,
          status: 'contacted',
          proposalUrl: proposalUrl,
          pipeline_stage: row.pipeline_stage || 'Nuevo',
          interactions: (row.interactions || []).map((int: any) => ({
            id: int.id,
            type: int.interaction_type,
            timestamp: new Date(int.created_at).getTime(),
            notes: int.notes
          })).sort((a: any, b: any) => a.timestamp - b.timestamp) // Sort by timestamp asc
        };
      });

      setProspects(mapped);
      
      setSelectedProspect(prev => {
        if (!prev) return null;
        return mapped.find(p => p.id === prev.id) || null;
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingList(false);
    }
  };

  useEffect(() => {
    fetchProspects();
  }, []);

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProspect || !noteForm.notes) return;
    
    setIsSaving(true);
    try {
      const { error } = await supabase.from('interactions').insert({
        business_id: selectedProspect.id,
        interaction_type: noteForm.type,
        notes: noteForm.notes,
        outcome: 'pendiente'
      });
      if (error) throw error;

      setNoteForm({ type: 'CALL', notes: '' });
      await fetchProspects(); // Refresh
    } catch (error) {
      console.error("Error saving note:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateNote = async (interactionId: string) => {
    if (!selectedProspect) return;
    try {
      const { error } = await supabase.from('interactions').update({ notes: editingContent }).eq('id', interactionId);
      if (error) throw error;
      
      setEditingNoteId(null);
      await fetchProspects(); // Refresh
    } catch (error) {
       console.error("Error updating note", error);
    }
  };

  const handleProspectMove = async (prospectId: string, newStage: string) => {
    // Optimistic UI update
    setProspects(prev => prev.map(p => p.id === prospectId ? { ...p, pipeline_stage: newStage } : p));
    
    try {
      const { error } = await supabase.from('businesses').update({ pipeline_stage: newStage }).eq('id', prospectId);
      if (error) {
        console.error("Error updating stage:", error);
        await fetchProspects(); // revert
      }
    } catch (err) {
      console.error(err);
      await fetchProspects(); // revert
    }
  };

  const getBadgeVariant = (tier: string) => {
    switch(tier) {
      case 'Tier A': return 'tierA';
      case 'Tier B': return 'tierB';
      case 'Tier C': return 'tierC';
      default: return 'default';
    }
  };

  const getTypeIcon = (type: string) => {
    switch(type) {
      case 'CALL': return <Phone className="h-4 w-4 text-blue-500" />;
      case 'MEETING': return <Calendar className="h-4 w-4 text-purple-500" />;
      case 'CLOSE': return <CheckCircle className="h-4 w-4 text-green-500" />;
      default: return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Seguimiento de Prospectos</h1>
            <p className="text-sm text-gray-500 mt-1">Gestiona tu pipeline de ventas y actualiza el estado de cada prospecto.</p>
          </div>
          
          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${viewMode === 'kanban' ? 'bg-white shadow-sm text-primary' : 'text-gray-500 hover:text-gray-900'}`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Tablero
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-primary' : 'text-gray-500 hover:text-gray-900'}`}
            >
              <List className="h-4 w-4" />
              Lista
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'kanban' ? (
        <KanbanBoard 
          prospects={prospects} 
          onProspectMove={handleProspectMove} 
          onProspectClick={(p) => {
            setSelectedProspect(p);
            setViewMode('list');
          }}
        />
      ) : (
        <div className="grid grid-cols-12 gap-6 min-h-[calc(100vh-160px)]">
        {/* Left Column - List */}
        <div className="col-span-12 lg:col-span-4 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden max-h-[800px]">
          <div className="p-4 border-b border-gray-100 bg-gray-50 shrink-0 flex justify-between items-center">
            <h2 className="font-semibold text-gray-700">En Seguimiento ({prospects.length})</h2>
            <Button variant="outline" size="sm" onClick={fetchProspects}>Refrescar</Button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {isLoadingList ? (
              <div className="p-4 text-center text-gray-400">Cargando...</div>
            ) : prospects.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">
                No hay prospectos en seguimiento.
              </div>
            ) : (
              <AnimatePresence>
                {prospects.map((p) => (
                  <motion.button
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    key={p.id}
                    onClick={() => setSelectedProspect(p)}
                    className={`w-full text-left p-4 rounded-lg border transition-all ${selectedProspect?.id === p.id ? 'border-primary ring-1 ring-primary/20 bg-primary/5' : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50'}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <h3 className="font-semibold text-gray-900 truncate pr-2">{p.name || p.id}</h3>
                      <Badge variant={getBadgeVariant(p.tier)}>{p.score}</Badge>
                    </div>
                    <div className="flex justify-between items-center text-xs text-gray-500 mt-2">
                       <span className="flex items-center gap-1"><Clock className="h-3 w-3"/> Última interacción: {p.interactions?.length ? new Date(p.interactions[p.interactions.length-1].timestamp).toLocaleDateString() : 'Ninguna'}</span>
                       <ArrowRight className={`h-3 w-3 ${selectedProspect?.id === p.id ? 'text-primary' : 'text-transparent'}`} />
                    </div>
                  </motion.button>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* Right Column - Details */}
        <div className="col-span-12 lg:col-span-8 bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex flex-col max-h-[800px]">
          <AnimatePresence mode="wait">
            {!selectedProspect ? (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center"
              >
                <CalendarDays className="h-16 w-16 text-gray-200 mb-4" />
                <p className="text-lg font-medium text-gray-600 mb-2">Selecciona un prospecto</p>
                <p className="text-sm max-w-sm">Haz clic en un prospecto de la lista a la izquierda para ver su historial de seguimiento y agregar nuevas notas.</p>
              </motion.div>
            ) : (
              <motion.div 
                key={selectedProspect.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="flex-1 flex flex-col h-full overflow-hidden"
              >
                {/* Details Header */}
                <div className="p-6 border-b border-gray-100 flex justify-between items-start bg-white z-10 shrink-0">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-1">{selectedProspect.name || 'Sin nombre'}</h2>
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <span>{selectedProspect.phone}</span>
                      {selectedProspect.website && <span>•</span>}
                      {selectedProspect.website && <a href={selectedProspect.website} target="_blank" rel="noreferrer" className="hover:text-primary transition-colors hover:underline">Sitio Web</a>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-3 lg:flex-row lg:items-center">
                    <Badge variant={getBadgeVariant(selectedProspect.tier)} className="text-sm px-3 py-1 bg-gray-50">
                      Tier: {selectedProspect.tier}
                    </Badge>
                    {selectedProspect.proposalUrl && (
                      <Button variant="primary" size="sm" className="gap-2 shrink-0 shadow-sm" onClick={() => window.open(selectedProspect.proposalUrl, '_blank')}>
                        <ExternalLink className="h-4 w-4" /> Ver Propuesta
                      </Button>
                    )}
                  </div>
                </div>

                {/* Details Content Layout */}
                <div className="flex-1 flex flex-col lg:flex-row min-h-0">
                  {/* Timeline Section */}
                  <div className="flex-1 overflow-y-auto p-6 bg-gray-50/30">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-6">Línea de Tiempo</h3>
                    
                    {(!selectedProspect.interactions || selectedProspect.interactions.length === 0) ? (
                      <div className="text-center p-8 bg-white border border-gray-200 border-dashed rounded-lg text-gray-400">
                        <p className="text-sm">No hay interacciones registradas aún.</p>
                      </div>
                    ) : (
                      <div className="relative border-l-2 border-gray-200 ml-3 space-y-8 pb-8">
                        <AnimatePresence>
                         {selectedProspect.interactions.slice().reverse().map((interaction) => (
                           <motion.div 
                             initial={{ opacity: 0, y: 20 }}
                             animate={{ opacity: 1, y: 0 }}
                             key={interaction.id} 
                             className="relative pl-6"
                           >
                             <div className="absolute -left-[9px] top-1 bg-white p-0.5 rounded-full border border-gray-200">
                               {getTypeIcon(interaction.type)}
                             </div>
                             <div className="bg-white p-4 rounded-lg border border-gray-100 shadow-sm group">
                               <div className="flex justify-between items-start mb-2">
                                 <span className="text-xs font-semibold uppercase text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                                   {interaction.type}
                                 </span>
                                 <div className="flex items-center gap-3">
                                  <span className="text-xs flex-shrink-0 text-gray-400 whitespace-nowrap">
                                    {new Date(interaction.timestamp).toLocaleDateString('es-ES', { day:'numeric', month:'short' })} • {new Date(interaction.timestamp).toLocaleTimeString('es-ES', { hour:'2-digit', minute:'2-digit' })}
                                  </span>
                                  {editingNoteId !== interaction.id && (
                                    <button 
                                      onClick={() => { setEditingNoteId(interaction.id); setEditingContent(interaction.notes); }} 
                                      className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-primary"
                                    >
                                      <Edit2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                 </div>
                               </div>
                               
                               {editingNoteId === interaction.id ? (
                                 <div className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                                   <textarea 
                                     autoFocus
                                     className="w-full border border-gray-300 rounded p-2 focus:ring-primary focus:border-primary resize-none text-sm"
                                     value={editingContent}
                                     onChange={e => setEditingContent(e.target.value)}
                                     rows={3}
                                   />
                                   <div className="flex gap-2 justify-end mt-2">
                                     <Button variant="outline" size="sm" onClick={() => setEditingNoteId(null)} className="h-8 px-2"><X className="h-4 w-4"/></Button>
                                     <Button variant="primary" size="sm" onClick={() => handleUpdateNote(interaction.id)} className="h-8 px-2"><Check className="h-4 w-4"/></Button>
                                   </div>
                                 </div>
                               ) : (
                                  <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{interaction.notes}</p>
                               )}
                             </div>
                           </motion.div>
                         ))}
                         </AnimatePresence>
                      </div>
                    )}
                  </div>

                  {/* Form Section */}
                  <div className="w-full lg:w-80 shrink-0 bg-white p-6 overflow-y-auto border-t lg:border-t-0 lg:border-l border-gray-100 shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.02)]">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-5 flex items-center gap-2">
                      <PlusCircle className="h-4 w-4" /> Registrar 
                    </h3>
                    
                    <form onSubmit={handleSaveNote} className="space-y-5">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600 block">Tipo de Interacción</label>
                        <select 
                          className="w-full border border-gray-300 rounded-md shadow-sm p-2 text-sm focus:ring-primary focus:border-primary transition-colors"
                          value={noteForm.type}
                          onChange={e => setNoteForm({...noteForm, type: e.target.value as any})}
                        >
                          <option value="CALL">Llamada telefónica</option>
                          <option value="MEETING">Reunión / Videollamada</option>
                          <option value="CLOSE">Post-Cierre / Acuerdo</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-600 block">Notas de la conversación</label>
                        <textarea 
                          required
                          placeholder="Ej. El cliente se mostró interesado..."
                          className="w-full border border-gray-300 rounded-md shadow-sm p-2.5 text-sm h-32 focus:ring-primary focus:border-primary transition-colors resize-none mb-1"
                          value={noteForm.notes}
                          onChange={e => setNoteForm({...noteForm, notes: e.target.value})}
                        />
                      </div>

                      <Button type="submit" className="w-full" disabled={isSaving || !noteForm.notes}>
                        {isSaving ? 'Guardando...' : 'Guardar Interacción'}
                      </Button>
                    </form>
                  </div>
                </div>

              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      )}
    </div>
  );
}

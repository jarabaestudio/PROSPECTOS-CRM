import React, { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ScoredProspect } from '../lib/scoring';
import { Badge } from './ui/Badge';
import { Clock, Phone, Building } from 'lucide-react';

// Tipos de columnas
export const KANBAN_STAGES = [
  { id: 'Nuevo', title: 'Nuevo Lead' },
  { id: 'Contactado', title: 'Contactado' },
  { id: 'Interesado', title: 'Interesado' },
  { id: 'Propuesta', title: 'Propuesta Enviada' },
  { id: 'Cierre', title: 'Cierre Ganado' },
];

interface KanbanBoardProps {
  prospects: ScoredProspect[];
  onProspectMove: (prospectId: string, newStage: string) => void;
  onProspectClick: (prospect: ScoredProspect) => void;
}

export function KanbanBoard({ prospects, onProspectMove, onProspectClick }: KanbanBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;

    if (!over) return;

    const activeId = active.id;
    const overId = over.id;
    
    // Si soltamos sobre un contenedor (columna) o sobre otro item
    const activeProspect = prospects.find(p => p.id === activeId);
    if (!activeProspect) return;

    // Determinamos la etapa de destino
    let destinationStage = '';
    
    if (KANBAN_STAGES.some(stage => stage.id === overId)) {
      // Soltado directamente en la columna
      destinationStage = overId as string;
    } else {
      // Soltado sobre otro elemento, tomamos su stage
      const overProspect = prospects.find(p => p.id === overId);
      if (overProspect) {
        destinationStage = overProspect.pipeline_stage || 'Nuevo';
      }
    }

    if (destinationStage && (activeProspect.pipeline_stage || 'Nuevo') !== destinationStage) {
      onProspectMove(activeId as string, destinationStage);
    }
  };

  const activeProspect = prospects.find(p => p.id === activeId);

  return (
    <div className="flex gap-6 overflow-x-auto pb-4 min-h-[600px] items-start">
      <DndContext 
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        {KANBAN_STAGES.map(stage => {
          const columnProspects = prospects.filter(p => (p.pipeline_stage || 'Nuevo') === stage.id);
          return (
            <KanbanColumn 
              key={stage.id}
              id={stage.id}
              title={stage.title}
              prospects={columnProspects}
              onProspectClick={onProspectClick}
            />
          );
        })}

        <DragOverlay>
          {activeProspect ? (
            <KanbanCard prospect={activeProspect} isDragging />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

// ----------------------------------------
// Componente de Columna
// ----------------------------------------

import { useDroppable } from '@dnd-kit/core';

function KanbanColumn({ id, title, prospects, onProspectClick }: { id: string, title: string, prospects: ScoredProspect[], onProspectClick: (p: ScoredProspect) => void }) {
  const { setNodeRef } = useDroppable({
    id: id,
  });

  return (
    <div className="flex-shrink-0 w-[300px] flex flex-col bg-gray-50 rounded-xl border border-gray-200">
      <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-100/50 rounded-t-xl">
        <h3 className="font-bold text-gray-700 text-sm uppercase">{title}</h3>
        <span className="bg-gray-200 text-gray-600 text-xs font-bold px-2 py-0.5 rounded-full">
          {prospects.length}
        </span>
      </div>
      
      <div ref={setNodeRef} className="flex-1 p-3 min-h-[150px] flex flex-col gap-3">
        <SortableContext 
          items={prospects.map(p => p.id)}
          strategy={verticalListSortingStrategy}
        >
          {prospects.map(prospect => (
            <SortableKanbanCard 
              key={prospect.id} 
              prospect={prospect} 
              onClick={() => onProspectClick(prospect)} 
            />
          ))}
        </SortableContext>
        {prospects.length === 0 && (
          <div className="flex-1 border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center">
            <span className="text-gray-400 text-xs text-center px-4">Arrastra aquí</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------
// Componentes de Tarjeta Sortable
// ----------------------------------------

function SortableKanbanCard({ prospect, onClick }: { prospect: ScoredProspect, onClick?: () => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: prospect.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`touch-none cursor-grab active:cursor-grabbing ${isDragging ? 'z-50' : ''}`}
    >
      <KanbanCard prospect={prospect} onClick={onClick} />
    </div>
  );
}

function KanbanCard({ prospect, isDragging, onClick }: { prospect: ScoredProspect, isDragging?: boolean, onClick?: () => void }) {
  const getBadgeVariant = (tier: string) => {
    switch(tier) {
      case 'Tier A': return 'tierA';
      case 'Tier B': return 'tierB';
      case 'Tier C': return 'tierC';
      default: return 'default';
    }
  };

  const hasInteractions = prospect.interactions && prospect.interactions.length > 0;
  
  return (
    <div 
      onClick={onClick}
      className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 transition-shadow hover:shadow-md ${isDragging ? 'shadow-lg rotate-2' : ''}`}
    >
      <div className="flex justify-between items-start mb-2">
        <Badge variant={getBadgeVariant(prospect.tier)} className="text-[10px] px-1.5 py-0">
          {prospect.tier} ({prospect.score})
        </Badge>
        {prospect.proposalUrl && (
          <span className="text-[10px] bg-blue-50 text-blue-600 font-bold px-1.5 py-0.5 rounded border border-blue-100">
            PROPUESTA
          </span>
        )}
      </div>
      
      <h4 className="font-bold text-sm text-gray-900 leading-tight mb-2 truncate" title={prospect.name}>
        {prospect.name}
      </h4>
      
      <div className="flex flex-col gap-1.5 mt-3">
        {prospect.phone && (
          <div className="flex items-center text-xs text-gray-500">
            <Phone className="h-3 w-3 mr-1.5" />
            <span className="truncate">{prospect.phone}</span>
          </div>
        )}
        
        {hasInteractions && (
          <div className="flex items-center text-xs text-gray-400 mt-1 pt-2 border-t border-gray-100">
            <Clock className="h-3 w-3 mr-1.5" />
            <span className="truncate" title={prospect.interactions?.[prospect.interactions.length-1].notes}>
              {new Date(prospect.interactions?.[prospect.interactions.length-1].timestamp).toLocaleDateString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

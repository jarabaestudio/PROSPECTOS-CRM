import { useState } from "react";
import { ProspectsDataGrid } from "../components/ProspectsDataGrid";
import { Star, Users } from "lucide-react";

export function Prospectos() {
  const [activeView, setActiveView] = useState<'todos' | 'favoritos'>('todos');

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Prospectos</h1>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-bold uppercase tracking-wider">Filtros</span>
              <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-bold uppercase tracking-wider">Orden: Score Mayor</span>
            </div>
        </div>
        <p className="text-sm text-gray-500">Últimos prospectos identificados en la ingesta, ordenados y clasificados por score de oportunidad.</p>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit">
        <button
          onClick={() => setActiveView('todos')}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold transition-all ${
            activeView === 'todos'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Users className="h-4 w-4" />
          Todos
        </button>
        <button
          onClick={() => setActiveView('favoritos')}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold transition-all ${
            activeView === 'favoritos'
              ? 'bg-white text-amber-600 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Star className={`h-4 w-4 ${activeView === 'favoritos' ? 'fill-amber-400 text-amber-400' : ''}`} />
          Favoritos
        </button>
      </div>
      
      <ProspectsDataGrid favoritesOnly={activeView === 'favoritos'} />
    </div>
  );
}

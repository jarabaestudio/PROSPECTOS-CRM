import React, { useState, useEffect, useMemo } from 'react';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Skeleton } from './ui/Skeleton';
import { ScoredProspect } from '../lib/scoring';
import { Check, X, Star, MoreVertical, Filter, Heart } from 'lucide-react';
import { ProspectDetailModal } from './ProspectDetailModal';
import { supabase } from '../lib/supabase';

export function ProspectsDataGrid({ filterStatus, favoritesOnly }: { filterStatus?: string; favoritesOnly?: boolean }) {
  const [isLoading, setIsLoading] = useState(true);
  const [allProspects, setAllProspects] = useState<ScoredProspect[]>([]);
  const [selectedProspect, setSelectedProspect] = useState<ScoredProspect | null>(null);
  
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterTier, setFilterTier] = useState<string>('ALL');

  useEffect(() => {
    async function fetchProspects() {
      setIsLoading(true);
      try {
        let query = supabase
          .from('businesses')
          .select('*')
          .order('score', { ascending: false });

        if (favoritesOnly) {
          query = query.eq('is_favorite', true);
        }

        const { data, error } = await query;

        if (error) {
          console.error("Error fetching prospects from Supabase:", error);
          return;
        }

        let mappedData: ScoredProspect[] = data.map(row => ({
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
          maps_url: row.maps_url,
          email: row.email || '',
          address: row.address || '',
          metadata: row.metadata || {},
          is_favorite: row.is_favorite || false,
          status: row.in_pipeline ? 'contacted' : 'pending'
        } as any));

        if (filterStatus) {
          mappedData = mappedData.filter(p => p.status === filterStatus);
        } else if (!favoritesOnly) {
          mappedData = mappedData.filter(p => p.status !== 'contacted' && p.status !== 'closed');
        }

        setAllProspects(mappedData);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchProspects();
  }, [filterStatus, favoritesOnly]);

  const toggleFavorite = async (e: React.MouseEvent, prospect: ScoredProspect) => {
    e.stopPropagation();
    const newVal = !(prospect as any).is_favorite;
    
    // Optimistic update
    setAllProspects(prev => prev.map(p => 
      p.id === prospect.id ? { ...p, is_favorite: newVal } as any : p
    ));

    const { error } = await supabase
      .from('businesses')
      .update({ is_favorite: newVal })
      .eq('id', prospect.id);

    if (error) {
      console.error('Error toggling favorite:', error);
      // Revert on error
      setAllProspects(prev => prev.map(p => 
        p.id === prospect.id ? { ...p, is_favorite: !newVal } as any : p
      ));
    }

    // If we're in favorites view and unfavoriting, remove from list
    if (favoritesOnly && !newVal) {
      setAllProspects(prev => prev.filter(p => p.id !== prospect.id));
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

  const getWebStatus = (website_type: string | undefined, website: string | null) => {
    if (!website || website_type === 'Sin web') return { label: "Sin Web", isGood: false };
    if (website.includes("instagram.com") || website.includes("facebook.com") || website.includes("wa.me") || website_type === 'instagram.com') {
      return { label: "Solo RRSS", isGood: false };
    }
    return { label: "Con Web", isGood: true };
  };

  const coreCategories = [
    "Restaurante",
    "Cirujano plástico",
    "Ginecólogo",
    "Veterinario",
    "Clínica dental",
    "Oftalmólogo",
    "Spa",
    "Pediatra",
    "Médico"
  ];

  const filteredProspects = useMemo(() => {
    return allProspects.filter(p => {
      const matchCategory = filterCategory === 'ALL' || p.category === filterCategory;
      const matchTier = filterTier === 'ALL' || p.tier === filterTier;
      return matchCategory && matchTier;
    });
  }, [allProspects, filterCategory, filterTier]);

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-4 items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-primary" /> Filtros:
        </div>
        <select 
          className="border border-gray-300 bg-gray-50 rounded-md text-sm p-2 w-full sm:w-48 focus:ring-primary focus:border-primary transition-colors"
          value={filterTier}
          onChange={(e) => setFilterTier(e.target.value)}
        >
          <option value="ALL">Todos los Tiers</option>
          <option value="Tier A">Tier A (Prioridad Máxima)</option>
          <option value="Tier B">Tier B (Media)</option>
          <option value="Tier C">Tier C (Baja)</option>
        </select>
        
        <select 
          className="border border-gray-300 bg-gray-50 rounded-md text-sm p-2 w-full sm:w-64 focus:ring-primary focus:border-primary transition-colors"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          <option value="ALL">Todas las Categorías</option>
          {coreCategories.map((cat, idx) => (
            <option key={idx} value={cat}>{cat}</option>
          ))}
        </select>
        
        {(filterTier !== 'ALL' || filterCategory !== 'ALL') && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => { setFilterTier('ALL'); setFilterCategory('ALL'); }}
            className="text-xs text-gray-500 hover:text-red-600 w-full sm:w-auto"
          >
            Limpiar Filtros
          </Button>
        )}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm table-fixed">
            <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-200">
              <tr>
                <th className="px-2 py-3 font-semibold w-10 text-center">
                  <Heart className="h-3.5 w-3.5 mx-auto text-gray-400" />
                </th>
                <th className="px-3 py-3 font-semibold w-24">Score</th>
                <th className="px-3 py-3 font-semibold w-48">Nombre</th>
                <th className="px-3 py-3 font-semibold w-32">Categoría</th>
                <th className="px-3 py-3 font-semibold w-32">Teléfono</th>
                <th className="px-3 py-3 font-semibold text-center w-28">Web Status</th>
                <th className="px-3 py-3 font-semibold w-20">Rating</th>
                <th className="px-3 py-3 font-semibold text-right w-24">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="bg-white">
                    <td className="px-2 py-3"><Skeleton className="h-5 w-5 mx-auto rounded-full" /></td>
                    <td className="px-3 py-3"><Skeleton className="h-6 w-16" /></td>
                    <td className="px-3 py-3"><Skeleton className="h-4 w-32" /></td>
                    <td className="px-3 py-3"><Skeleton className="h-4 w-20" /></td>
                    <td className="px-3 py-3"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-3 py-3 flex justify-center"><Skeleton className="h-6 w-16" /></td>
                    <td className="px-3 py-3"><Skeleton className="h-4 w-12" /></td>
                    <td className="px-3 py-3 flex justify-end"><Skeleton className="h-8 w-20" /></td>
                  </tr>
                ))
              ) : filteredProspects.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-gray-500">
                    {favoritesOnly 
                      ? 'No tienes prospectos favoritos aún. Marca algunos con el ❤️ para verlos aquí.'
                      : 'No se encontraron prospectos con estos filtros.'
                    }
                  </td>
                </tr>
              ) : (
                filteredProspects.map((prospect) => {
                const webStatus = getWebStatus(prospect.website_type, prospect.website);
                const isFav = (prospect as any).is_favorite;
                return (
                  <tr key={prospect.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-2 py-3 text-center">
                      <button
                        onClick={(e) => toggleFavorite(e, prospect)}
                        className="p-1 rounded-full hover:bg-red-50 transition-colors group"
                        title={isFav ? 'Quitar de favoritos' : 'Agregar a favoritos'}
                      >
                        <Heart className={`h-4 w-4 transition-colors ${
                          isFav 
                            ? 'fill-red-500 text-red-500' 
                            : 'text-gray-300 group-hover:text-red-400'
                        }`} />
                      </button>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col gap-1 items-start">
                        <span className="font-bold text-gray-900">{prospect.score} pts</span>
                        <Badge variant={getBadgeVariant(prospect.tier)} className="text-[10px] px-1.5 py-0">{prospect.tier}</Badge>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-medium text-gray-900 truncate" title={prospect.name}>
                      {prospect.name}
                    </td>
                    <td className="px-3 py-3 text-gray-600 truncate" title={prospect.category || ''}>
                      {prospect.category || 'N/A'}
                    </td>
                    <td className="px-3 py-3 text-gray-600 truncate">
                      {prospect.phone ? (
                        <a href={`tel:${prospect.phone}`} className="hover:text-primary hover:underline">{prospect.phone}</a>
                      ) : 'N/A'}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {webStatus.isGood ? (
                        <div className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-green-50 text-green-700 text-[10px] font-medium border border-green-100">
                          <Check className="h-3 w-3" /> Optimizada
                        </div>
                      ) : (
                        <div className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-red-50 text-red-700 text-[10px] font-medium border border-red-100">
                          <X className="h-3 w-3" /> {webStatus.label}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-gray-600">
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        <span className="font-medium text-xs">{prospect.rating}</span>
                        <span className="text-[10px] text-gray-400">({prospect.reviewsCount})</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setSelectedProspect(prospect)}
                        className="hidden sm:inline-flex h-7 px-2 text-xs"
                      >
                        Ver Detalle
                      </Button>
                      <Button variant="ghost" size="icon" className="sm:hidden h-7 w-7" onClick={() => setSelectedProspect(prospect)}>
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>

      <ProspectDetailModal 
        prospect={selectedProspect} 
        isOpen={!!selectedProspect} 
        onClose={() => setSelectedProspect(null)} 
      />
    </div>
  );
}

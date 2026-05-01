import { useEffect, useState, useRef } from "react";
import gsap from "gsap";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/Card";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { Users, Target, FileCheck, Percent, ChevronDown, ChevronUp, Tag, DollarSign, Activity, Globe2, BarChart3, Clock } from "lucide-react";
import { supabase } from '../lib/supabase';
import { Badge } from "@/src/components/ui/Badge";

function inferCategory(name: string, existingCategory: string | null): string {
  if (existingCategory && existingCategory.trim() !== '') return existingCategory;
  const n = name.toLowerCase();
  if (n.includes('odont') || n.includes('dent')) return 'Odontología';
  if (n.includes('vet') || n.includes('mascota')) return 'Veterinaria';
  if (n.includes('pediatr')) return 'Pediatría';
  if (n.includes('médic') || n.includes('clínica') || n.includes('clinica')) return 'Medicina General';
  if (n.includes('spa') || n.includes('belleza') || n.includes('estétic') || n.includes('estetic')) return 'Spa y Belleza';
  if (n.includes('abogad') || n.includes('jurídic') || n.includes('legal')) return 'Legal';
  if (n.includes('restaurant') || n.includes('comida') || n.includes('café') || n.includes('cafe')) return 'Gastronomía';
  if (n.includes('taller') || n.includes('mecánic') || n.includes('mecanic') || n.includes('auto')) return 'Automotriz';
  return 'Otros Servicios';
}

export function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    tierA: 0,
    propuestas: 0,
    contactados: 0,
    pipelineValue: 0,
    tasaContacto: 0
  });
  
  const [categories, setCategories] = useState<{name: string, count: number, noWeb: number}[]>([]);
  const [tierBreakdown, setTierBreakdown] = useState<Record<string, number>>({});
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [showCategories, setShowCategories] = useState(false);
  
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchStats() {
      setLoading(true);
      try {
        const { data: businesses, error: bizError } = await supabase
          .from('businesses')
          .select('business_name, category, tier, in_pipeline, website');
          
        if (bizError) throw bizError;

        const { data: proposals, error: propError } = await supabase
          .from('proposals')
          .select('setup_price, monthly_price');
          
        if (propError) throw propError;

        const { data: activity, error: actError } = await supabase
          .from('interactions')
          .select('*, businesses(business_name)')
          .order('created_at', { ascending: false })
          .limit(5);

        if (actError) throw actError;

        let total = 0;
        let tierA = 0;
        let contactados = 0;
        const catCount: Record<string, { total: number, noWeb: number }> = {};
        const tiers: Record<string, number> = { "Tier A": 0, "Tier B": 0, "Tier C": 0, "No Elegible": 0 };
        
        const { getAppSettings } = await import('../lib/prospectsService');
        const { determinePaquete } = await import('../lib/proposalGenerator');
        const settings = await getAppSettings();

        let pipelineValue = 0;

        businesses.forEach(data => {
          total++;
          if (data.tier === 'Tier A') tierA++;
          if (data.in_pipeline) contactados++;
          
          if (data.tier) {
            tiers[data.tier] = (tiers[data.tier] || 0) + 1;
          }
          
          const cat = inferCategory(data.business_name || '', data.category);
          const hasWeb = data.website && data.website.trim() !== '' && !data.website.includes('instagram.com') && !data.website.includes('facebook.com');
          
          if (!catCount[cat]) catCount[cat] = { total: 0, noWeb: 0 };
          catCount[cat].total++;
          if (!hasWeb) catCount[cat].noWeb++;

          // Calculate Pipeline Value based on Prospect's tier and website
          const prospectMock = {
             score: data.tier === 'Tier A' ? 90 : data.tier === 'Tier B' ? 60 : 30,
             website: data.website
          } as any;
          
          const paqueteId = determinePaquete(prospectMock, settings.packages);
          const p = settings.packages[paqueteId];
          if (p) {
             pipelineValue += p.setupPrice + (p.monthlyPrice * 12);
          }
        });

        setStats({
          total,
          tierA,
          propuestas: proposals.length,
          contactados,
          pipelineValue,
          tasaContacto: total > 0 ? Math.round((contactados / total) * 100) : 0
        });
        
        setTierBreakdown(tiers);
        setRecentActivity(activity || []);
        
        const catArray = Object.entries(catCount)
          .map(([name, data]) => ({ name, count: data.total, noWeb: data.noWeb }))
          .sort((a, b) => b.noWeb - a.noWeb);
          
        setCategories(catArray);
      } catch (err) {
        console.error("Error fetching dashboard stats:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  useEffect(() => {
    if (!loading && gridRef.current) {
      gsap.fromTo(
        gsap.utils.toArray(".kpi-card", gridRef.current),
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: "power2.out" }
      );
    }
  }, [loading]);

  const KPIs = [
    { title: "Total Prospectos", value: stats.total.toString(), icon: Users, change: "En la base de datos" },
    { title: "Tasa de Contacto", value: `${stats.tasaContacto}%`, icon: Activity, change: `${stats.contactados} en pipeline` },
    { title: "Propuestas Generadas", value: stats.propuestas.toString(), icon: FileCheck, change: "Con agente IA" },
    { title: "Valor del Pipeline (1 Año)", value: `$${stats.pipelineValue.toLocaleString()}`, icon: DollarSign, change: "Proyectado" },
  ];

  const getTierColor = (tier: string) => {
    switch(tier) {
      case 'Tier A': return 'bg-green-500';
      case 'Tier B': return 'bg-blue-500';
      case 'Tier C': return 'bg-amber-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">El Radar</h1>
        <p className="text-sm text-gray-500">Métricas clave, desglose de oportunidades y actividad reciente de la agencia.</p>
      </div>

      <div ref={gridRef} className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <Card key={`skeleton-${i}`}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-4 rounded-full" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-2/3 mb-2" />
                  <Skeleton className="h-3 w-1/3" />
                </CardContent>
              </Card>
            ))
          : KPIs.map((kpi) => (
              <Card key={kpi.title} className="kpi-card opacity-0 hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">
                    {kpi.title}
                  </CardTitle>
                  <kpi.icon className="h-4 w-4 text-gray-400 flex-shrink-0" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900">{kpi.value}</div>
                  <p className="text-xs text-gray-500 mt-1">{kpi.change}</p>
                </CardContent>
              </Card>
            ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Distribución de Tiers */}
        <Card className="col-span-1 border border-gray-200">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-gray-500" /> Distribución de Tiers
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-full" /></div>
            ) : (
              <div className="space-y-4">
                {Object.entries(tierBreakdown).map(([tier, count]) => {
                  const percentage = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div key={tier} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-gray-700">{tier}</span>
                        <span className="text-gray-500">{count} ({percentage}%)</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div className={`${getTierColor(tier)} h-2 rounded-full`} style={{ width: `${percentage}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actividad Reciente */}
        <Card className="col-span-1 lg:col-span-2 border border-gray-200">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5 text-gray-500" /> Actividad Reciente
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
            ) : recentActivity.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No hay interacciones registradas aún.</div>
            ) : (
              <div className="space-y-4">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-4 p-3 rounded-lg border border-gray-100 bg-gray-50/50">
                    <div className="mt-0.5 bg-white p-2 border shadow-sm rounded-md text-xs font-bold text-gray-500 uppercase">
                      {activity.interaction_type}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {activity.businesses?.business_name || 'Prospecto Desconocido'}
                      </p>
                      <p className="text-xs text-gray-600 line-clamp-1 mt-0.5">{activity.notes}</p>
                      <p className="text-[10px] text-gray-400 mt-1">
                        {new Date(activity.created_at).toLocaleString('es-ES')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {!loading && categories.length > 0 && (
        <Card className="overflow-hidden border border-gray-200">
          <div 
            className="flex items-center justify-between p-6 cursor-pointer bg-white hover:bg-gray-50 transition-colors"
            onClick={() => setShowCategories(!showCategories)}
          >
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-indigo-50 rounded-lg">
                <Globe2 className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900">Oportunidades de Mercado: Top Categorías Sin Web</h3>
                <p className="text-sm text-gray-500">Prospectos que necesitan modernización urgente (sin sitio web o solo redes sociales)</p>
              </div>
            </div>
            {showCategories ? (
              <ChevronUp className="h-5 w-5 text-gray-400" />
            ) : (
              <ChevronDown className="h-5 w-5 text-gray-400" />
            )}
          </div>
          
          {showCategories && (
            <div className="border-t border-gray-100 bg-gray-50 p-6 animate-in slide-in-from-top-2 fade-in duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {categories.slice(0, 9).map((cat, idx) => {
                  const percentage = Math.round((cat.noWeb / cat.count) * 100);
                  return (
                    <div key={idx} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col space-y-2 hover:border-indigo-200 transition-colors">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-bold text-gray-800">{cat.name}</span>
                        <Badge variant={percentage > 80 ? 'tierA' : 'default'} className="text-[10px]">
                          {percentage}% sin web
                        </Badge>
                      </div>
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Total: {cat.count}</span>
                        <span className="font-medium text-red-600">{cat.noWeb} Oportunidades</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1">
                        <div className="bg-indigo-500 h-1.5 rounded-full" style={{ width: `${percentage}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export function ProposalViewer() {
  const { prospectId } = useParams<{ prospectId: string }>();
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProposal() {
      if (!prospectId) {
        setError("Enlace de propuesta inválido.");
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('proposals')
          .select('ai_content')
          .eq('business_id', prospectId)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();
        
        if (error) {
          throw error;
        }

        if (data && data.ai_content) {
          setHtmlContent(data.ai_content);
        } else {
          setError("Propuesta no encontrada para este prospecto.");
        }
      } catch (err) {
        console.error("Error al cargar la propuesta", err);
        setError("Propuesta no encontrada o error al cargarla.");
      } finally {
        setLoading(false);
      }
    }

    loadProposal();
  }, [prospectId]);

  if (loading) {
    return <div className="flex h-screen items-center justify-center bg-gray-50"><p className="text-gray-500">Cargando propuesta...</p></div>;
  }

  if (error) {
    return <div className="flex h-screen items-center justify-center bg-gray-50"><p className="text-red-500">{error}</p></div>;
  }

  return (
    <div className="w-full min-h-screen bg-white" dangerouslySetInnerHTML={{ __html: htmlContent || '' }} />
  );
}

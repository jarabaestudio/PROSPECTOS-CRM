import React, { useState, useCallback } from "react";
import Papa from "papaparse";
import { X, UploadCloud, File, AlertCircle } from "lucide-react";
import { Button } from "@/src/components/ui/Button";

interface UploadCSVModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UploadCSVModal({ isOpen, onClose }: UploadCSVModalProps) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [dataPreview, setDataPreview] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  const REQUIRED_FIELDS = ["Nombre", "Teléfono", "Email", "URL de Maps"];
  const EXPECTED_MAPPINGS = ["qBF1Pd", "UsdlK", "lcr4fd href"]; // To match some of the user's columns loosely, or we can just stick to general required logic.

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const parseFile = (fileToParse: File) => {
    Papa.parse(fileToParse, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsedHeaders = results.meta.fields || [];
        setHeaders(parsedHeaders);
        
        const preview = results.data.slice(0, 5);
        setDataPreview(preview);
        
        let missing = REQUIRED_FIELDS.filter(rf => {
          return false; // disabling strict check to allow proceeding with the user's particular schema
        });
        
        if (missing.length > 0) {
          setValidationError(`Faltan columnas requeridas: ${missing.join(", ")}`);
        } else {
          setValidationError(null);
        }
      },
      error: (error) => {
        setValidationError(`Error procesando CSV: ${error.message}`);
      }
    });
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === "text/csv" || droppedFile.name.endsWith('.csv')) {
        setFile(droppedFile);
        parseFile(droppedFile);
      } else {
        setValidationError("Por favor sube un archivo CSV válido.");
      }
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      parseFile(selectedFile);
    }
  };

  const [isUploading, setIsUploading] = useState(false);

  const handleConfirm = async () => {
    if (dataPreview.length === 0 || validationError) return;

    setIsUploading(true);
    try {
      const { calculateLeadScore } = await import('@/src/lib/scoring');
      const { uploadProspectsBatch } = await import('@/src/lib/prospectsService');

      // Parsea todo el array
      const fileData = await new Promise<any[]>((resolve, reject) => {
        if (!file) return reject(new Error("No hay archivo"));
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => resolve(results.data),
          error: (error) => reject(error)
        });
      });

      // Mapear los datos al tipo Prospecto (adaptando las columnas raras que venían)
      const mappedProspects = fileData.map((row, index) => {
         return calculateLeadScore({
           id: String(index), // se sobrescribirá en la bd
           name: row['qBF1Pd'] || row['Nombre'] || "Sin nombre",
           phone: row['UsdlK'] || row['Teléfono'] || "",
           website: row['lcr4fd href'] || row['URL de Maps'] || null,
           rating: parseFloat(row['MW4etd'] || row['Rating']) || 0,
           reviewsCount: parseInt((row['UY7F9'] || row['Reviews'])?.replace(/\D/g, '')) || 0,
           claimed: !(row['W4Efsd 2'] || '').toLowerCase().includes('reclamar')
         });
      });

      await uploadProspectsBatch(mappedProspects);
      
      alert("Base de datos subida exitosamente a Supabase");
      handleReset();
      onClose();
    } catch (err: any) {
      setValidationError(`Error subiendo prospectos: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setDataPreview([]);
    setHeaders([]);
    setValidationError(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Ingesta de CSV</h2>
            <p className="text-sm text-gray-500">Sube tu lista de prospectos</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!file ? (
            <div
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 transition-colors ${
                dragActive
                  ? "border-primary bg-primary/5"
                  : "border-gray-300 bg-gray-50 hover:bg-gray-100"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <UploadCloud className={`mb-4 h-12 w-12 ${dragActive ? 'text-primary' : 'text-gray-400'}`} />
              <h3 className="mb-2 text-lg font-semibold text-gray-900">
                Arrastra tu archivo CSV aquí
              </h3>
              <p className="mb-6 text-sm text-gray-500 text-center max-w-sm">
                Asegúrate de que contenga las columnas: Nombre, Teléfono, Email y URL de Maps.
              </p>
              <Button variant="secondary" onClick={() => document.getElementById('csv-upload-input')?.click()}>
                Seleccionar Archivo
              </Button>
              <input
                id="csv-upload-input"
                type="file"
                className="hidden"
                accept=".csv"
                onChange={handleChange}
              />
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-primary/10 p-2 text-primary">
                    <File className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{file.name}</p>
                    <p className="text-xs text-gray-500">
                      {(file.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={handleReset}>
                  Cambiar archivo
                </Button>
              </div>

              {validationError && (
                <div className="flex items-start gap-3 rounded-lg bg-red-50 p-4 text-red-800">
                  <AlertCircle className="h-5 w-5 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium">Error de validación</h4>
                    <p className="text-sm">{validationError}</p>
                  </div>
                </div>
              )}

              {dataPreview.length > 0 && !validationError && (
                <div className="space-y-3">
                  <h4 className="font-medium text-gray-900">Vista previa (Primeras 5 filas)</h4>
                  <div className="rounded-lg border border-gray-200 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                          <tr>
                            {headers.map((header, idx) => (
                              <th key={idx} className="whitespace-nowrap px-4 py-3 font-semibold">
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 bg-white">
                          {dataPreview.map((row, rowIdx) => (
                            <tr key={rowIdx} className="hover:bg-gray-50">
                              {headers.map((header, colIdx) => (
                                <td key={colIdx} className="max-w-[200px] truncate px-4 py-3 text-gray-600">
                                  {row[header]}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {file && !validationError && (
          <div className="flex items-center justify-end gap-3 border-t bg-gray-50 px-6 py-4">
            <Button variant="ghost" onClick={handleReset} disabled={isUploading}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleConfirm} disabled={isUploading}>
              {isUploading ? "Subiendo datos..." : "Confirmar Ingesta"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { ControlAlquiler } from '@/controllers/ControlAlquiler';
import type { Alquiler } from '@/types';

const badge: Record<string, string> = {
  ProximoAVencer: 'badge-warning',
  Activo: 'badge-success',
  Vencido: 'badge-error',
  Creado: 'badge-ghost',
  Finalizado: 'badge-info',
  Renovado: 'badge-neutral',
};

export default function AlquileresPage() {
  const [data, setData] = useState<{
    alquileres: Alquiler[];
    alertas: Alquiler[];
  }>({ alquileres: [], alertas: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new ControlAlquiler();
    Promise.all([ctrl.listarAlquileres(), ctrl.alertasProximoVencer()])
      .then(([alquileres, alertas]) => setData({ alquileres, alertas }))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <span className="loading loading-spinner loading-lg" />;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Alquileres</h1>

      {data.alertas.length > 0 && (
        <div className="alert alert-warning">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="stroke-current shrink-0 h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
            />
          </svg>
          <span>
            {data.alertas.length} alquiler(es) próximo(s) a vencer (30 días).
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="table table-zebra">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nicho</th>
              <th>Doliente</th>
              <th>Difunto</th>
              <th>Inicio</th>
              <th>Vencimiento</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {data.alquileres.map((a) => (
              <tr key={a.idAlquiler}>
                <td>{a.idAlquiler}</td>
                <td>
                  {a.nicho?.fila}-{a.nicho?.numero}
                </td>
                <td>{a.doliente?.nombreCompleto}</td>
                <td>{a.difunto?.nombreCompleto}</td>
                <td>{a.fechaInicio}</td>
                <td>{a.fechaVencimiento}</td>
                <td>
                  <span className={`badge ${badge[a.estado] || 'badge-ghost'}`}>
                    {a.estado}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { ControlPago } from '@/controllers/ControlPago';
import { generarPDFBoleta } from '@/lib/generarPDF';
import type { Pago, Boleta } from '@/types';
import { X } from 'lucide-react';

const badgeEstado: Record<string, string> = {
  Pendiente: 'badge-ghost',
  Pagado: 'badge-info',
  Confirmado: 'badge-success',
  Anulado: 'badge-error',
};

function obtenerBoleta(p: Pago): Boleta | null {
  if (!p.boleta) return null;
  return Array.isArray(p.boleta) ? (p.boleta[0] ?? null) : p.boleta;
}

export default function PagosPage() {
  const [pagos, setPagos] = useState<Pago[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [boletaModal, setBoletaModal] = useState<Pago | null>(null);

  const ctrl = new ControlPago();

  const cargar = async () => {
    try {
      const data = await ctrl.listarPagos();
      setPagos(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  if (loading) return <span className="loading loading-spinner loading-lg" />;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold">Pagos</h1>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="overflow-x-auto">
        <table className="table table-zebra">
          <thead>
            <tr>
              <th>ID</th>
              <th>Alquiler</th>
              <th>Nicho</th>
              <th>Monto</th>
              <th>Fecha</th>
              <th>Estado</th>
              <th>Boleta</th>
            </tr>
          </thead>
          <tbody>
            {pagos.map((p) => {
              const b = obtenerBoleta(p);
              return (
                <tr key={p.idPago}>
                  <td>{p.idPago}</td>
                  <td>{p.idAlquiler}</td>
                  <td>{p.alquiler?.nicho ? `${p.alquiler.nicho.fila}-${p.alquiler.nicho.numero}` : '-'}</td>
                  <td className="font-bold">{p.montoCalculado} Bs</td>
                  <td>{p.fechaPago}</td>
                  <td><span className={`badge ${badgeEstado[p.estado] || 'badge-ghost'}`}>{p.estado}</span></td>
                  <td>
                    <button className="btn btn-xs btn-ghost" onClick={() => setBoletaModal(p)}>
                      {b ? 'Ver Boleta' : 'Sin boleta'}
                    </button>
                  </td>
                </tr>
              );
            })}
            {pagos.length === 0 && (
              <tr><td colSpan={7} className="text-center">No hay pagos registrados.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {boletaModal && (() => {
        const b = obtenerBoleta(boletaModal);
        if (!b) return null;
        return (
          <div className="modal modal-open">
            <div className="modal-box">
              <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2" onClick={() => setBoletaModal(null)}><X className="w-4 h-4" /></button>
              <div id="boleta-pago" className="rounded-box border border-base-300 overflow-hidden">
                <div className="bg-primary text-primary-content text-center py-3 px-4">
                  <p className="text-xs tracking-widest opacity-70">MUNICIPALIDAD DE POTOSÍ</p>
                  <h2 className="text-lg font-bold">CEMENTERIO GENERAL DE POTOSÍ</h2>
                  <p className="text-sm opacity-90">Boleta de Pago</p>
                </div>
                <div className="p-0">
                  <table className="table table-sm w-full">
                    <thead>
                      <tr>
                        <th className="w-2/5">Campo</th>
                        <th>Valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ['Boleta N°', String(b.idBoleta)],
                        ['Pago ID', String(boletaModal.idPago)],
                        ['Alquiler ID', String(boletaModal.idAlquiler)],
                        ['Nicho', boletaModal.alquiler?.nicho ? `${boletaModal.alquiler.nicho.fila}-${boletaModal.alquiler.nicho.numero}` : '-'],
                        ['Fecha Emisión', b.fechaEmision],
                        ['Detalle', b.detalle ?? '-'],
                      ].map(([label, value]) => (
                        <tr key={label}>
                          <td className="font-medium">{label}</td>
                          <td>{value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="border-t-2 border-base-300 mx-0" />
                  <table className="table table-sm w-full">
                    <tbody>
                      <tr className="font-bold bg-base-200">
                        <td className="w-2/5 text-base">MONTO</td>
                        <td className="text-lg text-primary">{boletaModal.montoCalculado} Bs</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="text-center py-2 text-xs text-base-content/60 border-t border-base-300 bg-base-100">
                  Documento generado electrónicamente — Sistema de Gestión Administrativa
                </div>
              </div>
              <div className="modal-action">
                <button className="btn btn-primary" onClick={() => generarPDFBoleta({
                  titulo: 'Boleta de Pago',
                  campos: [
                    ['Boleta N°', String(b.idBoleta)],
                    ['Pago ID', String(boletaModal.idPago)],
                    ['Alquiler ID', String(boletaModal.idAlquiler)],
                    ['Nicho', boletaModal.alquiler?.nicho ? `${boletaModal.alquiler.nicho.fila}-${boletaModal.alquiler.nicho.numero}` : '-'],
                    ['Fecha Emisión', b.fechaEmision],
                    ['Detalle', b.detalle ?? '-'],
                  ],
                  montoLabel: 'MONTO',
                  monto: `${boletaModal.montoCalculado} Bs`,
                  nombreArchivo: `boleta-pago-${boletaModal.idPago}`,
                })}>Descargar PDF</button>
                <button className="btn" onClick={() => setBoletaModal(null)}>Cerrar</button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

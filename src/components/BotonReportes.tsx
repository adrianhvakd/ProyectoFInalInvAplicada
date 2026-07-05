'use client';

import { useState, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { ControlReportes, type ResumenPabellon, type PagoPeriodo, type ResumenMensual } from '@/controllers/ControlReportes';
import { generarPDFReporte } from '@/lib/generarPDF';
import { BarChart3, X } from 'lucide-react';

type ReporteData =
  | { tipo: 'resumen-pabellones'; data: ResumenPabellon[] }
  | { tipo: 'alquileres'; titulo: string; data: any[] }
  | { tipo: 'dolientes'; data: any[] }
  | { tipo: 'recaudacion'; data: PagoPeriodo[]; total: number }
  | { tipo: 'resumen-mensual'; data: ResumenMensual[] };

interface OpcionReporte {
  id: string;
  label: string;
  ejecutar: () => Promise<ReporteData>;
}

export default function BotonReportes() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [reporte, setReporte] = useState<ReporteData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalFechas, setModalFechas] = useState(false);
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const ctrl = new ControlReportes();

  const opciones = obtenerOpciones(pathname, ctrl);

  const cerrarReporte = useCallback(() => {
    setReporte(null);
  }, []);

  const ejecutarRecaudacion = useCallback(async () => {
    if (!fechaDesde || !fechaHasta) return;
    setModalFechas(false);
    setLoading(true);
    try {
      const data = await ctrl.recaudacionPorPeriodo(fechaDesde, fechaHasta);
      const total = data.reduce((s, p) => s + Number(p.montoCalculado), 0);
      setReporte({ tipo: 'recaudacion', data, total });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [fechaDesde, fechaHasta, ctrl]);

  return (
    <>
      <button
        className="btn btn-circle btn-lg btn-primary fixed bottom-4 right-4 shadow-xl z-50 no-print"
        onClick={() => setOpen(!open)}
        title="Reportes"
      >
        <BarChart3 className="w-6 h-6" />
      </button>

      {open && (
        <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 no-print">
          <div className="card bg-base-100 shadow-xl p-2 min-w-48">
            {opciones.length === 0 ? (
              <p className="text-xs opacity-60 p-2">Sin reportes para esta sección</p>
            ) : (
              opciones.map((op) => (
                <button
                  key={op.id}
                  className="btn btn-sm btn-ghost justify-start"
                  disabled={loading}
                  onClick={async () => {
                    setOpen(false);
                    if (op.id === 'recaudacion-periodo') {
                      setModalFechas(true);
                      return;
                    }
                    setLoading(true);
                    try {
                      const data = await op.ejecutar();
                      setReporte(data);
                    } catch (e: any) {
                      setError(e.message);
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  {op.label}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="modal modal-open">
          <div className="modal-box">
            <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2" onClick={() => setError(null)}><X className="w-4 h-4" /></button>
            <h3 className="font-bold text-lg mb-4">Error</h3>
            <div className="alert alert-error">{error}</div>
            <div className="modal-action">
              <button className="btn" onClick={() => setError(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {modalFechas && (
        <div className="modal modal-open">
          <div className="modal-box">
            <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2" onClick={() => setModalFechas(false)}><X className="w-4 h-4" /></button>
            <h3 className="font-bold text-lg mb-4">Recaudación por período</h3>
            <div className="flex flex-col gap-3">
              <label className="form-control">
                <span className="label-text">Fecha inicial</span>
                <input type="date" className="input input-bordered" value={fechaDesde} onChange={(e) => setFechaDesde(e.target.value)} />
              </label>
              <label className="form-control">
                <span className="label-text">Fecha final</span>
                <input type="date" className="input input-bordered" value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} />
              </label>
            </div>
            <div className="modal-action">
              <button className="btn btn-primary" disabled={!fechaDesde || !fechaHasta} onClick={ejecutarRecaudacion}>Generar reporte</button>
              <button className="btn" onClick={() => setModalFechas(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {reporte && (
        <div className="modal modal-open">
          <div className="modal-box max-w-3xl">
            <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2" onClick={cerrarReporte}><X className="w-4 h-4" /></button>
            <h3 className="font-bold text-lg mb-4">Reporte</h3>
            <div id="reporte-contenido" className="overflow-x-auto">
              {renderReporte(reporte)}
            </div>
            <div className="modal-action">
              <button className="btn btn-primary" onClick={() => {
                if (reporte) generarPDFReporte({
                  tipo: reporte.tipo,
                  data: reporte.data,
                  titulo: reporte.tipo === 'alquileres' ? (reporte as any).titulo : undefined,
                  total: reporte.tipo === 'recaudacion' ? (reporte as any).total : undefined,
                });
              }}>
                Descargar PDF
              </button>
              <button className="btn" onClick={cerrarReporte}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function renderReporte(d: ReporteData): React.ReactNode {
  if (d.tipo === 'resumen-pabellones') {
    const r = d as Extract<ReporteData, { tipo: 'resumen-pabellones' }>;
    return (
      <table className="table table-sm table-zebra">
        <thead>
          <tr>
            <th>Pabellón</th>
            <th>Disponible</th>
            <th>Ocupado</th>
            <th>Vencido</th>
            <th>Mantenimiento</th>
            <th>Asignado</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {r.data.map((p) => (
            <tr key={p.idPabellon}>
              <td>{p.nombre}</td>
              <td className="text-success font-bold">{p.disponibles}</td>
              <td className="text-error font-bold">{p.ocupados}</td>
              <td className="text-warning font-bold">{p.vencidos}</td>
              <td>{p.mantenimiento}</td>
              <td>{p.asignados}</td>
              <td className="font-bold">{p.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (d.tipo === 'alquileres') {
    const r = d as Extract<ReporteData, { tipo: 'alquileres' }>;
    return (
      <table className="table table-sm table-zebra">
        <thead>
          <tr><th>ID</th><th>Nicho</th><th>Doliente</th><th>Inicio</th><th>Vencimiento</th><th>Estado</th></tr>
        </thead>
        <tbody>
          {r.data.map((a: any) => (
            <tr key={a.idAlquiler || a.idDoliente}>
              <td>{a.idAlquiler ?? '-'}</td>
              <td>{a.nicho ? `${a.nicho.fila}-${a.nicho.numero}` : a.fila ? `${a.fila}-${a.numero}` : '-'}</td>
              <td>{a.doliente?.nombreCompleto || a.nombreCompleto || '-'}</td>
              <td>{a.fechaInicio ?? '-'}</td>
              <td>{a.fechaVencimiento ?? '-'}</td>
              <td>{a.estado ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (d.tipo === 'dolientes') {
    const r = d as Extract<ReporteData, { tipo: 'dolientes' }>;
    return (
      <table className="table table-sm table-zebra">
        <thead>
          <tr><th>ID</th><th>Nombre Completo</th><th>CI</th><th>Teléfono</th><th>Dirección</th></tr>
        </thead>
        <tbody>
          {r.data.map((d: any) => (
            <tr key={d.idDoliente}>
              <td>{d.idDoliente}</td>
              <td>{d.nombreCompleto}</td>
              <td>{d.ci}</td>
              <td>{d.telefono}</td>
              <td>{d.direccion ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (d.tipo === 'recaudacion') {
    const r = d as Extract<ReporteData, { tipo: 'recaudacion' }>;
    return (
      <div>
        <table className="table table-sm table-zebra">
          <thead>
            <tr><th>ID</th><th>Alquiler</th><th>Monto</th><th>Fecha</th><th>Estado</th></tr>
          </thead>
          <tbody>
            {r.data.map((p) => (
              <tr key={p.idPago}>
                <td>{p.idPago}</td>
                <td>{p.idAlquiler}</td>
                <td className="font-bold">{Number(p.montoCalculado).toFixed(2)} Bs</td>
                <td>{p.fechaPago}</td>
                <td>{p.estado}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-right font-bold mt-2 text-lg">Total: {r.total.toFixed(2)} Bs</p>
      </div>
    );
  }

  if (d.tipo === 'resumen-mensual') {
    const r = d as Extract<ReporteData, { tipo: 'resumen-mensual' }>;
    return (
      <table className="table table-sm table-zebra">
        <thead>
          <tr><th>Mes</th><th>Cantidad</th><th>Total</th></tr>
        </thead>
        <tbody>
          {r.data.map((m) => (
            <tr key={m.mes}>
              <td>{m.mes}</td>
              <td>{m.cantidad}</td>
              <td className="font-bold">{m.total.toFixed(2)} Bs</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return <p>Tipo de reporte desconocido</p>;
}

function obtenerOpciones(
  pathname: string,
  ctrl: ControlReportes,
): OpcionReporte[] {
  if (pathname.startsWith('/pabellones')) {
    return [
      {
        id: 'resumen-pabellones',
        label: 'Nichos por estado (todos los pabellones)',
        ejecutar: async () => ({ tipo: 'resumen-pabellones', data: await ctrl.resumenPabellones() }),
      },
    ];
  }

  if (pathname.startsWith('/alquileres')) {
    return [
      {
        id: 'alquileres-proximos',
        label: 'Próximos a vencer (≤30 días)',
        ejecutar: async () => ({ tipo: 'alquileres', titulo: 'Próximos a vencer', data: await ctrl.alquileresFiltrados('ProximoAVencer') }),
      },
      {
        id: 'alquileres-activos',
        label: 'Alquileres Activos',
        ejecutar: async () => ({ tipo: 'alquileres', titulo: 'Activos', data: await ctrl.alquileresFiltrados('Activo') }),
      },
      {
        id: 'alquileres-vencidos',
        label: 'Alquileres Vencidos',
        ejecutar: async () => ({ tipo: 'alquileres', titulo: 'Vencidos', data: await ctrl.alquileresFiltrados('Vencido') }),
      },
    ];
  }

  if (pathname.startsWith('/dolientes')) {
    return [
      {
        id: 'dolientes-todos',
        label: 'Listado completo de dolientes',
        ejecutar: async () => {
          const ctrlD = await import('@/controllers/ControlDoliente');
          const data = await new ctrlD.ControlDoliente().listar();
          return { tipo: 'dolientes' as const, data };
        },
      },
    ];
  }

  if (pathname.startsWith('/pagos')) {
    return [
      {
        id: 'recaudacion-periodo',
        label: 'Recaudación por período',
        ejecutar: async () => ({ tipo: 'resumen-mensual', data: [] }),
      },
      {
        id: 'resumen-mensual',
        label: 'Resumen mensual',
        ejecutar: async () => ({ tipo: 'resumen-mensual', data: await ctrl.resumenMensual() }),
      },
    ];
  }

  return [];
}

'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { ControlPabellon } from '@/controllers/ControlPabellon';
import { ControlNicho } from '@/controllers/ControlNicho';
import { ControlAlquiler } from '@/controllers/ControlAlquiler';
import { ControlDoliente } from '@/controllers/ControlDoliente';
import { ControlPago } from '@/controllers/ControlPago';
import { CalculadoraCosto } from '@/controllers/CalculadoraCosto';
import { generarPDFBoleta } from '@/lib/generarPDF';
import type { Pabellon, Nicho, Doliente, Difunto, Alquiler, Pago, Boleta } from '@/types';

type Paso = 1 | 2 | 3 | 4 | 5;

const COLOR_NICHO: Record<string, string> = {
  Disponible: 'btn-success',
  Ocupado: 'btn-error',
  Vencido: 'btn-warning',
  Asignado: 'btn-info',
  Mantenimiento: 'btn-neutral',
};

const BADGE_NICHO: Record<string, string> = {
  Disponible: 'badge-success',
  Ocupado: 'badge-error',
  Vencido: 'badge-warning',
  Asignado: 'badge-info',
  Mantenimiento: 'badge-neutral',
};

const PASOS = ['Nicho', 'Doliente', 'Difunto', 'Pago', 'Boleta'];
const FILAS = ['A','B','C','D','E','F','G','H','I'];

export default function PabellonDetallePage() {
  const { id } = useParams<{ id: string }>();
  const idPabellon = parseInt(id, 10);

  const [pabellon, setPabellon] = useState<Pabellon | null>(null);
  const [nichos, setNichos] = useState<Nicho[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [paso, setPaso] = useState<Paso>(1);
  const [selectedNicho, setSelectedNicho] = useState<Nicho | null>(null);
  const [doliente, setDoliente] = useState<Doliente | null>(null);
  const [difunto, setDifunto] = useState<Difunto | null>(null);
  const [resultado, setResultado] = useState<{ alquiler: Alquiler; pago: Pago; boleta: Boleta } | null>(null);

  const [ciBusqueda, setCiBusqueda] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [dolienteForm, setDolienteForm] = useState({ nombreCompleto: '', ci: '', telefono: '', direccion: '' });
  const [difuntoForm, setDifuntoForm] = useState({ nombreCompleto: '', ci: '', fechaFallecimiento: '' });
  const [saving, setSaving] = useState(false);

  const [actionNicho, setActionNicho] = useState<Nicho | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);

  const [genModalOpen, setGenModalOpen] = useState(false);
  const [genColumna, setGenColumna] = useState(1);
  const [genSaving, setGenSaving] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [wizardError, setWizardError] = useState<string | null>(null);

  const ctrlNicho = new ControlNicho();
  const ctrlPabellon = new ControlPabellon();
  const ctrlAlquiler = new ControlAlquiler();
  const ctrlDoliente = new ControlDoliente();
  const ctrlPago = new ControlPago();

  const cargarNichos = async () => {
    await ctrlNicho.detectarVencimiento();
    const ns = await ctrlNicho.listarPorIdPabellon(idPabellon);
    setNichos(ns);
  };

  useEffect(() => {
    const init = async () => {
      try {
        const p = await ctrlPabellon.obtenerPorId(idPabellon);
        if (!p) { setError('Pabellón no encontrado'); return; }
        setPabellon(p);
        await cargarNichos();
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [idPabellon]);

  const costo = selectedNicho ? CalculadoraCosto.calcular(selectedNicho.fila) : 0;

  const iniciarAlquiler = (nicho: Nicho) => {
    setActionNicho(null);
    setSelectedNicho(nicho);
    setPaso(1);
    setResultado(null);
    setDoliente(null);
    setDifunto(null);
    setCiBusqueda('');
    setDolienteForm({ nombreCompleto: '', ci: '', telefono: '', direccion: '' });
    setDifuntoForm({ nombreCompleto: '', ci: '', fechaFallecimiento: '' });
    setWizardError(null);
    setWizardOpen(true);
  };

  const cambiarEstadoNicho = async (nuevoEstado: 'Disponible' | 'Mantenimiento') => {
    if (!actionNicho) return;
    setCambiandoEstado(true);
    try {
      await ctrlNicho.actualizarEstado(actionNicho.idNicho, nuevoEstado);
      setActionNicho(null);
      await cargarNichos();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCambiandoEstado(false);
    }
  };

  const cerrarWizard = () => {
    setWizardOpen(false);
    setSelectedNicho(null);
  };

  const buscarDoliente = async () => {
    if (!ciBusqueda.trim()) return;
    setBuscando(true);
    try {
      const res = await ctrlDoliente.buscarPorCI(ciBusqueda.trim());
      if (res.encontrado && res.doliente) {
        setDoliente(res.doliente);
      } else {
        setDolienteForm({ ...dolienteForm, ci: ciBusqueda.trim() });
        setDoliente(null);
      }
    } catch (e: any) {
      setWizardError(e.message);
    } finally {
      setBuscando(false);
    }
  };

  const guardarDoliente = async () => {
    setSaving(true);
    setWizardError(null);
    try {
      const d = await ctrlDoliente.crearDoliente(dolienteForm);
      setDoliente(d);
    } catch (e: any) {
      setWizardError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const guardarDifunto = async () => {
    if (!doliente) return;
    setSaving(true);
    setWizardError(null);
    try {
      const d = await ctrlDoliente.crearDifunto({ ...difuntoForm, idDoliente: doliente.idDoliente });
      setDifunto(d);
      setPaso(4);
    } catch (e: any) {
      setWizardError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmarPago = async () => {
    if (!selectedNicho || !doliente || !difunto) return;
    setSaving(true);
    setWizardError(null);
    try {
      const fechaInicio = new Date().toISOString().split('T')[0];
      const fin = new Date();
      fin.setFullYear(fin.getFullYear() + 5);
      const fechaVencimiento = fin.toISOString().split('T')[0];

      const alquiler = await ctrlAlquiler.registrar({
        idNicho: selectedNicho.idNicho,
        idDoliente: doliente.idDoliente,
        idDifunto: difunto.idDifunto,
        fechaInicio,
        fechaVencimiento,
      });

      await ctrlAlquiler.actualizarEstadoAlquiler(alquiler.idAlquiler, 'Activo');

      const { pago, boleta } = await ctrlPago.guardarPago({
        idAlquiler: alquiler.idAlquiler,
        fechaPago: fechaInicio,
      });

      await ctrlPago.confirmarPago(pago.idPago);
      await ctrlNicho.actualizarEstado(selectedNicho.idNicho, 'Ocupado');

      setResultado({ alquiler, pago, boleta });
      setPaso(5);
    } catch (e: any) {
      setWizardError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const generarNichos = async () => {
    setGenError(null);
    if (genColumna < 1 || genColumna > 12) {
      setGenError('La columna debe estar entre 1 y 12.');
      return;
    }
    const existentes = new Set(nichos.filter(n => n.numero === genColumna).map(n => n.fila));
    if (existentes.size >= FILAS.length) {
      setGenError(`La columna ${genColumna} ya tiene todos los nichos (A-I).`);
      return;
    }
    setGenSaving(true);
    try {
      for (const fila of FILAS) {
        if (existentes.has(fila)) continue;
        await ctrlNicho.crearNicho({ idPabellon, fila, numero: genColumna });
      }
      await cargarNichos();
      setGenModalOpen(false);
    } catch (e: any) {
      setGenError(e.message);
    } finally {
      setGenSaving(false);
    }
  };

  if (loading) return <span className="loading loading-spinner loading-lg" />;
  if (!pabellon) return <div className="alert alert-error">Pabellón no encontrado</div>;

  const maxCol = Math.max(0, ...nichos.map(n => n.numero));
  const columnas = Array.from({ length: maxCol }, (_, i) => i + 1);
  const lookup = new Map(nichos.map(n => [`${n.fila}-${n.numero}`, n]));

  const totalNichos = nichos.length;
  const disponibles = nichos.filter(n => n.estado === 'Disponible').length;
  const ocupados = nichos.filter(n => n.estado === 'Ocupado').length;
  const vencidos = nichos.filter(n => n.estado === 'Vencido').length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <a href="/pabellones" className="btn btn-ghost btn-sm">← Volver</a>
          <div>
            <h1 className="text-2xl font-bold">{pabellon.nombre}</h1>
            {pabellon.ubicacion && <p className="text-sm opacity-70">{pabellon.ubicacion}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-accent" onClick={() => setGenModalOpen(true)}>
            + Generar Nichos
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {nichos.length === 0 && (
        <div className="alert alert-info">Este pabellón no tiene nichos. Use &quot;Generar Nichos&quot; para crearlos.</div>
      )}

      <div className="overflow-x-auto">
        <table className="table table-zebra table-xs">
          <thead>
            <tr>
              <th className="text-center w-8"></th>
              {columnas.map(col => (
                <th key={col} className="text-center w-12">{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FILAS.map(fila => (
              <tr key={fila}>
                <th className="text-center">{fila}</th>
                {columnas.map(col => {
                  const n = lookup.get(`${fila}-${col}`);
                  return (
                    <td key={`${fila}-${col}`} className="text-center p-0.5">
                      {n ? (
                        <button
                          className={`btn btn-xs w-11 h-9 min-h-0 ${COLOR_NICHO[n.estado] || 'btn-ghost'}`}
                          onClick={() => setActionNicho(n)}
                        >
                          {col}
                        </button>
                      ) : (
                        <div className="w-11 h-9"></div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-4 text-xs items-center">
        <span className="badge badge-success">Disponible ({disponibles})</span>
        <span className="badge badge-error">Ocupado ({ocupados})</span>
        <span className="badge badge-warning">Vencido ({vencidos})</span>
        <span className="badge badge-info">Asignado</span>
        <span className="badge badge-neutral">Mantenimiento</span>
        <span className="text-xs opacity-60">Total: {totalNichos} nichos</span>
        <span className="text-xs opacity-60 ml-auto">Click en un nicho para ver acciones</span>
      </div>

      {actionNicho && (
        <div className="modal modal-open">
          <div className="modal-box max-w-sm">
            <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2" onClick={() => setActionNicho(null)}>✕</button>
            <h3 className="font-bold text-lg mb-2">Nicho {actionNicho.fila}-{actionNicho.numero}</h3>
            <p className="mb-4">
              Estado:{' '}
              <span className={`badge ${BADGE_NICHO[actionNicho.estado] || 'badge-ghost'}`}>
                {actionNicho.estado}
              </span>
            </p>
            <div className="flex flex-col gap-2">
              {actionNicho.estado === 'Disponible' && (
                <>
                  <button className="btn btn-success" onClick={() => iniciarAlquiler(actionNicho)}>
                    Iniciar Alquiler
                  </button>
                  <button className="btn btn-neutral" disabled={cambiandoEstado} onClick={() => cambiarEstadoNicho('Mantenimiento')}>
                    {cambiandoEstado ? <span className="loading loading-spinner" /> : 'Cambiar a Mantenimiento'}
                  </button>
                </>
              )}
              {actionNicho.estado === 'Mantenimiento' && (
                <button className="btn btn-success" disabled={cambiandoEstado} onClick={() => cambiarEstadoNicho('Disponible')}>
                  {cambiandoEstado ? <span className="loading loading-spinner" /> : 'Volver a Disponible'}
                </button>
              )}
              {actionNicho.estado === 'Ocupado' && (
                <p className="text-sm opacity-70">Nicho ocupado. No hay acciones disponibles.</p>
              )}
              {actionNicho.estado === 'Vencido' && (
                <p className="text-sm opacity-70">Nicho vencido. No hay acciones disponibles.</p>
              )}
              {actionNicho.estado === 'Asignado' && (
                <p className="text-sm opacity-70">Nicho asignado. No hay acciones disponibles.</p>
              )}
              <button className="btn btn-ghost" onClick={() => setActionNicho(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {genModalOpen && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg">Generar Nichos — Columna</h3>
            <p className="text-sm opacity-70 mb-4">Crea una columna completa de 9 nichos (filas A-I) en estado Disponible para el pabellón {pabellon.nombre}.</p>
            {genError && <div className="alert alert-error text-sm">{genError}</div>}
            <div className="flex flex-col gap-3">
              <label className="fieldset-label">N° Columna</label>
              <input type="number" className="input w-full" min={1} max={12} value={genColumna} onChange={(e) => setGenColumna(parseInt(e.target.value) || 1)} />
              <p className="text-xs opacity-60">Se crearán los nichos A-{genColumna}, B-{genColumna}, ..., I-{genColumna}. Los que ya existan se omiten.</p>
            </div>
            <div className="modal-action">
              <button className="btn" onClick={() => setGenModalOpen(false)}>Cancelar</button>
              <button className="btn btn-accent" disabled={genSaving} onClick={generarNichos}>
                {genSaving ? <span className="loading loading-spinner" /> : 'Generar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {wizardOpen && selectedNicho && (
        <div className="modal modal-open">
          <div className="modal-box max-w-2xl">
            <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2" onClick={cerrarWizard}>✕</button>
            <h3 className="font-bold text-lg mb-4">Nuevo Alquiler — Nicho {selectedNicho.fila}-{selectedNicho.numero}</h3>

            <ul className="steps steps-horizontal w-full mb-6">
              {PASOS.map((label, i) => (
                <li key={label} className={`step ${paso >= i + 1 ? 'step-primary' : ''}`}>
                  {label}
                </li>
              ))}
            </ul>

            {wizardError && <div className="alert alert-error text-sm mb-3">{wizardError}</div>}

            {paso === 1 && (
              <div className="flex flex-col gap-3">
                <div className="alert alert-info">
                  <span>Nicho: {selectedNicho.fila}-{selectedNicho.numero} | Costo estimado: {costo} Bs</span>
                </div>
                <p className="text-sm opacity-70">Período de alquiler: 5 años.</p>
                <div className="modal-action">
                  <button className="btn" onClick={cerrarWizard}>Cancelar</button>
                  <button className="btn btn-primary" onClick={() => setPaso(2)}>Continuar</button>
                </div>
              </div>
            )}

            {paso === 2 && (
              <div className="flex flex-col gap-3">
                <p className="font-semibold">Buscar Doliente por C.I.:</p>
                <div className="flex gap-2">
                  <input className="input flex-1" placeholder="Cédula de identidad" value={ciBusqueda} onChange={(e) => setCiBusqueda(e.target.value)} />
                  <button className="btn btn-info" disabled={buscando} onClick={buscarDoliente}>
                    {buscando ? <span className="loading loading-spinner" /> : 'Buscar'}
                  </button>
                </div>
                {doliente && (
                  <div className="alert alert-success">
                    <span>{doliente.nombreCompleto} — CI: {doliente.ci} — Tel: {doliente.telefono}</span>
                  </div>
                )}
                {doliente === null && ciBusqueda && (
                  <div className="alert alert-warning">No encontrado. Complete los datos:</div>
                )}
                {!doliente && (
                  <div className="flex flex-col gap-2 border p-4 rounded-box">
                    <label className="fieldset-label">Nombre Completo *</label>
                    <input className="input w-full" required value={dolienteForm.nombreCompleto} onChange={(e) => setDolienteForm({ ...dolienteForm, nombreCompleto: e.target.value })} />
                    <label className="fieldset-label">C.I. *</label>
                    <input className="input w-full" required value={dolienteForm.ci} onChange={(e) => setDolienteForm({ ...dolienteForm, ci: e.target.value })} />
                    <label className="fieldset-label">Teléfono *</label>
                    <input className="input w-full" required type="tel" value={dolienteForm.telefono} onChange={(e) => setDolienteForm({ ...dolienteForm, telefono: e.target.value })} />
                    <label className="fieldset-label">Dirección</label>
                    <input className="input w-full" value={dolienteForm.direccion} onChange={(e) => setDolienteForm({ ...dolienteForm, direccion: e.target.value })} />
                    <button className="btn btn-primary self-end" disabled={saving || !dolienteForm.nombreCompleto || !dolienteForm.ci || !dolienteForm.telefono} onClick={guardarDoliente}>
                      {saving ? <span className="loading loading-spinner" /> : 'Guardar Doliente'}
                    </button>
                  </div>
                )}
                <div className="modal-action">
                  <button className="btn" onClick={() => setPaso(1)}>Atrás</button>
                  <button className="btn btn-primary" disabled={!doliente} onClick={() => setPaso(3)}>Continuar</button>
                </div>
              </div>
            )}

            {paso === 3 && doliente && (
              <div className="flex flex-col gap-3">
                <p className="font-semibold">Datos del Difunto:</p>
                <div className="flex flex-col gap-2 border p-4 rounded-box">
                  <label className="fieldset-label">Nombre Completo *</label>
                  <input className="input w-full" required value={difuntoForm.nombreCompleto} onChange={(e) => setDifuntoForm({ ...difuntoForm, nombreCompleto: e.target.value })} />
                  <label className="fieldset-label">C.I.</label>
                  <input className="input w-full" value={difuntoForm.ci} onChange={(e) => setDifuntoForm({ ...difuntoForm, ci: e.target.value })} />
                  <label className="fieldset-label">Fecha de Fallecimiento</label>
                  <input className="input w-full" type="date" max={new Date().toISOString().split('T')[0]} value={difuntoForm.fechaFallecimiento} onChange={(e) => setDifuntoForm({ ...difuntoForm, fechaFallecimiento: e.target.value })} />
                  {difuntoForm.fechaFallecimiento && difuntoForm.fechaFallecimiento > new Date().toISOString().split('T')[0] && (
                    <span className="text-xs text-error">La fecha no puede ser posterior a hoy.</span>
                  )}
                </div>
                <div className="modal-action">
                  <button className="btn" onClick={() => setPaso(2)}>Atrás</button>
                  <button className="btn btn-primary" disabled={saving || !difuntoForm.nombreCompleto || (difuntoForm.fechaFallecimiento ? difuntoForm.fechaFallecimiento > new Date().toISOString().split('T')[0] : false)} onClick={guardarDifunto}>
                    {saving ? <span className="loading loading-spinner" /> : 'Guardar Difunto'}
                  </button>
                </div>
              </div>
            )}

            {paso === 4 && selectedNicho && doliente && difunto && (
              <div className="flex flex-col gap-3">
                <div className="alert">
                  <div className="flex flex-col gap-1 w-full">
                    <p><strong>Nicho:</strong> {selectedNicho.fila}-{selectedNicho.numero}</p>
                    <p><strong>Doliente:</strong> {doliente.nombreCompleto}</p>
                    <p><strong>Difunto:</strong> {difunto.nombreCompleto}</p>
                    <p><strong>Período:</strong> 5 años</p>
                    <p><strong>Costo:</strong> {costo} Bs</p>
                  </div>
                </div>
                <div className="modal-action">
                  <button className="btn" onClick={() => setPaso(3)}>Atrás</button>
                  <button className="btn btn-primary" disabled={saving} onClick={confirmarPago}>
                    {saving ? <span className="loading loading-spinner" /> : 'Confirmar y Generar'}
                  </button>
                </div>
              </div>
            )}

            {paso === 5 && resultado && (
              <div className="flex flex-col gap-3">
                <div className="alert alert-success">¡Alquiler registrado exitosamente!</div>
                <div id="boleta-wizard" className="rounded-box border border-base-300 overflow-hidden">
                  <div className="bg-primary text-primary-content text-center py-3 px-4">
                    <p className="text-xs tracking-widest opacity-70">MUNICIPALIDAD DE POTOSÍ</p>
                    <h2 className="text-lg font-bold">CEMENTERIO GENERAL DE POTOSÍ</h2>
                    <p className="text-sm opacity-90">Boleta de Alquiler de Nicho</p>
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
                          ['N° Alquiler', String(resultado.alquiler.idAlquiler)],
                          ['Nicho', `${selectedNicho?.fila}-${selectedNicho?.numero}`],
                          ['Pabellón', pabellon.nombre],
                          ['Doliente', doliente?.nombreCompleto ?? ''],
                          ['Difunto', difunto?.nombreCompleto ?? ''],
                          ['Periodo', '5 años'],
                          ['Fecha Inicio', resultado.alquiler.fechaInicio],
                          ['Fecha Vencimiento', resultado.alquiler.fechaVencimiento],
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
                          <td className="w-2/5 text-base">MONTO PAGADO</td>
                          <td className="text-lg text-primary">{costo} Bs</td>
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
                    titulo: 'Boleta de Alquiler de Nicho',
                    campos: [
                      ['N° Alquiler', String(resultado.alquiler.idAlquiler)],
                      ['Nicho', `${selectedNicho?.fila}-${selectedNicho?.numero}`],
                      ['Pabellón', pabellon.nombre],
                      ['Doliente', doliente?.nombreCompleto ?? ''],
                      ['Difunto', difunto?.nombreCompleto ?? ''],
                      ['Periodo', '5 años'],
                      ['Fecha Inicio', resultado.alquiler.fechaInicio],
                      ['Fecha Vencimiento', resultado.alquiler.fechaVencimiento],
                    ],
                    montoLabel: 'MONTO PAGADO',
                    monto: `${costo} Bs`,
                    nombreArchivo: `boleta-alquiler-${resultado.alquiler.idAlquiler}`,
                  })}>Descargar PDF</button>
                  <button className="btn btn-ghost" onClick={() => { cerrarWizard(); cargarNichos(); }}>Cerrar</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

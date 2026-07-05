'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { ControlNicho, NichoVista } from '@/controllers/ControlNicho';
import type { EstadoNicho, Pabellon, PabellonConNichos } from '@/types';
import { getSupabase } from '@/lib/supabase';

type TabView = 'mapa' | 'tabla';

const ESTADOS: { label: string; value: EstadoNicho | 'todos'; cls: string }[] = [
  { label: 'Todos', value: 'todos', cls: 'badge-ghost' },
  { label: 'Disponible', value: 'Disponible', cls: 'badge-success' },
  { label: 'Ocupado', value: 'Ocupado', cls: 'badge-error' },
  { label: 'Vencido', value: 'Vencido', cls: 'badge-warning' },
  { label: 'Asignado', value: 'Asignado', cls: 'badge-info' },
  { label: 'Mantenimiento', value: 'Mantenimiento', cls: 'badge-neutral' },
];

interface FormData {
  idPabellon: number;
  fila: string;
  numero: string;
  estado: EstadoNicho;
}

const FORM_INIT: FormData = { idPabellon: 0, fila: '', numero: '', estado: 'Disponible' };

export default function NichosPage() {
  const control = new ControlNicho();

  const [tab, setTab] = useState<TabView>('mapa');
  const [pabellones, setPabellones] = useState<PabellonConNichos[]>([]);
  const [pabellonesOpts, setPabellonesOpts] = useState<Pabellon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<EstadoNicho | 'todos'>('todos');
  const [pagina, setPagina] = useState(1);
  const POR_PAGINA = 15;
  const [paginado, setPaginado] = useState<{ nichos: NichoVista[]; total: number }>({ nichos: [], total: 0 });

  
  const [form, setForm] = useState<FormData>(FORM_INIT);
  const [editId, setEditId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [detail, setDetail] = useState<NichoVista | null>(null);

  
  const [ctx, setCtx] = useState<{ x: number; y: number; nicho: NichoVista } | null>(null);
  const ctxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cerrar = () => setCtx(null);
    document.addEventListener('click', cerrar);
    return () => document.removeEventListener('click', cerrar);
  }, []);

  
  const cargarPabellones = useCallback(async () => {
    const { data } = await (getSupabase().from('Pabellon') as any).select('*').order('idPabellon');
    setPabellonesOpts(data ?? []);
  }, []);

  const cargarGrid = useCallback(async () => {
    const ps = await control.listarPorPabellon();
    setPabellones(ps);
  }, []);

  const buscar = useCallback(async (pag: number = 1) => {
    const res = await control.buscarConPaginacion(
      { busqueda, estado: filtroEstado },
      pag,
      POR_PAGINA
    );
    setPaginado({ nichos: res.nichos, total: res.total });
    setPagina(res.pagina);
  }, [busqueda, filtroEstado, control]);

  useEffect(() => {
    Promise.all([cargarGrid(), cargarPabellones()])
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [cargarGrid, cargarPabellones]);

  useEffect(() => {
    if (tab === 'tabla') buscar(1);
  }, [tab, buscar]);

  
  const abrirCrear = (defaults?: Partial<FormData>) => {
    setForm({ ...FORM_INIT, ...defaults });
    setEditId(null);
    setModalError(null);
    setModalOpen(true);
  };

  const abrirCrearDesdeMapa = (idPabellon: number, fila: string, numero: number) => {
    setForm({ idPabellon, fila, numero: String(numero), estado: 'Disponible' });
    setEditId(null);
    setModalError(null);
    setModalOpen(true);
  };

  const abrirEditar = (n: NichoVista) => {
    const pab = pabellonesOpts.find((p) => p.nombre === n.pabellonNombre);
    setForm({
      idPabellon: pab?.idPabellon ?? 0,
      fila: n.fila,
      numero: String(n.numero),
      estado: n.estado,
    });
    setEditId(n.idNicho);
    setModalError(null);
    setModalOpen(true);
  };

  const guardar = async () => {
    setSaving(true);
    setModalError(null);
    try {
      if (!form.idPabellon) throw new Error('Seleccione un pabellón');
      if (!form.fila.match(/^[A-I]$/)) throw new Error('Fila debe ser una letra de A a I');
      const numero = parseInt(form.numero, 10);
      if (isNaN(numero) || numero < 1) throw new Error('Número inválido');

      const payload = { idPabellon: form.idPabellon, fila: form.fila.toUpperCase(), numero };

      if (editId) {
        await control.editarNicho(editId, { ...payload, estado: form.estado });
      } else {
        await control.crearNicho(payload);
      }

      setModalOpen(false);
      await Promise.all([cargarGrid(), buscar(pagina)]);
    } catch (e: any) {
      setModalError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const eliminar = async (id: number) => {
    if (!confirm('¿Eliminar este nicho?')) return;
    try {
      await control.eliminarNicho(id);
      setCtx(null);
      await Promise.all([cargarGrid(), buscar(pagina)]);
    } catch (e: any) {
      setError(e.message);
    }
  };

  const cambiarEstado = async (id: number, estado: EstadoNicho) => {
    try {
      await control.actualizarEstado(id, estado);
      setCtx(null);
      await Promise.all([cargarGrid(), buscar(pagina)]);
    } catch (e: any) {
      setError(e.message);
    }
  };

  
  const totalPag = Math.ceil(paginado.total / POR_PAGINA);
  const controlV = new ControlNicho();

  if (loading)
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-4">
        <span className="loading loading-spinner loading-lg text-primary" />
        <p className="text-base-content/60">Cargando...</p>
      </div>
    );

  if (error)
    return (
      <div className="alert alert-error max-w-lg mx-auto mt-8">
        <span>{error}</span>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-3xl font-bold">Gestión de Nichos</h1>
        <div className="flex gap-2">
          <button className="btn btn-primary btn-sm no-print" onClick={() => abrirCrear()}>
            + Nuevo Nicho
          </button>
          <button className="btn btn-outline btn-sm no-print" onClick={() => window.print()}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Imprimir Reporte
          </button>
        </div>
      </div>

      {}
      <div className="flex flex-col sm:flex-row gap-3 no-print">
        <label className="input input-bordered flex items-center gap-2 flex-1">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            className="grow"
            placeholder="Buscar por pabellón, fila o número..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && buscar(1)}
          />
        </label>
        <select
          className="select select-bordered w-full sm:w-44"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value as any)}
        >
          {ESTADOS.map((e) => (
            <option key={e.value} value={e.value}>{e.label}</option>
          ))}
        </select>
        <button className="btn btn-ghost btn-sm" onClick={() => { setBusqueda(''); setFiltroEstado('todos'); buscar(1); }}>
          Limpiar
        </button>
      </div>

      {}
      <div role="tablist" className="tabs tabs-box no-print">
        <a
          role="tab"
          className={`tab ${tab === 'mapa' ? 'tab-active' : ''}`}
          onClick={() => setTab('mapa')}
        >
          Vista Mapa
        </a>
        <a
          role="tab"
          className={`tab ${tab === 'tabla' ? 'tab-active' : ''}`}
          onClick={() => setTab('tabla')}
        >
          Vista Tabla (CRUD)
        </a>
      </div>

      {}
      {tab === 'mapa' && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3 no-print">
            <span className="text-sm font-medium">Leyenda:</span>
            {ESTADOS.filter((e) => e.value !== 'todos').map(({ label, value, cls }) => (
              <span key={value} className={`badge ${cls} gap-1`}>{label}</span>
            ))}
            <span className="text-xs text-base-content/40 ml-2">Click en vacío → crear | Click en ocupado → detalle | Click derecho → menú</span>
          </div>

          {pabellones.map((pab) => (
            <div key={pab.idPabellon} className="card bg-base-100 shadow-md print:shadow-none">
              <div className="card-body p-4 print:p-2">
                <h2 className="card-title text-lg">
                  {pab.nombre}
                  <span className="badge badge-ghost badge-sm ml-2">
                    {pab.nichos.filter((n) => n.estado === 'Disponible').length} libres
                  </span>
                </h2>

                <PabellonGrid
                  idPabellon={pab.idPabellon}
                  nichos={
                    filtroEstado === 'todos'
                      ? controlV.formatearParaVista(pab.nichos)
                      : controlV.formatearParaVista(pab.nichos).filter((n) => n.estado === filtroEstado)
                  }
                  total={pab.nichos.length}
                  onSelect={setDetail}
                  onCreate={abrirCrearDesdeMapa}
                  onContext={(e, n) => {
                    e.preventDefault();
                    setCtx({ x: e.clientX, y: e.clientY, nicho: n });
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {}
      {tab === 'tabla' && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-base-content/60">
            {paginado.total} nicho(s) encontrados
          </p>
          <div className="overflow-x-auto">
            <table className="table table-zebra table-pin-rows">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Pabellón</th>
                  <th>Fila</th>
                  <th>N°</th>
                  <th>Estado</th>
                  <th className="no-print">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginado.nichos.map((n) => (
                  <tr key={n.idNicho}>
                    <td className="font-mono text-xs">{n.idNicho}</td>
                    <td>{n.pabellonNombre ?? '—'}</td>
                    <td>{n.fila}</td>
                    <td>{n.numero}</td>
                    <td><span className={`badge ${n.badge}`}>{n.estado}</span></td>
                    <td className="no-print">
                      <div className="flex gap-1">
                        <button className="btn btn-xs btn-outline btn-info" onClick={() => abrirEditar(n)}>
                          Editar
                        </button>
                        <button className="btn btn-xs btn-outline btn-error" onClick={() => eliminar(n.idNicho)}>
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPag > 1 && (
            <div className="flex justify-center items-center gap-2 no-print">
              <button className="btn btn-xs" disabled={pagina <= 1} onClick={() => buscar(pagina - 1)}>
                « Anterior
              </button>
              <span className="text-sm">
                Pág. {pagina} de {totalPag}
              </span>
              <button className="btn btn-xs" disabled={pagina >= totalPag} onClick={() => buscar(pagina + 1)}>
                Siguiente »
              </button>
            </div>
          )}
        </div>
      )}

      {}
      <dialog className={`modal ${modalOpen ? 'modal-open' : ''}`}>
        <div className="modal-box">
          <h3 className="font-bold text-lg">{editId ? 'Editar Nicho' : 'Nuevo Nicho'}</h3>

          {modalError && <div className="alert alert-error mt-2 text-sm py-2">{modalError}</div>}

          <div className="py-4 space-y-3">
            <label className="form-control">
              <span className="label-text">Pabellón</span>
              <select
                className="select select-bordered"
                value={form.idPabellon}
                onChange={(e) => setForm({ ...form, idPabellon: Number(e.target.value) })}
              >
                <option value={0}>Seleccione...</option>
                {pabellonesOpts.map((p) => (
                  <option key={p.idPabellon} value={p.idPabellon}>{p.nombre}</option>
                ))}
              </select>
            </label>

            <div className="flex gap-3">
              <label className="form-control flex-1">
                <span className="label-text">Fila (A-I)</span>
                <input
                  type="text"
                  className="input input-bordered uppercase"
                  maxLength={1}
                  value={form.fila}
                  onChange={(e) => setForm({ ...form, fila: e.target.value.replace(/[^A-Ia-i]/g, '') })}
                />
              </label>
              <label className="form-control flex-1">
                <span className="label-text">Número</span>
                <input
                  type="number"
                  className="input input-bordered"
                  min={1}
                  value={form.numero}
                  onChange={(e) => setForm({ ...form, numero: e.target.value })}
                />
              </label>
            </div>

            {editId && (
              <label className="form-control">
                <span className="label-text">Estado</span>
                <select
                  className="select select-bordered"
                  value={form.estado}
                  onChange={(e) => setForm({ ...form, estado: e.target.value as EstadoNicho })}
                >
                  {ESTADOS.filter((e) => e.value !== 'todos').map((e) => (
                    <option key={e.value} value={e.value}>{e.label}</option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="modal-action">
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={guardar} disabled={saving}>
              {saving ? <span className="loading loading-spinner" /> : editId ? 'Guardar Cambios' : 'Crear Nicho'}
            </button>
          </div>
        </div>
        <div className="modal-backdrop" onClick={() => setModalOpen(false)} />
      </dialog>

      {}
      {detail && (
        <dialog className="modal modal-open" onClick={() => setDetail(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-lg">Detalle del Nicho</h3>
            <div className="py-4 space-y-2">
              <p><strong>ID:</strong> {detail.idNicho}</p>
              <p><strong>Fila:</strong> {detail.fila}</p>
              <p><strong>Número:</strong> {detail.numero}</p>
              <p><strong>Estado:</strong> <span className={`badge ${detail.badge}`}>{detail.estado}</span></p>
            </div>
            <div className="modal-action flex gap-2">
              <button className="btn btn-info btn-sm" onClick={() => { setDetail(null); abrirEditar(detail); }}>
                Editar
              </button>
              <button className="btn" onClick={() => setDetail(null)}>Cerrar</button>
            </div>
          </div>
        </dialog>
      )}

      {}
      {ctx && (
        <div
          ref={ctxRef}
          className="fixed bg-base-100 shadow-xl border rounded-box p-1 z-50 w-48"
          style={{ left: ctx.x, top: ctx.y }}
        >
          <ul className="menu menu-xs">
            <li><button onClick={() => { abrirEditar(ctx.nicho); setCtx(null); }}>✏️ Editar nicho</button></li>
            <li className="menu-title text-xs mt-1">Cambiar estado</li>
            {ESTADOS.filter((e) => e.value !== 'todos' && e.value !== ctx.nicho.estado).map((e) => (
              <li key={e.value}>
                <button onClick={() => cambiarEstado(ctx.nicho.idNicho, e.value as EstadoNicho)}>
                  <span className={`badge ${e.cls} badge-xs`} />
                  {e.label}
                </button>
              </li>
            ))}
            <div className="divider my-1" />
            <li><button className="text-error" onClick={() => eliminar(ctx.nicho.idNicho)}>🗑️ Eliminar</button></li>
          </ul>
        </div>
      )}
    </div>
  );
}




function PabellonGrid({
  idPabellon,
  nichos,
  onSelect,
  onCreate,
  onContext,
}: {
  idPabellon: number;
  nichos: NichoVista[];
  total: number;
  onSelect: (n: NichoVista) => void;
  onCreate: (idPabellon: number, fila: string, numero: number) => void;
  onContext: (e: React.MouseEvent, n: NichoVista) => void;
}) {
  const filas = [...new Set(nichos.map((n) => n.fila))].sort();
  const maxNum = Math.max(...nichos.map((n) => n.numero), 10);
  const nums = Array.from({ length: maxNum }, (_, i) => i + 1);

  return (
    <div className="overflow-x-auto">
      <div
        className="grid"
        style={{ gridTemplateColumns: `40px repeat(${nums.length}, 44px)`, gap: 3 }}
      >
        <div />
        {nums.map((n) => (
          <div
            key={n}
            className="text-center text-xs font-semibold text-base-content/50 py-1"
          >
            {n}
          </div>
        ))}
        {filas.map((fila) => (
          <>
            <div
              key={`lbl-${fila}`}
              className="text-xs font-bold text-base-content/70 flex items-center justify-center"
            >
              {fila}
            </div>
            {nums.map((num) => {
              const n = nichos.find((x) => x.fila === fila && x.numero === num);
              return (
                <div key={`${fila}-${num}`} className="aspect-square">
                  {n ? (
                    <button
                      className={`w-full h-full rounded-md flex items-center justify-center text-xs font-bold cursor-pointer transition-transform hover:scale-110 ${n.color}`}
                      title={n.tooltip}
                      onClick={() => onSelect(n)}
                      onContextMenu={(e) => onContext(e, n)}
                    >
                      {n.numero}
                    </button>
                  ) : (
                    <button
                      className="w-full h-full rounded-md border-2 border-dashed border-base-300 flex items-center justify-center text-xs text-base-content/30 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all cursor-pointer"
                      title="Click para crear nicho aquí"
                      onClick={() => onCreate(idPabellon, fila, num)}
                    >
                      +
                    </button>
                  )}
                </div>
              );
            })}
          </>
        ))}
      </div>
    </div>
  );
}

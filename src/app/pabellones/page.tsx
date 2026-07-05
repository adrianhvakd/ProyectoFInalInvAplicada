'use client';

import { useEffect, useState } from 'react';
import { ControlPabellon } from '@/controllers/ControlPabellon';
import type { Pabellon } from '@/types';

export default function PabellonesPage() {
  const [pabellones, setPabellones] = useState<Pabellon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<{ tipo: 'crear' | 'editar'; pabellon?: Pabellon } | null>(null);
  const [form, setForm] = useState({ nombre: '', ubicacion: '' });
  const [saving, setSaving] = useState(false);

  const ctrl = new ControlPabellon();

  const cargar = async () => {
    try {
      setLoading(true);
      const data = await ctrl.listar();
      setPabellones(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const abrirModal = (tipo: 'crear' | 'editar', pabellon?: Pabellon) => {
    setForm({ nombre: pabellon?.nombre ?? '', ubicacion: pabellon?.ubicacion ?? '' });
    setModal({ tipo, pabellon });
  };

  const guardar = async () => {
    setSaving(true);
    try {
      if (modal?.tipo === 'crear') {
        await ctrl.crear(form);
      } else if (modal?.tipo === 'editar' && modal.pabellon) {
        await ctrl.actualizar(modal.pabellon.idPabellon, form);
      }
      setModal(null);
      await cargar();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const eliminar = async (id: number) => {
    if (!confirm('¿Eliminar este pabellón y todos sus nichos?')) return;
    try {
      await ctrl.eliminar(id);
      await cargar();
    } catch (e: any) {
      setError(e.message);
    }
  };

  if (loading) return <span className="loading loading-spinner loading-lg" />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Pabellones</h1>
        <button className="btn btn-primary" onClick={() => abrirModal('crear')}>
          + Nuevo Pabellón
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pabellones.map((p) => (
          <div key={p.idPabellon} className="card bg-base-100 shadow-md">
            <div className="card-body">
              <h2 className="card-title">{p.nombre}</h2>
              {p.ubicacion && <p className="text-sm opacity-70">{p.ubicacion}</p>}
              <div className="card-actions justify-end mt-2">
                <a href={`/pabellones/${p.idPabellon}`} className="btn btn-sm btn-info">
                  Ver
                </a>
                <button className="btn btn-sm btn-warning" onClick={() => abrirModal('editar', p)}>
                  Editar
                </button>
                <button className="btn btn-sm btn-error" onClick={() => eliminar(p.idPabellon)}>
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {pabellones.length === 0 && (
        <div className="alert alert-info">No hay pabellones registrados.</div>
      )}

      {modal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg">
              {modal.tipo === 'crear' ? 'Nuevo Pabellón' : 'Editar Pabellón'}
            </h3>
            <div className="flex flex-col gap-3 mt-4">
              <label className="fieldset-label">Nombre *</label>
              <input
                className="input w-full"
                required
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              />
              <label className="fieldset-label">Ubicación</label>
              <input
                className="input w-full"
                value={form.ubicacion}
                onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
              />
            </div>
            <div className="modal-action">
              <button className="btn" onClick={() => setModal(null)}>Cancelar</button>
              <button className="btn btn-primary" disabled={saving || !form.nombre} onClick={guardar}>
                {saving ? <span className="loading loading-spinner" /> : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

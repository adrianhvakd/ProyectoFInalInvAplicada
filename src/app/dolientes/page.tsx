'use client';

import { useEffect, useState } from 'react';
import { ControlDoliente } from '@/controllers/ControlDoliente';
import type { Doliente } from '@/types';

export default function DolientesPage() {
  const [dolientes, setDolientes] = useState<Doliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<{ tipo: 'crear' | 'editar'; doliente?: Doliente } | null>(null);
  const [form, setForm] = useState({ nombreCompleto: '', ci: '', telefono: '', direccion: '' });
  const [saving, setSaving] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const ctrl = new ControlDoliente();

  const cargar = async () => {
    try {
      const data = await ctrl.listar();
      setDolientes(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const abrirModal = (tipo: 'crear' | 'editar', d?: Doliente) => {
    setForm({ nombreCompleto: d?.nombreCompleto ?? '', ci: d?.ci ?? '', telefono: d?.telefono ?? '', direccion: d?.direccion ?? '' });
    setModal({ tipo, doliente: d });
  };

  const guardar = async () => {
    setSaving(true);
    try {
      if (modal?.tipo === 'crear') {
        await ctrl.crearDoliente(form);
      } else if (modal?.tipo === 'editar' && modal.doliente) {
        await ctrl.actualizar(modal.doliente.idDoliente, form);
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
    if (!confirm('¿Eliminar este doliente?')) return;
    try {
      await ctrl.eliminar(id);
      await cargar();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const filtrados = dolientes.filter((d) => {
    if (!busqueda.trim()) return true;
    const q = busqueda.toLowerCase();
    return d.nombreCompleto.toLowerCase().includes(q) || d.ci.includes(q);
  });

  if (loading) return <span className="loading loading-spinner loading-lg" />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Dolientes</h1>
        <button className="btn btn-primary" onClick={() => abrirModal('crear')}>
          + Nuevo Doliente
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <input
        className="input w-full max-w-xs"
        placeholder="Buscar por nombre o CI..."
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />

      <div className="overflow-x-auto">
        <table className="table table-zebra">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre Completo</th>
              <th>CI</th>
              <th>Teléfono</th>
              <th>Dirección</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((d) => (
              <tr key={d.idDoliente}>
                <td>{d.idDoliente}</td>
                <td>{d.nombreCompleto}</td>
                <td>{d.ci}</td>
                <td>{d.telefono}</td>
                <td>{d.direccion}</td>
                <td className="flex gap-1">
                  <button className="btn btn-xs btn-warning" onClick={() => abrirModal('editar', d)}>Editar</button>
                  <button className="btn btn-xs btn-error" onClick={() => eliminar(d.idDoliente)}>Eliminar</button>
                </td>
              </tr>
            ))}
            {filtrados.length === 0 && (
              <tr><td colSpan={6} className="text-center">No se encontraron dolientes.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg">
              {modal.tipo === 'crear' ? 'Nuevo Doliente' : 'Editar Doliente'}
            </h3>
            <div className="flex flex-col gap-3 mt-4">
              <label className="fieldset-label">Nombre Completo *</label>
              <input className="input w-full" required value={form.nombreCompleto} onChange={(e) => setForm({ ...form, nombreCompleto: e.target.value })} />
              <label className="fieldset-label">C.I. *</label>
              <input className="input w-full" required value={form.ci} onChange={(e) => setForm({ ...form, ci: e.target.value })} />
              <label className="fieldset-label">Teléfono *</label>
              <input className="input w-full" required type="tel" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
              <label className="fieldset-label">Dirección</label>
              <input className="input w-full" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
            </div>
            <div className="modal-action">
              <button className="btn" onClick={() => setModal(null)}>Cancelar</button>
              <button className="btn btn-primary" disabled={saving || !form.nombreCompleto || !form.ci || !form.telefono} onClick={guardar}>
                {saving ? <span className="loading loading-spinner" /> : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

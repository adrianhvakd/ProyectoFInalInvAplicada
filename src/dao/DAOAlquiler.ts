import { getSupabase } from '@/lib/supabase';
import type { Alquiler, EstadoAlquiler } from '@/types';

export class DAOAlquiler {
  private get db() {
    return getSupabase().from('Alquiler');
  }

  async listar(): Promise<Alquiler[]> {
    const { data, error } = await (this.db as any)
      .select('*, nicho:Nicho(*), doliente:Doliente(*), difunto:Difunto(*)')
      .order('fechaInicio', { ascending: false });
    if (error) throw error;
    return data ?? [];
  }

  async obtenerPorId(id: number): Promise<Alquiler | null> {
    const { data, error } = await (this.db as any)
      .select('*, nicho:Nicho(*), doliente:Doliente(*), difunto:Difunto(*)')
      .eq('idAlquiler', id)
      .single();
    if (error) return null;
    return data;
  }

  async insertar(
    alquiler: Omit<
      Alquiler,
      'idAlquiler' | 'estado' | 'nicho' | 'doliente' | 'difunto'
    >
  ): Promise<Alquiler> {
    const { data, error } = await (this.db as any)
      .insert({ ...alquiler, estado: 'Creado' })
      .select('*, nicho:Nicho(*), doliente:Doliente(*), difunto:Difunto(*)')
      .single();
    if (error) throw error;
    return data;
  }

  async actualizarEstado(id: number, estado: EstadoAlquiler): Promise<void> {
    const { error } = await (this.db as any)
      .update({ estado })
      .eq('idAlquiler', id);
    if (error) throw error;
  }

  async proximosAVencer(dias: number = 60): Promise<Alquiler[]> {
    const hoy = new Date();
    const fechaLimite = new Date(
      hoy.getTime() + dias * 86400000
    ).toISOString();
    const hoyStr = hoy.toISOString().split('T')[0];
    const { data, error } = await (this.db as any)
      .select('*, nicho:Nicho(*), doliente:Doliente(*), difunto:Difunto(*)')
      .eq('estado', 'Activo')
      .lte('fechaVencimiento', fechaLimite)
      .gte('fechaVencimiento', hoyStr);
    if (error) throw error;
    return data ?? [];
  }
}

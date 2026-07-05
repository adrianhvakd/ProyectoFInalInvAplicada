import { getSupabase } from '@/lib/supabase';
import type { Pago, EstadoPago, Boleta } from '@/types';

export class DAOPago {
  private get db() {
    return getSupabase().from('Pago');
  }

  async listar(): Promise<Pago[]> {
    const { data, error } = await (this.db as any)
      .select('*, alquiler:Alquiler(*, nicho:Nicho(*)), boleta:Boleta(*)')
      .order('fechaPago', { ascending: false });
    if (error) throw error;
    return data ?? [];
  }

  async obtenerPorId(id: number): Promise<Pago | null> {
    const { data, error } = await (this.db as any)
      .select('*, alquiler:Alquiler(*)')
      .eq('idPago', id)
      .single();
    if (error) return null;
    return data;
  }

  async insertar(
    pago: Omit<Pago, 'idPago' | 'estado' | 'alquiler'>
  ): Promise<Pago> {
    const { data, error } = await (this.db as any)
      .insert({ ...pago, estado: 'Pendiente' })
      .select('*, alquiler:Alquiler(*)')
      .single();
    if (error) throw error;
    return data;
  }

  async actualizarEstado(id: number, estado: EstadoPago): Promise<void> {
    const { error } = await (this.db as any)
      .update({ estado })
      .eq('idPago', id);
    if (error) throw error;
  }

  async insertarBoleta(boleta: Omit<Boleta, 'idBoleta'>): Promise<Boleta> {
    const { data, error } = await (
      getSupabase().from('Boleta') as any
    )
      .insert(boleta)
      .select('*, pago:Pago(*)')
      .single();
    if (error) throw error;
    return data;
  }
}

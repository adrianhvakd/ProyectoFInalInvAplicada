import { getSupabase } from '@/lib/supabase';
import type { Pabellon } from '@/types';

export class ControlPabellon {
  async listar(): Promise<Pabellon[]> {
    const { data, error } = await (getSupabase().from('Pabellon') as any)
      .select('*')
      .order('idPabellon');
    if (error) throw error;
    return data ?? [];
  }

  async obtenerPorId(id: number): Promise<Pabellon | null> {
    const { data, error } = await (getSupabase().from('Pabellon') as any)
      .select('*')
      .eq('idPabellon', id)
      .single();
    if (error) return null;
    return data;
  }

  async crear(data: Pick<Pabellon, 'nombre' | 'ubicacion'>): Promise<Pabellon> {
    const { data: result, error } = await (getSupabase().from('Pabellon') as any)
      .insert(data)
      .select()
      .single();
    if (error) throw error;
    return result;
  }

  async actualizar(id: number, data: Partial<Pick<Pabellon, 'nombre' | 'ubicacion'>>): Promise<Pabellon> {
    const { data: result, error } = await (getSupabase().from('Pabellon') as any)
      .update(data)
      .eq('idPabellon', id)
      .select()
      .single();
    if (error) throw error;
    return result;
  }

  async eliminar(id: number): Promise<void> {
    const { error } = await (getSupabase().from('Pabellon') as any)
      .delete()
      .eq('idPabellon', id);
    if (error) throw error;
  }
}

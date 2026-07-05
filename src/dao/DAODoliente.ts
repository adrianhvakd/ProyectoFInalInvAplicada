import { getSupabase } from '@/lib/supabase';
import type { Doliente, Difunto } from '@/types';

export class DAODoliente {
  async listar(): Promise<Doliente[]> {
    const { data, error } = await (getSupabase().from('Doliente') as any)
      .select('*')
      .order('idDoliente');
    if (error) throw error;
    return data ?? [];
  }

  async buscarPorCI(ci: string): Promise<Doliente | null> {
    const { data, error } = await (getSupabase().from('Doliente') as any)
      .select('*')
      .eq('ci', ci)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async obtenerPorId(id: number): Promise<Doliente | null> {
    const { data, error } = await (getSupabase().from('Doliente') as any)
      .select('*')
      .eq('idDoliente', id)
      .single();
    if (error) return null;
    return data;
  }

  async crear(data: Omit<Doliente, 'idDoliente'>): Promise<Doliente> {
    const { data: result, error } = await (getSupabase().from('Doliente') as any)
      .insert(data)
      .select()
      .single();
    if (error) throw error;
    return result;
  }

  async actualizar(id: number, data: Partial<Omit<Doliente, 'idDoliente'>>): Promise<Doliente> {
    const { data: result, error } = await (getSupabase().from('Doliente') as any)
      .update(data)
      .eq('idDoliente', id)
      .select()
      .single();
    if (error) throw error;
    return result;
  }

  async eliminar(id: number): Promise<void> {
    const { error } = await (getSupabase().from('Doliente') as any)
      .delete()
      .eq('idDoliente', id);
    if (error) throw error;
  }

  async crearDifunto(data: Omit<Difunto, 'idDifunto'>): Promise<Difunto> {
    const { data: result, error } = await (getSupabase().from('Difunto') as any)
      .insert(data)
      .select()
      .single();
    if (error) throw error;
    return result;
  }
}

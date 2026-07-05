import { getSupabase } from '@/lib/supabase';
import type { Nicho, EstadoNicho, Pabellon, PabellonConNichos } from '@/types';

export interface FiltrosNicho {
  busqueda?: string;
  estado?: EstadoNicho | 'todos';
  limit?: number;
  offset?: number;
}

export interface PaginacionResultado<T> {
  data: T[];
  total: number;
}

export class DAONicho {
  private get db() {
    return getSupabase().from('Nicho');
  }

  async listar(): Promise<Nicho[]> {
    const { data, error } = await (this.db as any)
      .select('*, pabellon:Pabellon(*)')
      .order('idPabellon')
      .order('fila')
      .order('numero');
    if (error) throw error;
    return data ?? [];
  }

  async listarConPaginacion(
    filtros: FiltrosNicho
  ): Promise<PaginacionResultado<Nicho>> {
    let query = (this.db as any)
      .select('*, pabellon:Pabellon(*)', { count: 'exact' });

    if (filtros.estado && filtros.estado !== 'todos') {
      query = query.eq('estado', filtros.estado);
    }

    if (filtros.busqueda) {
      const q = filtros.busqueda;
      const pabellones = await (getSupabase().from('Pabellon') as any)
        .select('idPabellon')
        .ilike('nombre', `%${q}%`);
      const idsPab = (pabellones.data ?? []).map((p: any) => p.idPabellon);

      const num = parseInt(q, 10);
      if (!isNaN(num)) {
        query = query.or(
          `fila.ilike.%${q}%,numero.eq.${num}${idsPab.length ? `,idPabellon.in.(${idsPab.join(',')})` : ''}`
        );
      } else {
        query = query.or(
          `fila.ilike.%${q}%${idsPab.length ? `,idPabellon.in.(${idsPab.join(',')})` : ''}`
        );
      }
    }

    const limit = filtros.limit ?? 50;
    const offset = filtros.offset ?? 0;

    const { data, error, count } = await query
      .order('idPabellon')
      .order('fila')
      .order('numero')
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return { data: data ?? [], total: count ?? 0 };
  }

  async listarPorPabellon(): Promise<PabellonConNichos[]> {
    const { data: pabellones, error: errP } = await (
      getSupabase().from('Pabellon') as any
    )
      .select('*')
      .order('idPabellon');
    if (errP) throw errP;

    const { data: nichos, error: errN } = await (this.db as any)
      .select('*')
      .order('fila')
      .order('numero');
    if (errN) throw errN;

    return (pabellones ?? []).map((p: Pabellon) => ({
      ...p,
      nichos: (nichos ?? []).filter(
        (n: Nicho) => n.idPabellon === p.idPabellon
      ),
    }));
  }

  async obtenerPorId(id: number): Promise<Nicho | null> {
    const { data, error } = await (this.db as any)
      .select('*, pabellon:Pabellon(*)')
      .eq('idNicho', id)
      .single();
    if (error) return null;
    return data;
  }

  async crear(
    nicho: Omit<Nicho, 'idNicho' | 'estado' | 'pabellon'>
  ): Promise<Nicho> {
    const { data, error } = await (this.db as any)
      .insert({ ...nicho, estado: 'Disponible' })
      .select('*, pabellon:Pabellon(*)')
      .single();
    if (error) throw error;
    return data;
  }

  async actualizar(
    id: number,
    data: Partial<Pick<Nicho, 'idPabellon' | 'fila' | 'numero' | 'estado'>>
  ): Promise<Nicho> {
    const { data: result, error } = await (this.db as any)
      .update(data)
      .eq('idNicho', id)
      .select('*, pabellon:Pabellon(*)')
      .single();
    if (error) throw error;
    return result;
  }

  async actualizarEstado(id: number, estado: EstadoNicho): Promise<void> {
    const { error } = await (this.db as any)
      .update({ estado })
      .eq('idNicho', id);
    if (error) throw error;
  }

  async listarPorIdPabellon(idPabellon: number): Promise<Nicho[]> {
    const { data, error } = await (this.db as any)
      .select('*')
      .eq('idPabellon', idPabellon)
      .order('fila')
      .order('numero');
    if (error) throw error;
    return data ?? [];
  }

  async eliminar(id: number): Promise<void> {
    const { error } = await (this.db as any)
      .delete()
      .eq('idNicho', id);
    if (error) throw error;
  }
}

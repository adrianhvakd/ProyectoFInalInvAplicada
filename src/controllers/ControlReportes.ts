import { getSupabase } from '@/lib/supabase';

export interface ResumenPabellon {
  idPabellon: number;
  nombre: string;
  disponibles: number;
  ocupados: number;
  vencidos: number;
  mantenimiento: number;
  asignados: number;
  total: number;
}

export interface PagoPeriodo {
  idPago: number;
  idAlquiler: number;
  montoCalculado: number;
  fechaPago: string;
  estado: string;
}

export interface ResumenMensual {
  mes: string;
  cantidad: number;
  total: number;
}

export class ControlReportes {
  async resumenPabellones(): Promise<ResumenPabellon[]> {
    const { data: pabellones, error: errP } = await (getSupabase().from('Pabellon') as any)
      .select('*')
      .order('idPabellon');
    if (errP) throw errP;
    const { data: nichos, error: errN } = await (getSupabase().from('Nicho') as any)
      .select('*');
    if (errN) throw errN;

    return (pabellones ?? []).map((p: any) => {
      const ns = (nichos ?? []).filter((n: any) => n.idPabellon === p.idPabellon);
      return {
        idPabellon: p.idPabellon,
        nombre: p.nombre,
        disponibles: ns.filter((n: any) => n.estado === 'Disponible').length,
        ocupados: ns.filter((n: any) => n.estado === 'Ocupado').length,
        vencidos: ns.filter((n: any) => n.estado === 'Vencido').length,
        mantenimiento: ns.filter((n: any) => n.estado === 'Mantenimiento').length,
        asignados: ns.filter((n: any) => n.estado === 'Asignado').length,
        total: ns.length,
      };
    });
  }

  async alquileresFiltrados(estado?: string): Promise<any[]> {
    let query = (getSupabase().from('Alquiler') as any)
      .select('*, nicho:Nicho(*), doliente:Doliente(*), difunto:Difunto(*)')
      .order('fechaVencimiento');
    if (estado) query = query.eq('estado', estado);
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  }

  async recaudacionPorPeriodo(desde: string, hasta: string): Promise<PagoPeriodo[]> {
    const { data, error } = await (getSupabase().from('Pago') as any)
      .select('*, alquiler:Alquiler(*)')
      .gte('fechaPago', desde)
      .lte('fechaPago', hasta)
      .order('fechaPago');
    if (error) throw error;
    return data ?? [];
  }

  async resumenMensual(): Promise<ResumenMensual[]> {
    const { data, error } = await (getSupabase().from('Pago') as any)
      .select('*')
      .order('fechaPago', { ascending: false });
    if (error) throw error;

    const meses: Record<string, { cantidad: number; total: number }> = {};
    for (const p of data ?? []) {
      const mes = p.fechaPago ? p.fechaPago.substring(0, 7) : 'desconocido';
      if (!meses[mes]) meses[mes] = { cantidad: 0, total: 0 };
      meses[mes].cantidad++;
      meses[mes].total += Number(p.montoCalculado);
    }
    return Object.entries(meses)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([mes, v]) => ({ mes, cantidad: v.cantidad, total: v.total }));
  }
}

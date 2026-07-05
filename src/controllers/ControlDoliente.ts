import { DAODoliente } from '@/dao/DAODoliente';
import type { Doliente, Difunto } from '@/types';

export interface ResultadoBusqueda {
  encontrado: boolean;
  doliente?: Doliente;
}

export class ControlDoliente {
  private dao: DAODoliente;

  constructor() {
    this.dao = new DAODoliente();
  }

  async listar(): Promise<Doliente[]> {
    return this.dao.listar();
  }

  async buscarPorCI(ci: string): Promise<ResultadoBusqueda> {
    const doliente = await this.dao.buscarPorCI(ci);
    return { encontrado: !!doliente, doliente: doliente ?? undefined };
  }

  async crearDoliente(data: Omit<Doliente, 'idDoliente'>): Promise<Doliente> {
    const existente = await this.dao.buscarPorCI(data.ci);
    if (existente) {
      throw new Error(`Ya existe un doliente con el CI ${data.ci}: ${existente.nombreCompleto}`);
    }
    return this.dao.crear(data);
  }

  async crearDifunto(data: Omit<Difunto, 'idDifunto'>): Promise<Difunto> {
    return this.dao.crearDifunto(data);
  }

  async actualizar(id: number, data: Partial<Omit<Doliente, 'idDoliente'>>): Promise<Doliente> {
    return this.dao.actualizar(id, data);
  }

  async eliminar(id: number): Promise<void> {
    return this.dao.eliminar(id);
  }
}

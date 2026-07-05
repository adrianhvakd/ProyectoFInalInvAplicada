import { DAOAlquiler } from '@/dao/DAOAlquiler';
import { ControlNicho } from './ControlNicho';
import type { Alquiler } from '@/types';

export class ControlAlquiler {
  private dao: DAOAlquiler;
  private controlNicho: ControlNicho;

  constructor() {
    this.dao = new DAOAlquiler();
    this.controlNicho = new ControlNicho();
  }

  async registrar(data: {
    idNicho: number;
    idDoliente: number;
    idDifunto: number;
    fechaInicio: string;
    fechaVencimiento: string;
  }): Promise<Alquiler> {
    const disponible = await this.controlNicho.verificarDisponibilidad(
      data.idNicho
    );
    if (!disponible) {
      throw new Error(`El nicho ${data.idNicho} no está disponible`);
    }
    return this.guardarAlquiler(data);
  }

  async guardarAlquiler(data: {
    idNicho: number;
    idDoliente: number;
    idDifunto: number;
    fechaInicio: string;
    fechaVencimiento: string;
  }): Promise<Alquiler> {
    const alquiler = await this.dao.insertar(data);

    const diff = Math.ceil(
      (new Date(data.fechaVencimiento).getTime() - Date.now()) / 86400000
    );
    if (diff <= 30) {
      await this.dao.actualizarEstado(alquiler.idAlquiler, 'ProximoAVencer');
    }

    return alquiler;
  }

  async listarAlquileres(): Promise<Alquiler[]> {
    return this.dao.listar();
  }

  async actualizarEstadoAlquiler(id: number, estado: 'Activo' | 'ProximoAVencer' | 'Vencido' | 'Finalizado' | 'Renovado'): Promise<void> {
    await this.dao.actualizarEstado(id, estado);
  }

  async alertasProximoVencer(): Promise<Alquiler[]> {
    return this.dao.proximosAVencer(30);
  }
}

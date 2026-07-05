import { DAOPago } from '@/dao/DAOPago';
import { DAOAlquiler } from '@/dao/DAOAlquiler';
import { DAONicho } from '@/dao/DAONicho';
import { CalculadoraCosto } from './CalculadoraCosto';
import type { Pago, Boleta } from '@/types';

export class ControlPago {
  private dao: DAOPago;
  private daoAlquiler: DAOAlquiler;
  private daoNicho: DAONicho;

  constructor() {
    this.dao = new DAOPago();
    this.daoAlquiler = new DAOAlquiler();
    this.daoNicho = new DAONicho();
  }

  async calcularCosto(idAlquiler: number): Promise<number> {
    const alquiler = await this.daoAlquiler.obtenerPorId(idAlquiler);
    if (!alquiler) throw new Error(`Alquiler ${idAlquiler} no encontrado`);

    const nicho = await this.daoNicho.obtenerPorId(alquiler.idNicho);
    if (!nicho) throw new Error(`Nicho ${alquiler.idNicho} no encontrado`);

    return CalculadoraCosto.calcular(nicho.fila);
  }

  async confirmarPago(id: number): Promise<void> {
    await this.dao.actualizarEstado(id, 'Confirmado');
  }

  async listarPagos(): Promise<Pago[]> {
    return this.dao.listar();
  }

  async generarBoleta(idPago: number): Promise<Boleta> {
    return this.dao.insertarBoleta({
      idPago,
      fechaEmision: new Date().toISOString().split('T')[0],
      detalle: `Boleta de pago generada para el pago ID ${idPago}`,
    });
  }

  async guardarPago(data: {
    idAlquiler: number;
    fechaPago: string;
  }): Promise<{ pago: Pago; boleta: Boleta }> {
    const montoCalculado = await this.calcularCosto(data.idAlquiler);
    const pago = await this.dao.insertar({
      idAlquiler: data.idAlquiler,
      montoCalculado,
      fechaPago: data.fechaPago,
    });
    const boleta = await this.generarBoleta(pago.idPago);
    return { pago, boleta };
  }
}

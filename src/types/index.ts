export type EstadoNicho = 'Disponible' | 'Asignado' | 'Mantenimiento' | 'Ocupado' | 'Vencido';
export type EstadoAlquiler = 'Creado' | 'Activo' | 'ProximoAVencer' | 'Vencido' | 'Finalizado' | 'Renovado';
export type EstadoPago = 'Pendiente' | 'Pagado' | 'Confirmado' | 'Anulado';

export interface Pabellon {
  idPabellon: number;
  nombre: string;
  ubicacion?: string;
}

export interface PabellonConNichos extends Pabellon {
  nichos: Nicho[];
}

export interface Nicho {
  idNicho: number;
  idPabellon: number;
  fila: string;
  numero: number;
  estado: EstadoNicho;
  pabellon?: Pabellon;
}

export interface Doliente {
  idDoliente: number;
  nombreCompleto: string;
  ci: string;
  telefono: string;
  direccion?: string;
}

export interface Difunto {
  idDifunto: number;
  nombreCompleto: string;
  ci?: string;
  fechaFallecimiento?: string;
  idDoliente?: number;
}

export interface Alquiler {
  idAlquiler: number;
  idNicho: number;
  idDoliente: number;
  idDifunto: number;
  fechaInicio: string;
  fechaVencimiento: string;
  estado: EstadoAlquiler;
  nicho?: Nicho;
  doliente?: Doliente;
  difunto?: Difunto;
}

export interface Pago {
  idPago: number;
  idAlquiler: number;
  montoCalculado: number;
  fechaPago: string;
  estado: EstadoPago;
  alquiler?: Alquiler;
  boleta?: Boleta;
}

export interface Boleta {
  idBoleta: number;
  idPago: number;
  fechaEmision: string;
  detalle?: string;
  pago?: Pago;
}

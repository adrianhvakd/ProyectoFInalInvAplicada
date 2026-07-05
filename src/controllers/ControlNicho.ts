import { DAONicho, FiltrosNicho } from '@/dao/DAONicho';
import type { Nicho, EstadoNicho, PabellonConNichos } from '@/types';

const TRANSICIONES_VALIDAS: Record<EstadoNicho, EstadoNicho[]> = {
  Disponible: ['Asignado', 'Mantenimiento'],
  Asignado: ['Ocupado', 'Disponible'],
  Mantenimiento: ['Disponible'],
  Ocupado: ['Vencido', 'Disponible'],
  Vencido: ['Disponible', 'Mantenimiento'],
};

export interface NichoVista {
  idNicho: number;
  fila: string;
  numero: number;
  estado: EstadoNicho;
  color: string;
  badge: string;
  tooltip: string;
  pabellonNombre?: string;
}

const COLORES: Record<EstadoNicho, { fill: string; badge: string }> = {
  Disponible: {
    fill: 'bg-success text-success-content',
    badge: 'badge-success',
  },
  Ocupado: { fill: 'bg-error text-error-content', badge: 'badge-error' },
  Vencido: {
    fill: 'bg-warning text-warning-content',
    badge: 'badge-warning',
  },
  Asignado: { fill: 'bg-info text-info-content', badge: 'badge-info' },
  Mantenimiento: {
    fill: 'bg-neutral text-neutral-content',
    badge: 'badge-neutral',
  },
};

export interface ResultadoPaginado {
  nichos: NichoVista[];
  total: number;
  pagina: number;
  porPagina: number;
}

export class ControlNicho {
  private dao: DAONicho;

  constructor() {
    this.dao = new DAONicho();
  }

  formatearParaVista(nichos: Nicho[]): NichoVista[] {
    return nichos.map((n) => {
      const c = COLORES[n.estado] ?? {
        fill: 'bg-base-300',
        badge: 'badge-ghost',
      };
      return {
        idNicho: n.idNicho,
        fila: n.fila,
        numero: n.numero,
        estado: n.estado,
        color: c.fill,
        badge: c.badge,
        tooltip: `Nicho #${n.idNicho} | Fila ${n.fila}-N°${n.numero} | ${n.estado}`,
        pabellonNombre: n.pabellon?.nombre,
      };
    });
  }

  async verificarDisponibilidad(idNicho: number): Promise<boolean> {
    const nicho = await this.dao.obtenerPorId(idNicho);
    if (!nicho) throw new Error(`Nicho ${idNicho} no encontrado`);
    return nicho.estado === 'Disponible';
  }

  async consultarEstado(idNicho: number): Promise<EstadoNicho> {
    const nicho = await this.dao.obtenerPorId(idNicho);
    if (!nicho) throw new Error(`Nicho ${idNicho} no encontrado`);
    return nicho.estado;
  }

  transicionValida(desde: EstadoNicho, hasta: EstadoNicho): boolean {
    return TRANSICIONES_VALIDAS[desde]?.includes(hasta) ?? false;
  }

  async actualizarEstado(
    idNicho: number,
    estado: EstadoNicho
  ): Promise<void> {
    const actual = await this.consultarEstado(idNicho);
    if (actual === estado) return;
    if (!this.transicionValida(actual, estado)) {
      throw new Error(
        `Transición inválida: ${actual} → ${estado}. Permitidas: ${TRANSICIONES_VALIDAS[actual].join(', ')}`
      );
    }
    await this.dao.actualizarEstado(idNicho, estado);
  }

  async detectarVencimiento(): Promise<void> {
    const { DAOAlquiler } = await import('@/dao/DAOAlquiler');
    const daoAlquiler = new DAOAlquiler();
    const proximos = await daoAlquiler.proximosAVencer(0);
    const ahora = new Date();
    for (const alq of proximos) {
      const fin = new Date(alq.fechaVencimiento);
      if (ahora > fin && (alq.estado === 'Activo' || alq.estado === 'ProximoAVencer')) {
        await this.dao.actualizarEstado(alq.idNicho, 'Vencido');
      }
    }
  }

  async listarPorIdPabellon(idPabellon: number): Promise<Nicho[]> {
    return this.dao.listarPorIdPabellon(idPabellon);
  }

  async listarPorPabellon(): Promise<PabellonConNichos[]> {
    return this.dao.listarPorPabellon();
  }

  async buscarConPaginacion(
    filtros: FiltrosNicho,
    pagina: number = 1,
    porPagina: number = 20
  ): Promise<ResultadoPaginado> {
    const offset = (pagina - 1) * porPagina;
    const { data, total } = await this.dao.listarConPaginacion({
      ...filtros,
      limit: porPagina,
      offset,
    });
    return {
      nichos: this.formatearParaVista(data),
      total,
      pagina,
      porPagina,
    };
  }

  totalPaginas(total: number, porPagina: number): number {
    return Math.ceil(total / porPagina);
  }

  async crearNicho(
    data: Omit<Nicho, 'idNicho' | 'estado' | 'pabellon'>
  ): Promise<Nicho> {
    return this.dao.crear(data);
  }

  async editarNicho(
    id: number,
    data: Partial<Pick<Nicho, 'idPabellon' | 'fila' | 'numero' | 'estado'>>
  ): Promise<Nicho> {
    if (data.estado) {
      const actual = await this.consultarEstado(id);
      if (!this.transicionValida(actual, data.estado)) {
        throw new Error(
          `Transición inválida: ${actual} → ${data.estado}`
        );
      }
    }
    return this.dao.actualizar(id, data);
  }

  async eliminarNicho(id: number): Promise<void> {
    return this.dao.eliminar(id);
  }
}

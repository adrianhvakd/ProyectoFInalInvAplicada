
export class CalculadoraCosto {
  static readonly TARIFAS = {
    ALTO: 150,
    MEDIO: 100,
    BAJO: 80,
  } as const;

  static calcular(fila: string): number {
    const f = fila.toUpperCase();
    if (['A', 'B', 'C'].includes(f)) return this.TARIFAS.ALTO;
    if (['D', 'E', 'F'].includes(f)) return this.TARIFAS.MEDIO;
    if (['G', 'H', 'I'].includes(f)) return this.TARIFAS.BAJO;
    throw new Error(`Fila inválida: ${fila}. Debe ser A-I.`);
  }
}

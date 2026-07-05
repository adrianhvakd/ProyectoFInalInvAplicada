# Cementerio General de Potosí — Sistema de Gestión Administrativa

Sistema web para la gestión administrativa del Cementerio General de Potosí. Desarrollado como primera iteración funcional con Next.js 16, TypeScript, Tailwind CSS v4, daisyUI 5 y Supabase.

## Stack tecnológico

| Capa          | Tecnología                                                   |
| ------------- | ------------------------------------------------------------ |
| Framework     | Next.js 16.2.10 (App Router, Turbopack)                      |
| Lenguaje      | TypeScript 5                                                 |
| Estilos       | Tailwind CSS 4 + daisyUI 5.6.13 + lucide-react (iconos)     |
| Base de datos | PostgreSQL vía Supabase (cliente `@supabase/supabase-js`)    |
| PDF           | jsPDF + jspdf-autotable (data-driven, sin captura de DOM)    |

## Arquitectura

MVC estricto con carpetas separadas:

```
src/
├── app/              # Páginas (Presentación)
│   ├── pabellones/       # Lista + mapa de nichos por pabellón
│   ├── alquileres/       # Lista de alquileres
│   ├── dolientes/        # CRUD de dolientes
│   ├── pagos/            # Lista de pagos con boletas
│   └── nichos/           # Vista global de nichos
├── controllers/      # Lógica de negocio (Control)
├── dao/              # Acceso a datos (DAO)
├── components/       # Componentes reutilizables
│   ├── BotonReportes.tsx
│   └── Sidebar.tsx
├── lib/
│   ├── supabase.ts       # Cliente Supabase lazy
│   └── generarPDF.ts     # Generación de PDF con jsPDF + autoTable
└── types/
    └── index.ts          # Interfaces TypeScript
```

## Base de datos

El archivo `DB.sql` contiene el DDL completo e idempotente con 7 tablas y 3 ENUMs.

### Esquema

| Tabla       | Propósito                            |
| ----------- | ------------------------------------ |
| `Pabellon`  | Pabellones del cementerio           |
| `Nicho`     | Nichos individuales por pabellón     |
| `Doliente`  | Personas responsables (dolientes)    |
| `Difunto`   | Personas fallecida (difuntos)        |
| `Alquiler`  | Contratos de alquiler de nichos      |
| `Pago`      | Pagos realizados                     |
| `Boleta`    | Boletas emitidas por pago            |

### ENUMs de estado

- **Nicho**: `Disponible`, `Asignado`, `Mantenimiento`, `Ocupado`, `Vencido`
- **Alquiler**: `Creado`, `Activo`, `ProximoAVencer`, `Vencido`, `Finalizado`, `Renovado`
- **Pago**: `Pendiente`, `Pagado`, `Confirmado`, `Anulado`

### Transiciones de estado (validadas en código)

```
Nicho:
  Disponible → Asignado → Ocupado → Vencido
  Disponible → Mantenimiento
  Ocupado → Mantenimiento
  Vencido → Disponible
  (cualquiera → Disponible)

Alquiler:
  Creado → Activo, Finalizado
  Activo → ProximoAVencer, Vencido, Finalizado, Renovado
  ProximoAVencer → Vencido, Finalizado, Renovado, Activo
  Vencido → Finalizado, Renovado
  Finalizado → (ninguna)
  Renovado → Activo
```

### RLS

Deshabilitado en todas las tablas (entorno de desarrollo).

### Costos por fila

| Filas | Costo  |
| ----- | ------ |
| A–C   | 150 Bs |
| D–F   | 100 Bs |
| G–I   | 80 Bs  |

### Período de alquiler

5 años por defecto.

## Módulos

### Pabellones (`/pabellones`)

- Lista de pabellones con CRUD (modal)
- Vista de detalle (`/pabellones/[id]`) con mapa de nichos en cuadrícula (filas A–I × columnas 1–12)
- Colores disponibles: Verde = Disponible, Rojo = Ocupado, Amarillo = Vencido
- Click en nicho: modal de acciones (Iniciar alquiler, Cambiar a Mantenimiento, Volver a Disponible)
- Generación masiva de nichos por columnas
- Wizard de alquiler en 5 pasos: Nicho → Doliente → Difunto → Pago → Boleta

### Dolientes (`/dolientes`)

- Tabla CRUD con búsqueda
- Validación de CI duplicado al crear
- Inline creation dentro del wizard de alquiler

### Alquileres (`/alquileres`)

- Lista de todos los alquileres
- Banner de alerta para alquileres próximos a vencer (≤30 días)

### Pagos (`/pagos`)

- Lista de pagos con estado y monto
- Modal de boleta con descarga PDF
- Vencimiento detectado en tiempo real al cargar la cuadrícula

### Reportes (botón flotante)

- **Pabellones**: Nichos por estado (resumen)
- **Alquileres**: Próximos a vencer, Activos, Vencidos
- **Dolientes**: Listado completo
- **Pagos**: Recaudación por período, Resumen mensual
- Los reportes se muestran en modal y se descargan como PDF con `jsPDF` + `jspdf-autotable`

### PDF generados

- **Boleta de Alquiler**: al completar el wizard, descarga PDF con datos del alquiler y monto.
- **Boleta de Pago**: desde la tabla de pagos, descarga PDF con datos del pago.
- **Reportes**: todos los reportes se pueden descargar como PDF con tabla estilizada.

## Sidebar

Cuatro secciones con iconos `lucide-react` y resaltado de la página activa:

- Pabellones
- Dolientes
- Alquileres
- Pagos

## Instalación y configuración

```bash
# 1. Clonar el repositorio
git clone <repo>
cd cementerio-gestion

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env.local
# Editar .env.local con las credenciales de Supabase:
#   NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
#   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...

# 4. Ejecutar DB.sql en la consola SQL de Supabase

# 5. Iniciar servidor de desarrollo
npm run dev

# 6. Abrir http://localhost:3000
```

## Scripts disponibles

| Comando         | Descripción                    |
| --------------- | ------------------------------ |
| `npm run dev`   | Inicia servidor de desarrollo  |
| `npm run build` | Compila para producción        |
| `npm run start` | Inicia servidor de producción  |
| `npm run lint`  | Ejecuta ESLint                 |

## Licencia

Uso interno — Municipalidad de Potosí.

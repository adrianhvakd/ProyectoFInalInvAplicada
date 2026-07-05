import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ResumenPabellon } from '@/controllers/ControlReportes';



export function generarPDFBoleta(opts: {
  titulo: string;
  campos: [string, string][];
  montoLabel: string;
  monto: string;
  nombreArchivo: string;
}) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageW = doc.internal.pageSize.getWidth();


  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('CEMENTERIO GENERAL DE POTOSÍ', pageW / 2, 22, { align: 'center' });
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(opts.titulo, pageW / 2, 30, { align: 'center' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text(`Emisión: ${new Date().toLocaleDateString('es-BO')}`, pageW - 20, 38, { align: 'right' });
  doc.setFont('helvetica', 'normal');

  doc.setDrawColor(0);
  doc.setLineWidth(0.5);
  doc.line(15, 42, pageW - 15, 42);

  autoTable(doc, {
    startY: 48,
    head: [['Campo', 'Valor']],
    body: opts.campos.map(([label, value]) => [label, value]),
    theme: 'grid',
    headStyles: {
      fillColor: [30, 58, 95],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 10,
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 50, fontStyle: 'bold', fontSize: 10 },
      1: { cellWidth: 90, fontSize: 10 },
    },
    styles: {
      cellPadding: 3,
      lineColor: [0, 0, 0],
      lineWidth: 0.3,
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 0) {
        data.cell.styles.textColor = [80, 80, 80];
      }
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY || 48;
  autoTable(doc, {
    startY: finalY + 2,
    head: [],
    body: [[opts.montoLabel, opts.monto]],
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 95], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 50, fontStyle: 'bold', fontSize: 12, halign: 'right' },
      1: { cellWidth: 90, fontStyle: 'bold', fontSize: 14, halign: 'center' },
    },
    styles: {
      cellPadding: 5,
      lineColor: [0, 0, 0],
      lineWidth: 0.5,
      textColor: [30, 58, 95],
    },
  });

  const footerY = (doc as any).lastAutoTable.finalY || finalY;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text('Documento generado electrónicamente — Sistema de Gestión Administrativa', pageW / 2, footerY + 15, { align: 'center' });

  doc.save(`${opts.nombreArchivo}.pdf`);
}



type ReportData = {
  tipo: string;
  data: any[];
  titulo?: string;
  total?: number;
};

export function generarPDFReporte(reporte: ReportData) {
  const doc = new jsPDF('l', 'mm', 'letter');
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('CEMENTERIO GENERAL DE POTOSÍ', pageW / 2, 18, { align: 'center' });
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(reporte.titulo || 'Reporte', pageW / 2, 26, { align: 'center' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text(`Generado: ${new Date().toLocaleDateString('es-BO')}`, 10, 34);
  doc.setFont('helvetica', 'normal');

  const startY = 40;

  if (reporte.tipo === 'resumen-pabellones') {
    const rows = (reporte.data as ResumenPabellon[]).map((r) => [
      r.nombre, r.disponibles, r.ocupados, r.vencidos, r.mantenimiento, r.asignados, r.total,
    ]);

    autoTable(doc, {
      startY,
      head: [['Pabellón', 'Disponible', 'Ocupado', 'Vencido', 'Mantenimiento', 'Asignado', 'Total']],
      body: rows,
      theme: 'grid',
      headStyles: {
        fillColor: [30, 58, 95],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 10,
        halign: 'center',
      },
      columnStyles: {
        0: { cellWidth: 70, fontStyle: 'bold' },
        1: { cellWidth: 30, halign: 'center' },
        2: { cellWidth: 30, halign: 'center' },
        3: { cellWidth: 30, halign: 'center' },
        4: { cellWidth: 35, halign: 'center' },
        5: { cellWidth: 30, halign: 'center' },
        6: { cellWidth: 30, halign: 'center', fontStyle: 'bold' },
      },
      didParseCell(data) {
        if (data.section === 'body') {
          const col = data.column.index;
          const val = data.cell.raw as number;
          if (col === 1 && val > 0) {
            data.cell.styles.textColor = [22, 163, 74];
            data.cell.styles.fontStyle = 'bold';
          } else if (col === 2 && val > 0) {
            data.cell.styles.textColor = [220, 38, 38];
            data.cell.styles.fontStyle = 'bold';
          } else if (col === 3 && val > 0) {
            data.cell.styles.textColor = [180, 83, 9];
            data.cell.styles.fontStyle = 'bold';
          }
        }
      },
      styles: { fontSize: 9, cellPadding: 3, lineColor: [0, 0, 0], lineWidth: 0.3 },
    });
  }

  if (reporte.tipo === 'alquileres') {
    const rows = (reporte.data as any[]).map((a) => [
      a.idAlquiler ?? '-',
      a.nicho ? `${a.nicho.fila}-${a.nicho.numero}` : a.fila ? `${a.fila}-${a.numero}` : '-',
      a.doliente?.nombreCompleto || a.nombreCompleto || '-',
      a.fechaInicio ?? '-',
      a.fechaVencimiento ?? '-',
      a.estado ?? '-',
    ]);

    autoTable(doc, {
      startY,
      head: [['ID', 'Nicho', 'Doliente', 'Inicio', 'Vencimiento', 'Estado']],
      body: rows,
      theme: 'grid',
      headStyles: {
        fillColor: [30, 58, 95],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 9,
        halign: 'center',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 25 },
        1: { halign: 'center', cellWidth: 30 },
        2: { cellWidth: 70 },
        3: { halign: 'center', cellWidth: 35 },
        4: { halign: 'center', cellWidth: 35 },
        5: { halign: 'center', cellWidth: 30 },
      },
      didParseCell(data) {
        if (data.section === 'body' && data.column.index === 5) {
          const estado = (data.cell.raw as string) || '';
          if (estado === 'Vencido') data.cell.styles.textColor = [220, 38, 38];
          else if (estado === 'ProximoAVencer') data.cell.styles.textColor = [180, 83, 9];
          else if (estado === 'Activo') data.cell.styles.textColor = [22, 163, 74];
        }
      },
      styles: { fontSize: 8, cellPadding: 2, lineColor: [0, 0, 0], lineWidth: 0.3 },
    });
  }

  if (reporte.tipo === 'dolientes') {
    const rows = (reporte.data as any[]).map((d) => [
      d.idDoliente, d.nombreCompleto, d.ci, d.telefono, d.direccion ?? '-',
    ]);

    autoTable(doc, {
      startY,
      head: [['ID', 'Nombre Completo', 'CI', 'Teléfono', 'Dirección']],
      body: rows,
      theme: 'grid',
      headStyles: {
        fillColor: [30, 58, 95],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 9,
        halign: 'center',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 20 },
        1: { cellWidth: 80 },
        2: { halign: 'center', cellWidth: 40 },
        3: { halign: 'center', cellWidth: 40 },
        4: { cellWidth: 60 },
      },
      styles: { fontSize: 8, cellPadding: 2, lineColor: [0, 0, 0], lineWidth: 0.3 },
    });
  }

  if (reporte.tipo === 'recaudacion') {
    const rows = (reporte.data as any[]).map((p) => [
      p.idPago, p.idAlquiler, `${Number(p.montoCalculado).toFixed(2)} Bs`, p.fechaPago, p.estado,
    ]);

    autoTable(doc, {
      startY,
      head: [['ID Pago', 'ID Alquiler', 'Monto', 'Fecha', 'Estado']],
      body: rows,
      theme: 'grid',
      headStyles: {
        fillColor: [30, 58, 95],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 10,
        halign: 'center',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 30 },
        1: { halign: 'center', cellWidth: 35 },
        2: { halign: 'center', cellWidth: 35, fontStyle: 'bold' },
        3: { halign: 'center', cellWidth: 40 },
        4: { halign: 'center', cellWidth: 30 },
      },
      didParseCell(data) {
        if (data.section === 'body' && data.column.index === 4) {
          const est = (data.cell.raw as string) || '';
          if (est === 'Confirmado') data.cell.styles.textColor = [22, 163, 74];
          else if (est === 'Anulado') data.cell.styles.textColor = [220, 38, 38];
          else if (est === 'Pagado') data.cell.styles.textColor = [30, 64, 175];
        }
      },
      styles: { fontSize: 9, cellPadding: 3, lineColor: [0, 0, 0], lineWidth: 0.3 },
    });

    if (reporte.total !== undefined) {
      const finalY = (doc as any).lastAutoTable.finalY || startY;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(`Total: ${reporte.total.toFixed(2)} Bs`, pageW - 30, finalY + 12, { align: 'right' });
    }
  }

  if (reporte.tipo === 'resumen-mensual') {
    const rows = (reporte.data as any[]).map((m) => [m.mes, m.cantidad, `${m.total.toFixed(2)} Bs`]);

    autoTable(doc, {
      startY,
      head: [['Mes', 'Cantidad', 'Total']],
      body: rows,
      theme: 'grid',
      headStyles: {
        fillColor: [30, 58, 95],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 10,
        halign: 'center',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 50, fontStyle: 'bold' },
        1: { halign: 'center', cellWidth: 35 },
        2: { halign: 'center', cellWidth: 50, fontStyle: 'bold' },
      },
      styles: { fontSize: 9, cellPadding: 3, lineColor: [0, 0, 0], lineWidth: 0.3 },
    });
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'italic');
    doc.text(`Página ${i} de ${pageCount}`, pageW / 2, pageH - 10, { align: 'center' });
    doc.text('Sistema de Gestión Administrativa — Cementerio General de Potosí', pageW / 2, pageH - 5, { align: 'center' });
  }

  doc.save(`reporte-${Date.now()}.pdf`);
}

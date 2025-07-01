import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { Fiado } from './types'

declare module 'jspdf' {
  interface jsPDF {
    lastAutoTable?: {
      finalY: number
    }
  }
}

export function exportarFiadoPDF(fiado: Fiado) {
  const doc = new jsPDF()
  
  // Configurar colores
  const primaryColor = [41, 128, 185] // Azul
  const secondaryColor = [52, 73, 94] // Gris oscuro
  const lightGray = [236, 240, 241] // Gris claro
  const successColor = [39, 174, 96] // Verde
  const warningColor = [230, 126, 34] // Naranja
  
  // Encabezado con fondo de color
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.rect(0, 0, 210, 40, 'F')
  
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text('LICORERA EL ESTANCO', 105, 18, { align: 'center' })
  
  doc.setFontSize(16)
  doc.setFont('helvetica', 'normal')
  doc.text('FACTURA DE FIADO', 105, 27, { align: 'center' })
  
  doc.setFontSize(10)
  doc.text(`No. ${Date.now().toString().slice(-6)}`, 105, 34, { align: 'center' })
  
  // Resetear color de texto
  doc.setTextColor(0, 0, 0)
  
  // Información del cliente en caja
  doc.setFillColor(lightGray[0], lightGray[1], lightGray[2])
  doc.rect(14, 50, 182, 25, 'F')
  doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.rect(14, 50, 182, 25, 'S')
  
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('INFORMACIÓN DEL CLIENTE', 16, 59)
  
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.text(`Cliente: ${fiado.nombre}`, 16, 67)
  doc.text(`Fecha: ${new Date().toLocaleString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })}`, 16, 72)
  
  // Tabla de productos con estilos mejorados
  autoTable(doc, {
    startY: 85,
    head: [['Producto', 'Cantidad', 'Valor Unitario', 'Subtotal', 'Abonado']],
    body: fiado.productos.map(p => [
      p.producto,
      p.cantidad.toString(),
      `$${p.valorUnitario.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      `$${(p.valorUnitario * p.cantidad).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      `$${(p.abonado || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    ]),
    headStyles: {
      fillColor: [primaryColor[0], primaryColor[1], primaryColor[2]],
      textColor: [255, 255, 255],
      fontSize: 11,
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 10,
      cellPadding: 6
    },
    alternateRowStyles: {
      fillColor: [249, 249, 249]
    },
    columnStyles: {
      0: { halign: 'left', cellWidth: 50 },
      1: { halign: 'center', cellWidth: 25 },
      2: { halign: 'right', cellWidth: 35 },
      3: { halign: 'right', cellWidth: 35, fontStyle: 'bold' },
      4: { halign: 'right', cellWidth: 35, textColor: [successColor[0], successColor[1], successColor[2]] }
    },
    margin: { left: 14, right: 14 }
  })
  
  // Obtener la posición Y final de la tabla de forma segura
  const finalY = doc.lastAutoTable?.finalY || 150
  
  // Calcular totales
  const total = fiado.productos.reduce(
    (acc, p) => acc + p.valorUnitario * p.cantidad,
    0
  )
  const abonado = fiado.productos.reduce((acc, p) => acc + (p.abonado || 0), 0)
  const pendiente = total - abonado
  
  // Sección de totales con mejor diseño
  const totalesStartY = finalY + 20
  
  // Fondo para la sección de totales
  doc.setFillColor(lightGray[0], lightGray[1], lightGray[2])
  doc.rect(110, totalesStartY - 5, 86, 50, 'F')
  doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.rect(110, totalesStartY - 5, 86, 50, 'S')
  
  // Total
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2])
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text('TOTAL:', 115, totalesStartY + 5)
  doc.setTextColor(0, 0, 0)
  doc.setFont('helvetica', 'normal')
  doc.text(`$${total.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 191, totalesStartY + 5, { align: 'right' })
  
  // Abonado
  doc.setTextColor(successColor[0], successColor[1], successColor[2])
  doc.setFont('helvetica', 'bold')
  doc.text('ABONADO:', 115, totalesStartY + 15)
  doc.setFont('helvetica', 'normal')
  doc.text(`$${abonado.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 191, totalesStartY + 15, { align: 'right' })
  
  // Línea separadora
  doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.setLineWidth(0.5)
  doc.line(115, totalesStartY + 20, 191, totalesStartY + 20)
  
  // Pendiente
  const pendienteColor = pendiente > 0 ? warningColor : successColor
  doc.setTextColor(pendienteColor[0], pendienteColor[1], pendienteColor[2])
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('PENDIENTE:', 115, totalesStartY + 30)
  doc.setFontSize(16)
  doc.text(`$${pendiente.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 191, totalesStartY + 30, { align: 'right' })
  
  // Estado del fiado
  doc.setTextColor(128, 128, 128)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'italic')
  const estadoTexto = pendiente === 0 ? 'PAGADO COMPLETAMENTE' : 'PAGO PENDIENTE'
  doc.text(`Estado: ${estadoTexto}`, 115, totalesStartY + 40)
  
  // Pie de página
  doc.setTextColor(128, 128, 128)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'italic')
  doc.text('Gracias por su confianza - Licorera El Estanco', 105, totalesStartY + 65, { align: 'center' })
  doc.text('Esta factura es un comprobante de crédito', 105, totalesStartY + 70, { align: 'center' })
  
  // Línea decorativa en el pie
  doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2])
  doc.setLineWidth(0.5)
  doc.line(14, totalesStartY + 55, 196, totalesStartY + 55)
  
  // Guardar el PDF con nombre más descriptivo
  const fechaFormateada = new Date().toISOString().split('T')[0]
  doc.save(`factura_fiado_${fiado.nombre.replace(/\s+/g, '_')}_${fechaFormateada}.pdf`)
}
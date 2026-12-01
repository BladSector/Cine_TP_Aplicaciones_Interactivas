package com.tp.cine.escritorio.comun.dialogos;

import com.fasterxml.jackson.databind.JsonNode;

import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JScrollPane;
import javax.swing.JTextArea;
import javax.swing.JTable;
import javax.swing.table.DefaultTableModel;
import java.awt.BorderLayout;
import java.awt.Dimension;
import java.awt.Component;
import java.awt.GridLayout;
import java.util.Optional;

public final class DialogoEstadoButaca {
    private DialogoEstadoButaca() {
    }

    public static Optional<Datos> mostrar(Component padre, String sala, String butaca, JsonNode empleados) {
        JTextArea comentario = new JTextArea(4, 24);
        comentario.setLineWrap(true);
        comentario.setWrapStyleWord(true);
        SelectorDestinatario destinatario = new SelectorDestinatario(empleados);

        JPanel formulario = new JPanel(new GridLayout(0, 2, 8, 8));
        formulario.add(new JLabel("Butaca"));
        formulario.add(new JLabel(sala + " - " + butaca));
        formulario.add(new JLabel("Comentario (opcional)"));
        formulario.add(new JScrollPane(comentario));
        formulario.add(new JLabel("Avisar a"));
        formulario.add(destinatario);

        int opcion = JOptionPane.showConfirmDialog(padre, formulario, "Marcar butaca fuera de servicio",
                JOptionPane.OK_CANCEL_OPTION, JOptionPane.WARNING_MESSAGE);
        if (opcion != JOptionPane.OK_OPTION) {
            return Optional.empty();
        }
        return Optional.of(new Datos(comentario.getText().trim(), destinatario.getEmpleadoId()));
    }

    public record Datos(String descripcion, Integer destinatarioEmpleadoId) {
    }

    public static boolean confirmarImpacto(Component padre, JsonNode impacto) {
        JsonNode ventas = impacto.path("ventasAfectadas");
        if (!ventas.isArray()) {
            JOptionPane.showMessageDialog(padre, "No se pudo verificar el impacto de la butaca.",
                    "Impacto no disponible", JOptionPane.ERROR_MESSAGE);
            return false;
        }
        JPanel panel = new JPanel(new BorderLayout(8, 8));
        JTextArea advertencia = new JTextArea(impacto.path("salaNombre").asText() + " - Butaca "
                + impacto.path("butacaNombre").asText() + "\n"
                + (ventas.isEmpty() ? "Sin entradas vendidas para funciones futuras."
                : "ATENCION: " + ventas.size() + " entrada(s) vendida(s) para funciones futuras.")
                + "\nSe marcara fuera de servicio. Las entradas y compras seguiran intactas."
                + "\nNo se cancelaran ni reubicaran automaticamente.");
        advertencia.setEditable(false);
        advertencia.setLineWrap(true);
        advertencia.setWrapStyleWord(true);
        advertencia.setOpaque(false);
        advertencia.setColumns(60);
        panel.add(advertencia, BorderLayout.NORTH);
        if (!ventas.isEmpty()) {
            DefaultTableModel modelo = new DefaultTableModel(
                    new String[]{"Compra (ticket)", "Entrada", "Funcion", "Pelicula", "Fecha", "Horario"}, 0) {
                @Override
                public boolean isCellEditable(int fila, int columna) {
                    return false;
                }
            };
            ventas.forEach(venta -> modelo.addRow(new Object[]{
                    venta.path("ticketId").isNull() ? "Sin ticket" : venta.path("ticketId").asText(),
                    venta.path("entradaId").asInt(), venta.path("funcionId").asInt(),
                    venta.path("peliculaTitulo").asText(), venta.path("fecha").asText(),
                    venta.path("horario").asText()
            }));
            JTable tabla = new JTable(modelo);
            tabla.setAutoCreateRowSorter(true);
            tabla.setAutoResizeMode(JTable.AUTO_RESIZE_OFF);
            for (int columna = 0; columna < tabla.getColumnCount(); columna++) {
                tabla.getColumnModel().getColumn(columna).setPreferredWidth(columna == 3 ? 220 : 115);
            }
            JScrollPane scroll = new JScrollPane(tabla);
            scroll.setPreferredSize(new Dimension(760, 230));
            panel.add(scroll, BorderLayout.CENTER);
        }
        Object[] opciones = {"Cancelar", ventas.isEmpty()
                ? "Marcar fuera de servicio" : "Confirmar aun con entradas vendidas"};
        return JOptionPane.showOptionDialog(padre, panel, "Confirmar mantenimiento de butaca",
                JOptionPane.DEFAULT_OPTION, JOptionPane.WARNING_MESSAGE, null, opciones, opciones[0]) == 1;
    }
}

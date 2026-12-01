package com.tp.cine.escritorio.comun.modulos;

import java.awt.Component;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import java.util.concurrent.ExecutionException;

import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JTable;
import javax.swing.JTextField;
import javax.swing.SwingWorker;
import javax.swing.table.DefaultTableModel;

import com.fasterxml.jackson.databind.JsonNode;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.tp.cine.escritorio.comun.api.TicketsApi;
import com.tp.cine.escritorio.comun.componentes.PanelConTabla;
import com.tp.cine.escritorio.comun.paneles.ConsumosPanel;
import com.tp.cine.escritorio.comun.paneles.TicketsPanel;

import static com.tp.cine.escritorio.comun.util.ConfiguradorTablas.limpiar;
import static com.tp.cine.escritorio.comun.util.ConfiguradorTablas.modelo;
import static com.tp.cine.escritorio.comun.util.ConfiguradorTablas.tabla;
import static com.tp.cine.escritorio.comun.util.DetalleHtml.campoHtml;
import static com.tp.cine.escritorio.comun.util.DetalleHtml.inicioHtml;
import static com.tp.cine.escritorio.comun.util.DetalleHtml.itemHtml;
import static com.tp.cine.escritorio.comun.util.DetalleHtml.mensajeHtml;
import static com.tp.cine.escritorio.comun.util.DetalleHtml.mensajeSecundarioHtml;
import static com.tp.cine.escritorio.comun.util.DetalleHtml.seccionHtml;
import static com.tp.cine.escritorio.comun.util.DetalleHtml.tituloHtml;
import static com.tp.cine.escritorio.comun.util.FormatoSwing.nombreEstadoTicket;

public final class VentasModulo extends ModuloSwing {
    private final TicketsApi ticketsApi;
    private final boolean empleado;
    private final DefaultTableModel modeloConsumos = modelo("ID", "Producto", "Cantidad", "Ticket", "Estado", "Subtotal", "Espectador");
    private final DefaultTableModel modeloTickets = modelo("ID", "Espectador", "Película", "Fecha", "Horario", "Sala",
            "Estado", "Entradas", "Consumos", "Productos", "Total", "Código QR");
    private final JTable consumosTabla = tabla(modeloConsumos);
    private final JTable ticketsTabla = tabla(modeloTickets);
    private final JTextField codigoQr = new JTextField(32);
    private final JTextField codigoQrConsumo = new JTextField(28);
    private final Map<Integer, JsonNode> ticketsActuales = new LinkedHashMap<>();
    private Integer ticketActualId;
    private boolean cambioEnCurso;
    private final JPanel ticketsPanel;
    private final JPanel consumosPanel;

    public VentasModulo(ClienteApi clienteApi, boolean empleado, Component padre, Consumer<String> estado) {
        super(padre, estado);
        this.ticketsApi = new TicketsApi(clienteApi);
        this.empleado = empleado;
        ticketsPanel = crearPanelTickets();
        consumosPanel = crearPanelConsumos();
        instalarDetalleDobleClick(consumosTabla, "Información del consumo",
                () -> descripcionFila(consumosTabla), "Marcar entregado", this::entregarConsumoSeleccionado);
        instalarDetalleDobleClick(ticketsTabla, "Información del ticket", this::descripcionTicketSeleccionado);
    }

    public JPanel panelTickets() {
        return ticketsPanel;
    }
    public JPanel panelConsumos() {
        return consumosPanel;
    }

    @Override
    public void recargar() {
        cargarTickets();
        cargarConsumos();
    }

    private boolean esEmpleado() {
        return empleado;
    }

    private JPanel crearPanelTickets() {
        return new TicketsPanel(
                esEmpleado(),
                ticketsTabla,
                new PanelConTabla("Tickets creados", ticketsTabla),
                codigoQr,
                ticketId -> ticketActualId = ticketId,
                this::leerQrAcceso,
                this::validarEntradasManualmente,
                this::reembolsarTicket,
                this::cargarTickets
        );
    }

    private JPanel crearPanelConsumos() {
        return new ConsumosPanel(
                new PanelConTabla("Consumos pendientes y entregados", consumosTabla),
                codigoQrConsumo,
                this::entregarConsumosPorQr,
                this::entregarConsumosManualmente,
                this::cargarConsumos
        );
    }

    private String descripcionTicketSeleccionado() {
        int filaVista = ticketsTabla.getSelectedRow();
        if (filaVista < 0) {
            return mensajeHtml("Seleccioná un ticket para ver su información.");
        }
        int fila = ticketsTabla.convertRowIndexToModel(filaVista);
        int id = ((Number) modeloTickets.getValueAt(fila, 0)).intValue();
        JsonNode ticket = ticketsActuales.get(id);
        if (ticket == null) {
            return mensajeHtml("No se encontró la información del ticket.");
        }

        StringBuilder descripcion = new StringBuilder(inicioHtml());
        descripcion.append(tituloHtml("TICKET #" + id))
                .append(campoHtml("Tipo de compra", esSoloCandy(ticket) ? "Compra de Candy" : "Entradas"))
                .append(campoHtml("Estado", nombreEstadoTicket(ticket.path("estado").asText())))
                .append(campoHtml("Espectador", ticket.path("espectadorNombre").asText()))
                .append(campoHtml("Código QR", ticket.path("codigoQR").asText()))
                .append(campoHtml("Método de pago", ticket.path("metodoDePagoResumen").asText("-")))
                .append(campoHtml("Total", "$" + ticket.path("total").asDouble()))
                .append(seccionHtml("ENTRADAS"));

        if (ticket.path("entradas").isEmpty()) {
            descripcion.append(mensajeSecundarioHtml("El ticket no contiene entradas."));
        } else {
            ticket.path("entradas").forEach(entrada -> descripcion
                    .append(itemHtml(entrada.path("pelicula").asText()))
                    .append(campoHtml("Función", entrada.path("fecha").asText()
                            + " " + entrada.path("horario").asText()))
                    .append(campoHtml("Sala y butaca", entrada.path("sala").asText()
                            + " - " + entrada.path("butaca").asText()))
                    .append(campoHtml("Estado", entrada.path("estado").asText()))
                    .append("<hr>"));
        }

        descripcion.append(seccionHtml("CONSUMOS"));
        if (ticket.path("itemsConsumo").isEmpty()) {
            descripcion.append(mensajeSecundarioHtml("El ticket no contiene consumos."));
        } else {
            ticket.path("itemsConsumo").forEach(item -> descripcion
                    .append(itemHtml(item.path("producto").asText()))
                    .append(campoHtml("Cantidad", item.path("cantidad").asInt()))
                    .append(campoHtml("Subtotal", "$" + item.path("subtotal").asDouble()))
                    .append(campoHtml("Estado", item.path("estado").asText()))
                    .append("<hr>"));
        }
        return descripcion.append("</body></html>").toString();
    }

    private void entregarConsumoSeleccionado() {
        int filaVista = consumosTabla.getSelectedRow();
        if (filaVista < 0) {
            mostrarAviso("Seleccioná primero un consumo.");
            return;
        }
        int fila = consumosTabla.convertRowIndexToModel(filaVista);
        if (!"PENDIENTE".equals(String.valueOf(modeloConsumos.getValueAt(fila, 4)))) {
            mostrarAviso("Solo se puede entregar un consumo pendiente.");
            return;
        }
        operarConsumo();
    }

    private void cargarConsumos() {
        consultar("consumos", "Cargando consumos...", ticketsApi::listarConsumos, respuesta -> {
            limpiar(modeloConsumos);
            respuesta.forEach(item -> modeloConsumos.addRow(new Object[]{
                    item.path("id").asInt(), item.path("productoNombre").asText(),
                    item.path("cantidad").asInt(), textoOpcional(item.get("ticketId")),
                    item.path("estado").asText(), item.path("subtotal").asDouble(),
                    item.path("espectadorNombre").asText("-")
            }));
        });
    }

    private void cargarTickets() {
        consultar("tickets", "Cargando tickets...", ticketsApi::listarTickets, respuesta -> {
            limpiar(modeloTickets);
            ticketsActuales.clear();
            respuesta.forEach(ticket -> {
                int id = ticket.path("id").asInt();
                ticketsActuales.put(id, ticket);
                modeloTickets.addRow(new Object[]{
                        id,
                        ticket.path("espectadorNombre").asText(),
                        esSoloCandy(ticket) ? "Compra de Candy" : valoresEntradas(ticket, "pelicula"),
                        valoresEntradas(ticket, "fecha"),
                        valoresEntradas(ticket, "horario"),
                        valoresEntradas(ticket, "sala"),
                        nombreEstadoTicket(ticket.path("estado").asText()),
                        ticket.path("entradas").size(),
                        ticket.path("itemsConsumo").size(),
                        descripcionProductos(ticket),
                        ticket.path("total").asDouble(),
                        ticket.path("codigoQR").asText()
                });
            });
        });
    }

    private static boolean esSoloCandy(JsonNode ticket) {
        return ticket.path("entradas").isEmpty() && !ticket.path("itemsConsumo").isEmpty();
    }

    private static String descripcionProductos(JsonNode ticket) {
        List<String> productos = new ArrayList<>();
        ticket.path("itemsConsumo").forEach(item -> productos.add(
                item.path("cantidad").asInt() + " × " + item.path("producto").asText()));
        return productos.isEmpty() ? "-" : String.join(", ", productos);
    }

    private static String valoresEntradas(JsonNode ticket, String campo) {
        List<String> valores = new ArrayList<>();
        ticket.path("entradas").forEach(entrada -> {
            String valor = entrada.path(campo).asText("").trim();
            if (!valor.isEmpty() && !valores.contains(valor)) {
                valores.add(valor);
            }
        });
        return valores.isEmpty() ? "-" : String.join(", ", valores);
    }

    private void leerQrAcceso() {
        String codigo = codigoQr.getText().trim();
        if (codigo.isBlank()) {
            mostrarAviso("Ingresá el código del Ticket.");
            return;
        }
        ejecutar("Consultando ticket...",
                () -> ticketsApi.buscarPorQr(codigo),
                ticket -> confirmarValidacionEntradas(ticket, true));
    }

    private void entregarConsumosPorQr() {
        String codigo = codigoQrConsumo.getText().trim();
        if (codigo.isBlank()) {
            mostrarAviso("Ingresá el código QR del Ticket.");
            return;
        }
        ejecutar("Consultando ticket...",
                () -> ticketsApi.buscarPorQr(codigo),
                ticket -> confirmarEntregaConsumos(ticket, true));
    }

    private void validarEntradasManualmente() {
        if (ticketActualId == null) {
            mostrarAviso("Seleccioná un ticket de la tabla para validar sus entradas manualmente.");
            return;
        }

        int ticketId = ticketActualId;
        ejecutar("Consultando ticket...",
                () -> ticketsApi.buscarPorId(ticketId),
                ticket -> confirmarValidacionEntradas(ticket, false));
    }

    private void confirmarValidacionEntradas(JsonNode ticket, boolean lecturaQr) {
        if (ticket.path("entradas").isEmpty()) {
            mostrarAviso(esSoloCandy(ticket)
                    ? "Este ticket corresponde a una compra de Candy, sin entradas.\n"
                            + "Validá la entrega de los productos desde la sección Consumos."
                    : "Este ticket no contiene entradas para validar.");
            return;
        }
        boolean pendientes = false;
        for (JsonNode entrada : ticket.path("entradas")) {
            String estado = entrada.path("estado").asText();
            if (!"PAGADA".equals(estado) && !"ESCANEADA".equals(estado)) {
                mostrarAviso("El ticket contiene entradas que no se pueden validar.");
                recargar();
                return;
            }
            pendientes |= "PAGADA".equals(estado);
        }
        if (!pendientes) {
            mostrarAviso("Las entradas del ticket ya fueron validadas.");
            recargar();
            return;
        }
        int consumosPendientes = cantidadConsumosPendientes(ticket);

        if (consumosPendientes > 0) {
            int confirmacion = JOptionPane.showConfirmDialog(
                    padre,
                    "El Ticket #" + ticket.path("id").asInt() + " todavía tiene "
                            + consumosPendientes + " consumo(s) pendiente(s) de entrega.\n"
                            + "Si validás el acceso ahora, los consumos seguirán pendientes.\n\n"
                            + "¿Querés continuar igualmente?",
                    "Consumos pendientes",
                    JOptionPane.YES_NO_OPTION,
                    JOptionPane.WARNING_MESSAGE
            );
            if (confirmacion != JOptionPane.YES_OPTION) {
                return;
            }
        } else if (!lecturaQr) {
            int confirmacion = JOptionPane.showConfirmDialog(
                    padre,
                    "¿Validar manualmente las entradas del Ticket #"
                            + ticket.path("id").asInt() + "?",
                    "Validación manual",
                    JOptionPane.YES_NO_OPTION,
                    JOptionPane.QUESTION_MESSAGE
            );
            if (confirmacion != JOptionPane.YES_OPTION) {
                return;
            }
        }

        validarEntradasTicket(ticket.path("id").asInt(), lecturaQr);
    }

    private int cantidadConsumosPendientes(JsonNode ticket) {
        int cantidad = 0;
        JsonNode items = ticket.path("itemsConsumo");
        if (!items.isArray()) {
            return cantidad;
        }

        for (JsonNode item : items) {
            if ("PENDIENTE".equals(item.path("estado").asText())) {
                cantidad += Math.max(1, item.path("cantidad").asInt());
            }
        }
        return cantidad;
    }

    private void validarEntradasTicket(int ticketId, boolean lecturaQr) {
        ejecutarCambio("Validando acceso...",
                () -> ticketsApi.validarEntradas(ticketId),
                ticket -> {
                    cargarTickets();
                    cargarConsumos();
                    JOptionPane.showMessageDialog(
                            padre,
                            "Las entradas del Ticket #" + ticket.path("id").asInt()
                                    + " fueron validadas. Los consumos no se modificaron.",
                            "Acceso validado",
                            JOptionPane.INFORMATION_MESSAGE
                    );
                    if (lecturaQr) {
                        codigoQr.requestFocusInWindow();
                        codigoQr.selectAll();
                    }
                });
    }

    private void entregarConsumosManualmente() {
        int filaVista = consumosTabla.getSelectedRow();
        if (filaVista < 0) {
            mostrarAviso("Seleccioná un consumo de la tabla para realizar la entrega manual.");
            return;
        }

        int fila = consumosTabla.convertRowIndexToModel(filaVista);
        Object valorTicketId = modeloConsumos.getValueAt(fila, 3);
        try {
            int ticketId = Integer.parseInt(String.valueOf(valorTicketId));
            ejecutar("Consultando ticket...",
                    () -> ticketsApi.buscarPorId(ticketId),
                    ticket -> confirmarEntregaConsumos(ticket, false));
        } catch (NumberFormatException e) {
            mostrarAviso("El consumo seleccionado no tiene un ticket asociado.");
        }
    }

    private void confirmarEntregaConsumos(JsonNode ticket, boolean lecturaQr) {
        int ticketId = ticket.path("id").asInt();
        if (ticket.path("itemsConsumo").isEmpty()) {
            mostrarAviso("El ticket no contiene consumos.");
            return;
        }
        for (JsonNode item : ticket.path("itemsConsumo")) {
            if ("CANCELADO".equals(item.path("estado").asText())) {
                mostrarAviso("El ticket contiene consumos cancelados.");
                recargar();
                return;
            }
        }
        if (cantidadConsumosPendientes(ticket) == 0) {
            mostrarAviso("Los consumos del ticket ya fueron entregados.");
            recargar();
            return;
        }
        if (lecturaQr) {
            entregarConsumosTicket(ticketId, true);
            return;
        }
        int confirmacion = JOptionPane.showConfirmDialog(
                padre,
                "Se marcarán como entregados todos los consumos pendientes del Ticket #"
                        + ticketId + ". ¿Continuar?",
                "Entrega manual",
                JOptionPane.YES_NO_OPTION,
                JOptionPane.QUESTION_MESSAGE
        );
        if (confirmacion == JOptionPane.YES_OPTION) {
            entregarConsumosTicket(ticketId, false);
        }
    }

    private void entregarConsumosTicket(int ticketId, boolean lecturaQr) {
        ejecutarCambio("Entregando consumos...",
                () -> ticketsApi.entregarConsumos(ticketId),
                ticket -> {
                    cargarConsumos();
                    cargarTickets();
                    JOptionPane.showMessageDialog(
                            padre,
                            "Los consumos del Ticket #" + ticket.path("id").asInt()
                                    + " fueron marcados como entregados.",
                            "Consumos entregados",
                            JOptionPane.INFORMATION_MESSAGE
                    );
                    if (lecturaQr) {
                        codigoQrConsumo.requestFocusInWindow();
                        codigoQrConsumo.selectAll();
                    }
                });
    }

    private void reembolsarTicket() {
        if (ticketActualId == null) {
            mostrarAviso("Seleccioná un ticket de la tabla para reembolsarlo.");
            return;
        }
        int ticketId = ticketActualId;
        int confirmacion = JOptionPane.showConfirmDialog(
                padre,
                "Se reembolsará el Ticket #" + ticketId
                        + ", se liberarán sus butacas y se cancelarán los consumos pendientes. ¿Continuar?",
                "Reembolsar ticket",
                JOptionPane.YES_NO_OPTION,
                JOptionPane.WARNING_MESSAGE
        );
        if (confirmacion != JOptionPane.YES_OPTION) {
            return;
        }

        ejecutarCambio("Reembolsando ticket...",
                () -> ticketsApi.reembolsarTicket(ticketId),
                respuesta -> {
                    cargarTickets();
                    cargarConsumos();
                    JOptionPane.showMessageDialog(
                            padre,
                            "El ticket fue reembolsado correctamente.",
                            "Reembolso completado",
                            JOptionPane.INFORMATION_MESSAGE
                    );
                });
    }

    private void operarConsumo() {
        Integer id = idSeleccionado(consumosTabla);
        if (id == null) {
            return;
        }
        ejecutarCambio("Actualizando consumo...",
                () -> ticketsApi.entregarConsumo(id),
                respuesta -> recargar());
    }

    private void ejecutarCambio(String mensaje, Operacion<JsonNode> operacion, Consumer<JsonNode> alCompletar) {
        if (cambioEnCurso || !estaActivo()) {
            return;
        }
        cambioEnCurso = true;
        actualizarEstado(mensaje);
        new SwingWorker<JsonNode, Void>() {
            @Override
            protected JsonNode doInBackground() throws Exception {
                return operacion.ejecutar();
            }

            @Override
            protected void done() {
                try {
                    if (!estaActivo()) {
                        return;
                    }
                    alCompletar.accept(get());
                    actualizarEstado("Operación completada");
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    actualizarEstado("Operación interrumpida");
                } catch (ExecutionException e) {
                    Throwable causa = e.getCause();
                    if (causa instanceof ClienteApi.ExcepcionApi error && error.getStatus() == 409) {
                        recargar();
                    }
                    actualizarEstado("La operación falló");
                    JOptionPane.showMessageDialog(padre, causa.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
                } finally {
                    cambioEnCurso = false;
                }
            }
        }.execute();
    }
}

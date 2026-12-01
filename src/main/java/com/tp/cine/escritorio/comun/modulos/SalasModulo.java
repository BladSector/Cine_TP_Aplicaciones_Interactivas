package com.tp.cine.escritorio.comun.modulos;

import java.awt.Component;
import java.awt.GridLayout;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Consumer;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JTable;
import javax.swing.JTextField;
import javax.swing.table.DefaultTableModel;
import com.fasterxml.jackson.databind.JsonNode;
import com.tp.cine.escritorio.comun.ClienteApi;
import com.tp.cine.escritorio.comun.api.CarteleraApi;
import com.tp.cine.escritorio.comun.api.PersonalApi;
import com.tp.cine.escritorio.comun.api.SalasApi;
import com.tp.cine.escritorio.comun.datos.CatalogoSalas;
import com.tp.cine.escritorio.comun.componentes.PanelConTabla;
import com.tp.cine.escritorio.comun.dialogos.DialogoEstadoSala;
import com.tp.cine.escritorio.comun.paneles.FuncionesPanel;
import com.tp.cine.escritorio.comun.paneles.SalasPanel;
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
import static com.tp.cine.escritorio.comun.util.FormatoSwing.nombreEstadoSala;
import static com.tp.cine.escritorio.comun.util.FormatoSwing.nombreFormato;
import static com.tp.cine.escritorio.comun.util.FormatoSwing.nombreIdioma;

public final class SalasModulo extends ModuloSwing {
    private final SalasApi salasApi;
    private final CarteleraApi carteleraApi;
    private final PersonalApi personalApi;
    private final CatalogoSalas catalogo;
    private final Runnable dejarDeEscuchar;
    private final boolean empleado;
    private final DefaultTableModel modeloSalas = modelo("ID", "Nombre", "Capacidad", "Estado", "Detalle");
    private final DefaultTableModel modeloFunciones = modelo("ID", "Fecha", "Horario", "Película", "Sala", "Formato", "Idioma", "Precio");
    private final JTable salasTabla = tabla(modeloSalas);
    private final JTable funcionesTabla = tabla(modeloFunciones);
    private final JPanel salasPanel;
    private final JPanel funcionesPanel;

    public SalasModulo(ClienteApi clienteApi, CatalogoSalas catalogo, boolean empleado,
                       Component padre, Consumer<String> estado) {
        super(padre, estado);
        this.salasApi = new SalasApi(clienteApi);
        this.carteleraApi = new CarteleraApi(clienteApi);
        this.personalApi = new PersonalApi(clienteApi);
        this.catalogo = catalogo;
        this.empleado = empleado;
        salasPanel = crearPanelSalas();
        funcionesPanel = crearPanelFunciones();
        instalarDetalleDobleClick(salasTabla, "Información de la sala", this::descripcionSalaSeleccionada,
                "Cambiar estado", this::mostrarSelectorEstadoSala);
        instalarDetalleDobleClick(funcionesTabla, "Información de la función",
                () -> descripcionFila(funcionesTabla), empleado ? null : "Modificar horario",
                empleado ? null : this::mostrarFormularioHorario);
        dejarDeEscuchar = catalogo.alActualizar(this::aplicarCatalogo);
    }

    public JPanel panelSalas() {
        return salasPanel;
    }

    public JPanel panelFunciones() {
        return funcionesPanel;
    }

    @Override
    public void recargar() {
        catalogo.recargar();
    }

    @Override
    public void detener() {
        super.detener();
        dejarDeEscuchar.run();
    }

    private boolean esEmpleado() {
        return empleado;
    }

    private JPanel crearPanelSalas() {
        return new SalasPanel(
                new PanelConTabla("Salas del cine", salasTabla),
                esEmpleado(),
                this::mostrarSelectorEstadoSala,
                this::recargar
        );
    }

    private JPanel crearPanelFunciones() {
        return new FuncionesPanel(
                new PanelConTabla("Funciones programadas", funcionesTabla),
                this::recargar
        );
    }

    private String descripcionSalaSeleccionada() {
        int filaVista = salasTabla.getSelectedRow();
        if (filaVista < 0) {
            return mensajeHtml("Seleccioná una sala para ver su información.");
        }
        int fila = salasTabla.convertRowIndexToModel(filaVista);
        String nombreSala = String.valueOf(modeloSalas.getValueAt(fila, 1));

        StringBuilder descripcion = new StringBuilder(inicioHtml());
        descripcion.append(tituloHtml("SALA"))
                .append(campoHtml("Nombre", nombreSala))
                .append(campoHtml("Capacidad", modeloSalas.getValueAt(fila, 2)))
                .append(campoHtml("Estado", modeloSalas.getValueAt(fila, 3)))
                .append(campoHtml("Detalle", modeloSalas.getValueAt(fila, 4)))
                .append(seccionHtml("FUNCIONES PROGRAMADAS"));

        int cantidadFunciones = 0;
        for (int i = 0; i < modeloFunciones.getRowCount(); i++) {
            if (!nombreSala.equals(String.valueOf(modeloFunciones.getValueAt(i, 4)))) {
                continue;
            }
            cantidadFunciones++;
            descripcion.append(itemHtml(modeloFunciones.getValueAt(i, 3)))
                    .append(campoHtml("Fecha", modeloFunciones.getValueAt(i, 1)))
                    .append(campoHtml("Horario", modeloFunciones.getValueAt(i, 2)))
                    .append(campoHtml("Formato", modeloFunciones.getValueAt(i, 5)))
                    .append(campoHtml("Idioma", modeloFunciones.getValueAt(i, 6)))
                    .append(campoHtml("Precio", "$" + modeloFunciones.getValueAt(i, 7)))
                    .append("<hr>");
        }
        if (cantidadFunciones == 0) {
            descripcion.append(mensajeSecundarioHtml("No hay funciones programadas en esta sala."));
        }
        return descripcion.append("</body></html>").toString();
    }

    private void mostrarSelectorEstadoSala() {
        int filaVista = salasTabla.getSelectedRow();
        if (filaVista < 0) {
            mostrarAviso("Seleccioná primero una sala.");
            return;
        }
        int fila = salasTabla.convertRowIndexToModel(filaVista);
        int salaId = ((Number) modeloSalas.getValueAt(fila, 0)).intValue();
        String estadoActual = String.valueOf(modeloSalas.getValueAt(fila, 3));
        ejecutar(
                "Cargando empleados...",
                personalApi::listarEmpleadosActivos,
                empleados -> mostrarFormularioEstadoSala(
                        salaId, estadoActual, empleados
                )
        );
    }

    private void mostrarFormularioEstadoSala(int salaId, String estadoActual,
                                             JsonNode empleados) {
        DialogoEstadoSala.mostrar(padre, estadoActual, empleados).ifPresent(datos -> {
            Map<String, Object> cuerpo = new LinkedHashMap<>();
            cuerpo.put("estado", datos.estado());
            cuerpo.put("descripcion", datos.descripcion());
            if (datos.destinatarioEmpleadoId() != null) {
                cuerpo.put("destinatarioEmpleadoId", datos.destinatarioEmpleadoId());
            }

            ejecutar("Actualizando sala...",
                    () -> salasApi.cambiarEstado(salaId, cuerpo),
                    respuesta -> catalogo.actualizarTrasCambio());
        });
    }

    private void aplicarCatalogo(CatalogoSalas.Datos datos) {
        if (!estaActivo()) return;
        limpiar(modeloSalas);
        datos.salas().forEach(sala -> modeloSalas.addRow(new Object[]{
                sala.path("id").asInt(), sala.path("nombre").asText(),
                sala.path("capacidad").asInt(),
                nombreEstadoSala(sala.path("estado").asText("DISPONIBLE")),
                sala.path("detalleEstado").isNull() || sala.path("detalleEstado").asText().isBlank()
                        ? "-"
                        : sala.path("detalleEstado").asText()
        }));
        limpiar(modeloFunciones);
        datos.funciones().forEach(funcion -> modeloFunciones.addRow(new Object[]{
                funcion.path("id").asInt(), funcion.path("fecha").asText(),
                funcion.path("horario").asText(), funcion.path("peliculaTitulo").asText(),
                funcion.path("salaNombre").asText(), nombreFormato(funcion.path("formato").asText()),
                nombreIdioma(funcion.path("idioma").asText()), funcion.path("precioEntrada").asDouble()
        }));
    }

    private void mostrarFormularioHorario() {
        int filaVista = funcionesTabla.getSelectedRow();
        if (filaVista < 0) {
            mostrarAviso("Seleccioná primero una función.");
            return;
        }
        int fila = funcionesTabla.convertRowIndexToModel(filaVista);
        int funcionId = ((Number) modeloFunciones.getValueAt(fila, 0)).intValue();
        JTextField fecha = new JTextField(String.valueOf(modeloFunciones.getValueAt(fila, 1)), 14);
        JTextField horario = new JTextField(String.valueOf(modeloFunciones.getValueAt(fila, 2)), 10);

        JPanel formulario = new JPanel(new GridLayout(0, 2, 8, 8));
        formulario.add(new JLabel("Fecha (AAAA-MM-DD)"));
        formulario.add(fecha);
        formulario.add(new JLabel("Horario (HH:mm)"));
        formulario.add(horario);

        int resultado = JOptionPane.showConfirmDialog(
                padre, formulario, "Modificar horario",
                JOptionPane.OK_CANCEL_OPTION, JOptionPane.PLAIN_MESSAGE
        );
        if (resultado != JOptionPane.OK_OPTION) {
            return;
        }

        Map<String, Object> cuerpo = Map.of(
                "fecha", fecha.getText().trim(),
                "horario", horario.getText().trim()
        );
        ejecutar("Actualizando horario...",
                () -> carteleraApi.actualizarHorario(funcionId, cuerpo),
                respuesta -> catalogo.actualizarTrasCambio());
    }
}

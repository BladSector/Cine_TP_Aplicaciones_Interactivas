package com.tp.cine.escritorio.duenio.modulos;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.tp.cine.escritorio.comun.modulos.ModuloSwing;
import com.tp.cine.escritorio.comun.api.PersonalApi;
import com.tp.cine.escritorio.comun.componentes.PanelConTabla;
import static com.tp.cine.escritorio.comun.util.ConfiguradorTablas.modelo;
import static com.tp.cine.escritorio.comun.util.ConfiguradorTablas.limpiar;
import static com.tp.cine.escritorio.comun.util.ConfiguradorTablas.tabla;
import com.tp.cine.escritorio.duenio.paneles.EmpleadosPanel;
import com.tp.cine.escritorio.duenio.dialogos.DialogoEmpleado;
import com.tp.cine.escritorio.duenio.dialogos.DialogoRestablecerContrasenia;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JTable;
import javax.swing.table.DefaultTableModel;
import java.awt.Component;
import java.util.Map;
import java.util.function.Consumer;

public final class PersonalModulo extends ModuloSwing {
    private final PersonalApi personalApi;
    private final DefaultTableModel empleadosModel = modelo("ID", "Nombre", "Apellido", "Usuario", "Activo");
    private final JTable empleadosTabla = tabla(empleadosModel);
    private final JPanel panel;

    public PersonalModulo(ClienteApi clienteApi, Component padre, Consumer<String> estado) {
        super(padre, estado);
        this.personalApi = new PersonalApi(clienteApi);
        panel = crearPanelEmpleados();
        instalarDetalleDobleClick(empleadosTabla, "Información del empleado", () -> descripcionFila(empleadosTabla));
    }

    public JPanel panel() {
        return panel;
    }

    @Override
    public void recargar() {
        cargarEmpleados();
    }

    private JPanel crearPanelEmpleados() {
        return new EmpleadosPanel(
                new PanelConTabla("Personal del cine", empleadosTabla),
                this::mostrarFormularioEmpleado,
                this::mostrarRestablecimientoContrasenia,
                () -> cambiarEstadoEmpleado("activar"),
                () -> cambiarEstadoEmpleado("desactivar"),
                this::cargarEmpleados
        );
    }

    private void cargarEmpleados() {
        consultar("empleados", "Cargando empleados...", personalApi::listarEmpleados, respuesta -> {
            limpiar(empleadosModel);
            respuesta.forEach(empleado -> empleadosModel.addRow(new Object[]{
                    empleado.path("id").asInt(), empleado.path("nombre").asText(),
                    empleado.path("apellido").asText(), empleado.path("usuario").asText(),
                    empleado.path("activo").asBoolean()
            }));
        });
    }

    private void cambiarEstadoEmpleado(String operacion) {
        Integer id = idSeleccionado(empleadosTabla);
        if (id == null) {
            return;
        }
        ejecutar("Actualizando empleado...",
                () -> "activar".equals(operacion)
                        ? personalApi.activarEmpleado(id) : personalApi.desactivarEmpleado(id),
                respuesta -> cargarEmpleados());
    }

    private void mostrarRestablecimientoContrasenia() {
        Integer empleadoId = idSeleccionado(empleadosTabla);
        if (empleadoId == null) {
            return;
        }

        int filaVista = empleadosTabla.getSelectedRow();
        int fila = empleadosTabla.convertRowIndexToModel(filaVista);
        String usuario = String.valueOf(empleadosModel.getValueAt(fila, 3));
        DialogoRestablecerContrasenia.mostrar(padre, usuario).ifPresent(datos -> {
            Map<String, Object> cuerpo = Map.of(
                    "nuevaContrasenia", datos.nuevaContrasenia(),
                    "contraseniaConfirmacion", datos.contraseniaConfirmacion());
            ejecutar("Restableciendo contraseña...",
                    () -> personalApi.restablecerContrasenia(empleadoId, cuerpo),
                    respuesta -> JOptionPane.showMessageDialog(padre,
                            "La contraseña de " + usuario + " fue actualizada.",
                            "Contraseña restablecida", JOptionPane.INFORMATION_MESSAGE));
        });
    }

    private void mostrarFormularioEmpleado() {
        DialogoEmpleado.mostrar(padre).ifPresent(datos -> {
            Map<String, Object> cuerpo = Map.of(
                    "nombre", datos.nombre(),
                    "apellido", datos.apellido(),
                    "usuario", datos.usuario(),
                    "contrasenia", datos.contrasenia());
            ejecutar("Creando empleado...", () -> personalApi.crearEmpleado(cuerpo),
                    respuesta -> cargarEmpleados());
        });
    }
}

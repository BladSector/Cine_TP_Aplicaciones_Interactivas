package com.tp.cine.escritorio.comun.modulos;

import java.awt.Component;
import java.awt.event.HierarchyEvent;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.ExecutionException;
import java.util.function.Consumer;
import javax.swing.JComboBox;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.SwingWorker;
import javax.swing.Timer;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.tp.cine.escritorio.comun.ClienteApi;
import com.tp.cine.escritorio.comun.datos.CatalogoSalas;
import com.tp.cine.escritorio.comun.api.PersonalApi;
import com.tp.cine.escritorio.comun.api.SalasApi;
import com.tp.cine.escritorio.comun.componentes.MapaButacasPanel;
import com.tp.cine.escritorio.comun.dialogos.DialogoEstadoButaca;
import com.tp.cine.escritorio.comun.paneles.ButacasPanel;
import static com.tp.cine.escritorio.comun.util.DetalleHtml.campoHtml;
import static com.tp.cine.escritorio.comun.util.DetalleHtml.inicioHtml;
import static com.tp.cine.escritorio.comun.util.DetalleHtml.tituloHtml;
import static com.tp.cine.escritorio.comun.util.FormatoSwing.nombreEstadoButaca;
import static com.tp.cine.escritorio.comun.util.FormatoSwing.nombreFormato;
import static com.tp.cine.escritorio.comun.util.FormatoSwing.nombreIdioma;

public final class ButacasModulo extends ModuloSwing {
    private final SalasApi salasApi;
    private final CatalogoSalas catalogo;
    private final Runnable dejarDeEscuchar;
    private final PersonalApi personalApi;
    private final boolean empleado;
    private final JComboBox<SalaOpcion> salaButacas = new JComboBox<>();
    private final JComboBox<FuncionOpcion> funcionButacas = new JComboBox<>();
    private final Timer temporizadorButacas = new Timer(5000, evento -> cargarButacas());
    private final MapaButacasPanel mapaButacas = new MapaButacasPanel(
            id -> {
                butacaSeleccionadaId = id;
                actualizarMapaButacas();
            },
            butaca -> mostrarDetalle("Información de la butaca", descripcionButaca(butaca))
    );
    private final JLabel resumenButacas = new JLabel("Seleccioná una sala.");
    private List<JsonNode> butacasActuales = new ArrayList<>();
    private List<JsonNode> funcionesActuales = new ArrayList<>();
    private Set<Integer> butacasOcupadas = Set.of();
    private boolean actualizandoSelectores;
    private boolean cargandoPlano;
    private long versionPlano;
    private Integer salaFuncionesPlanoId;
    private Integer butacaSeleccionadaId;
    private final JPanel butacasPanel;

    public ButacasModulo(ClienteApi clienteApi, CatalogoSalas catalogo, boolean empleado,
                         Component padre, Consumer<String> estado) {
        super(padre, estado);
        this.salasApi = new SalasApi(clienteApi);
        this.catalogo = catalogo;
        this.personalApi = new PersonalApi(clienteApi);
        this.empleado = empleado;
        butacasPanel = crearPanelButacas();
        funcionButacas.addActionListener(evento -> {
            if (!actualizandoSelectores) {
                cambiarFuncionPlano();
            }
        });
        butacasPanel.addHierarchyListener(evento -> {
            if ((evento.getChangeFlags() & HierarchyEvent.SHOWING_CHANGED) != 0) {
                if (butacasPanel.isShowing() && estaActivo()) {
                    cargarButacas();
                    temporizadorButacas.start();
                } else {
                    temporizadorButacas.stop();
                }
            }
        });
        dejarDeEscuchar = catalogo.alActualizar(this::aplicarCatalogo);
    }

    public JPanel panel() {
        return butacasPanel;
    }

    @Override
    public void recargar() {
        catalogo.recargar();
        cargarButacas();
    }

    @Override
    public void detener() {
        super.detener();
        temporizadorButacas.stop();
        dejarDeEscuchar.run();
    }

    private void aplicarCatalogo(CatalogoSalas.Datos datos) {
        if (!estaActivo()) return;
        funcionesActuales = new ArrayList<>();
        datos.funciones().forEach(funcionesActuales::add);
        Integer salaAnterior = salaSeleccionadaId();
        actualizandoSelectores = true;
        salaButacas.removeAllItems();
        datos.salas().forEach(sala -> salaButacas.addItem(new SalaOpcion(
                sala.path("id").asInt(), sala.path("nombre").asText()
        )));
        seleccionarSala(salaAnterior);
        actualizandoSelectores = false;
        actualizarFuncionesPlano();
    }

    private boolean esEmpleado() {
        return empleado;
    }

    private JPanel crearPanelButacas() {
        return new ButacasPanel(
                salaButacas,
                funcionButacas,
                mapaButacas,
                resumenButacas,
                esEmpleado(),
                () -> {
                    if (!actualizandoSelectores) {
                        actualizarFuncionesPlano();
                    }
                },
                this::recargar,
                () -> cambiarEstadoButaca("ocupar"),
                () -> cambiarEstadoButaca("liberar"),
                this::mostrarFormularioButacaFueraServicio,
                this::habilitarButacaFueraServicio
        );
    }

    private void cargarButacas() {
        if (!estaActivo() || cargandoPlano) return;
        Integer funcionId = funcionSeleccionadaId();
        long version = versionPlano;
        cargandoPlano = true;
        new SwingWorker<DatosPlano, Void>() {
            @Override
            protected DatosPlano doInBackground() throws Exception {
                List<JsonNode> butacas = new ArrayList<>();
                salasApi.listarButacas().forEach(butacas::add);
                Set<Integer> ocupadas = new HashSet<>();
                if (funcionId != null) {
                    salasApi.listarButacasOcupadas(funcionId).forEach(id -> ocupadas.add(id.asInt()));
                }
                return new DatosPlano(butacas, ocupadas);
            }

            @Override
            protected void done() {
                cargandoPlano = false;
                if (!estaActivo()) return;
                // Ignora respuestas de una sala o funcion que ya no esta seleccionada.
                if (version != versionPlano) {
                    cargarButacas();
                    return;
                }
                try {
                    DatosPlano datos = get();
                    butacasActuales = datos.butacas();
                    butacasOcupadas = datos.ocupadas();
                    actualizarMapaButacas();
                    actualizarEstado("Plano de butacas actualizado.");
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                } catch (ExecutionException e) {
                    actualizarEstado("No se pudo actualizar el plano: " + e.getCause().getMessage());
                }
            }
        }.execute();
    }

    private void actualizarFuncionesPlano() {
        Integer salaId = salaSeleccionadaId();
        Integer anterior = funcionSeleccionadaId();
        boolean conservarGeneral = Objects.equals(salaId, salaFuncionesPlanoId)
                && funcionButacas.getItemCount() > 1 && anterior == null;
        actualizandoSelectores = true;
        funcionButacas.removeAllItems();
        funcionButacas.addItem(new FuncionOpcion(null, "Estado general de la sala (sin función)"));
        FuncionOpcion seleccion = null;
        FuncionOpcion proxima = null;
        LocalDateTime ahora = LocalDateTime.now();
        for (JsonNode funcion : funcionesActuales.stream()
                .filter(f -> salaId != null && f.path("salaId").asInt() == salaId)
                .sorted(Comparator.comparing((JsonNode f) -> f.path("fecha").asText())
                        .thenComparing(f -> f.path("horario").asText()))
                .toList()) {
            FuncionOpcion opcion = new FuncionOpcion(funcion.path("id").asInt(),
                    funcion.path("fecha").asText() + " " + funcion.path("horario").asText()
                            + " - " + funcion.path("peliculaTitulo").asText()
                            + " - " + nombreFormato(funcion.path("formato").asText())
                            + " / " + nombreIdioma(funcion.path("idioma").asText()));
            funcionButacas.addItem(opcion);
            if (Objects.equals(opcion.id(), anterior)) seleccion = opcion;
            LocalDateTime inicio = LocalDateTime.parse(funcion.path("fecha").asText()
                    + "T" + funcion.path("horario").asText());
            if (proxima == null && !inicio.isBefore(ahora)) proxima = opcion;
        }
        if (seleccion != null) funcionButacas.setSelectedItem(seleccion);
        else if (proxima != null && !conservarGeneral) funcionButacas.setSelectedItem(proxima);
        salaFuncionesPlanoId = salaId;
        actualizandoSelectores = false;
        cambiarFuncionPlano();
    }

    private void cambiarFuncionPlano() {
        versionPlano++;
        butacaSeleccionadaId = null;
        butacasOcupadas = Set.of();
        actualizarMapaButacas();
        cargarButacas();
    }

    private Integer funcionSeleccionadaId() {
        FuncionOpcion funcion = (FuncionOpcion) funcionButacas.getSelectedItem();
        return funcion == null ? null : funcion.id();
    }

    private void cambiarEstadoButaca(String operacion) {
        if (butacaSeleccionadaId == null) {
            mostrarAviso("Seleccioná una butaca del plano.");
            return;
        }
        if (esEmpleado()) {
            mostrarAviso("Los empleados solo pueden marcar butacas fuera de servicio.");
            return;
        }
        int id = butacaSeleccionadaId;
        ejecutar("Actualizando butaca...", () -> "ocupar".equals(operacion)
                ? salasApi.ocuparButaca(id) : salasApi.liberarButaca(id),
                respuesta -> cargarButacas());
    }

    private void mostrarFormularioButacaFueraServicio() {
        if (butacaSeleccionadaId == null) {
            mostrarAviso("Seleccioná una butaca del plano.");
            return;
        }
        JsonNode butaca = butacasActuales.stream()
                .filter(item -> item.path("id").asInt() == butacaSeleccionadaId)
                .findFirst()
                .orElse(null);
        if (butaca == null) {
            mostrarAviso("No se encontró la butaca seleccionada.");
            return;
        }
        ejecutar(
                "Cargando empleados...",
                personalApi::listarEmpleadosActivos,
                empleados -> mostrarFormularioAvisoButaca(butaca, empleados)
        );
    }

    private void habilitarButacaFueraServicio() {
        if (butacaSeleccionadaId == null) {
            mostrarAviso("Seleccioná una butaca del plano.");
            return;
        }
        JsonNode butaca = butacasActuales.stream()
                .filter(item -> item.path("id").asInt() == butacaSeleccionadaId)
                .findFirst()
                .orElse(null);
        if (butaca == null || !"FUERA_DE_SERVICIO".equals(butaca.path("estado").asText())) {
            mostrarAviso("Solo se puede volver a habilitar una butaca fuera de servicio.");
            return;
        }

        int id = butacaSeleccionadaId;
        ejecutar(
                "Habilitando butaca...",
                () -> salasApi.habilitarButaca(id),
                respuesta -> cargarButacas()
        );
    }

    private void mostrarFormularioAvisoButaca(JsonNode butaca, JsonNode empleados) {
        int id = butaca.path("id").asInt();
        DialogoEstadoButaca.mostrar(padre, butaca.path("salaNombre").asText(),
                butaca.path("butacaNombre").asText(), empleados).ifPresent(datos -> {
            Map<String, Object> cuerpo = new LinkedHashMap<>();
            cuerpo.put("descripcion", datos.descripcion());
            if (datos.destinatarioEmpleadoId() != null) {
                cuerpo.put("destinatarioEmpleadoId", datos.destinatarioEmpleadoId());
            }

            ejecutar("Consultando ventas afectadas...",
                    () -> salasApi.consultarImpactoButacaFueraDeServicio(id),
                    impacto -> {
                        if (!DialogoEstadoButaca.confirmarImpacto(padre, impacto)) return;
                        cuerpo.put("confirmarVentasAfectadas", !impacto.path("ventasAfectadas").isEmpty());
                        ejecutar("Actualizando butaca y enviando aviso...",
                                () -> salasApi.marcarButacaFueraDeServicio(id, cuerpo),
                                respuesta -> cargarButacas());
                    });
        });
    }

    private void actualizarMapaButacas() {
        SalaOpcion sala = (SalaOpcion) salaButacas.getSelectedItem();
        if (sala == null) {
            butacaSeleccionadaId = null;
            mapaButacas.mostrarSinSala();
            actualizarResumenButaca();
            return;
        }
        List<JsonNode> butacasSala = butacasActuales.stream()
                .filter(butaca -> butaca.path("salaId").asInt() == sala.id())
                .sorted(Comparator.comparing((JsonNode butaca) -> butaca.path("fila").asText())
                        .thenComparingInt(butaca -> butaca.path("numero").asInt()))
                .map(butaca -> {
                    ObjectNode copia = butaca.deepCopy();
                    copia.put("ocupadaEnFuncion", butacasOcupadas.contains(butaca.path("id").asInt()));
                    return (JsonNode) copia;
                })
                .toList();
        if (butacasSala.stream().noneMatch(butaca -> butaca.path("id").asInt() == valorOCero(butacaSeleccionadaId))) {
            butacaSeleccionadaId = null;
        }
        mapaButacas.mostrar(butacasSala, butacaSeleccionadaId);
        actualizarResumenButaca();
    }

    private String descripcionButaca(JsonNode butaca) {
        String nombreButaca = butaca.path("fila").asText() + butaca.path("numero").asInt();
        return inicioHtml()
                + tituloHtml("BUTACA")
                + campoHtml("Sala", butaca.path("salaNombre").asText())
                + campoHtml("Ubicación", nombreButaca)
                + campoHtml("Fila", butaca.path("fila").asText())
                + campoHtml("Número", butaca.path("numero").asInt())
                + campoHtml("Estado", nombreEstadoButaca(butaca.path("estado").asText()))
                + (funcionSeleccionadaId() == null ? "" : campoHtml("En esta función",
                        butacasOcupadas.contains(butaca.path("id").asInt()) ? "Vendida" : "Sin entrada vendida"))
                + "</body></html>";
    }

    private void actualizarResumenButaca() {
        if (butacaSeleccionadaId == null) {
            resumenButacas.setText(funcionSeleccionadaId() == null
                    ? "Estado general de la sala."
                    : "Ocupadas: " + butacasOcupadas.size() + ". Actualización automática cada 5 s.");
            return;
        }
        butacasActuales.stream()
                .filter(butaca -> butaca.path("id").asInt() == butacaSeleccionadaId)
                .findFirst()
                .ifPresent(butaca -> resumenButacas.setText(
                        "Seleccionada: " + butaca.path("butacaNombre").asText()
                                + " (" + nombreEstadoButaca(butaca.path("estado").asText()) + ")"
                                + (butacasOcupadas.contains(butacaSeleccionadaId) ? " - Vendida para esta función" : "")
                ));
    }

    private Integer salaSeleccionadaId() {
        SalaOpcion sala = (SalaOpcion) salaButacas.getSelectedItem();
        return sala == null ? null : sala.id();
    }

    private void seleccionarSala(Integer salaId) {
        if (salaId == null) {
            return;
        }
        for (int i = 0; i < salaButacas.getItemCount(); i++) {
            if (salaButacas.getItemAt(i).id() == salaId) {
                salaButacas.setSelectedIndex(i);
                return;
            }
        }
    }

    private int valorOCero(Integer valor) {
        return valor == null ? 0 : valor;
    }

    private record SalaOpcion(int id, String nombre) {
        @Override
        public String toString() {
            return nombre;
        }
    }

    private record FuncionOpcion(Integer id, String descripcion) {
        @Override
        public String toString() {
            return descripcion;
        }
    }

    private record DatosPlano(List<JsonNode> butacas, Set<Integer> ocupadas) {
    }
}

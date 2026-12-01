package com.tp.cine.escritorio.comun.datos;

import com.fasterxml.jackson.databind.JsonNode;
import com.tp.cine.escritorio.comun.ClienteApi;
import com.tp.cine.escritorio.comun.api.CarteleraApi;
import com.tp.cine.escritorio.comun.api.SalasApi;
import com.tp.cine.escritorio.comun.modulos.ModuloSwing;
import java.awt.Component;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.function.Consumer;
import javax.swing.SwingWorker;

/** Comparte lecturas por sesion; se coordina desde el EDT y ejecuta HTTP en segundo plano. */
public final class CatalogoSalas extends ModuloSwing {
    private final SalasApi salasApi;
    private final CarteleraApi carteleraApi;
    private final List<Consumer<Datos>> observadores = new ArrayList<>();
    private Datos datos;
    private boolean cargando;
    private boolean actualizacionPendiente;

    public CatalogoSalas(ClienteApi cliente, Component padre, Consumer<String> estado) {
        super(padre, estado);
        salasApi = new SalasApi(cliente);
        carteleraApi = new CarteleraApi(cliente);
    }

    public Runnable alActualizar(Consumer<Datos> observador) {
        observadores.add(observador);
        if (datos != null) observador.accept(datos);
        return () -> observadores.remove(observador);
    }

    @Override
    public void recargar() {
        if (!estaActivo() || cargando) return;
        cargando = true;
        actualizarEstado("Cargando salas y funciones...");
        new SwingWorker<Datos, Void>() {
            @Override
            protected Datos doInBackground() throws Exception {
                return new Datos(salasApi.listarSalas(), carteleraApi.listarFunciones());
            }

            @Override
            protected void done() {
                cargando = false;
                if (!estaActivo()) return;
                // Una escritura durante la lectura exige otra consulta antes de publicar.
                if (actualizacionPendiente) {
                    actualizacionPendiente = false;
                    recargar();
                    return;
                }
                try {
                    datos = get();
                    List.copyOf(observadores).forEach(observador -> observador.accept(datos));
                    actualizarEstado("Salas y funciones actualizadas.");
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                } catch (ExecutionException e) {
                    actualizarEstado("No se pudieron actualizar salas y funciones: " + e.getCause().getMessage());
                }
            }
        }.execute();
    }

    public void actualizarTrasCambio() {
        if (!estaActivo()) return;
        if (cargando) actualizacionPendiente = true;
        else recargar();
    }

    @Override
    public void detener() {
        super.detener();
        observadores.clear();
        datos = null;
    }

    public record Datos(JsonNode salas, JsonNode funciones) { }
}

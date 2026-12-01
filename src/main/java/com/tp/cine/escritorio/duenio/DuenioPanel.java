package com.tp.cine.escritorio.duenio;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.tp.cine.escritorio.comun.PanelPersonalBase;
import com.tp.cine.escritorio.comun.datos.CatalogoSalas;
import com.tp.cine.escritorio.comun.modulos.ButacasModulo;
import com.tp.cine.escritorio.comun.modulos.VentasModulo;
import com.tp.cine.escritorio.duenio.modulos.ActividadModulo;
import com.tp.cine.escritorio.duenio.modulos.PersonalModulo;

import java.util.function.Consumer;

public class DuenioPanel extends PanelPersonalBase {
    private final AdministracionPanel administracionPanel;
    private final ButacasModulo butacasModulo;
    private final VentasModulo ventasModulo;
    private final PersonalModulo personalModulo;
    private final ActividadModulo actividadModulo;

    public DuenioPanel(ClienteApi clienteApi, Consumer<String> estado) {
        super(true);
        CatalogoSalas catalogo = new CatalogoSalas(clienteApi, this, estado);
        administracionPanel = new AdministracionPanel(clienteApi, catalogo, estado);
        butacasModulo = new ButacasModulo(clienteApi, catalogo, false, this, estado);
        ventasModulo = new VentasModulo(clienteApi, false, this, estado);
        personalModulo = new PersonalModulo(clienteApi, this, estado);
        actividadModulo = new ActividadModulo(clienteApi, this, estado);

        agregarGrupo("OPERACIÓN");
        agregarSeccion("Ventas y tickets", ventasModulo.panelTickets());
        agregarSeccion("Consumos", ventasModulo.panelConsumos());
        agregarGrupo("CARTELERA");
        agregarSeccion("Funciones", administracionPanel.panelFunciones());
        agregarSeccion("Películas", administracionPanel.panelPeliculas());
        agregarSeccion("Categorías", administracionPanel.panelCategorias());
        agregarGrupo("INSTALACIONES");
        agregarSeccion("Salas", administracionPanel.panelSalas());
        agregarSeccion("Butacas", butacasModulo.panel());
        agregarGrupo("CONFITERÍA");
        agregarSeccion("Productos", administracionPanel.panelProductos());
        agregarGrupo("ADMINISTRACIÓN");
        agregarSeccion("Empleados", personalModulo.panel());
        agregarSeccion("Actividad", actividadModulo.panel());
        finalizarMenu("Funciones");

        registrarModulo(catalogo);
        registrarCicloDeVida(administracionPanel::recargar, administracionPanel::detener);
        registrarModulo(butacasModulo);
        registrarModulo(ventasModulo);
        registrarModulo(personalModulo);
        registrarModulo(actividadModulo);
        recargar();
    }

}

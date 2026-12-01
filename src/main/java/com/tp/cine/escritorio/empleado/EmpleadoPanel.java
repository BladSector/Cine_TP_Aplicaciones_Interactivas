package com.tp.cine.escritorio.empleado;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.tp.cine.escritorio.comun.PanelPersonalBase;
import com.tp.cine.escritorio.comun.datos.CatalogoSalas;
import com.tp.cine.escritorio.comun.modulos.SalasModulo;
import com.tp.cine.escritorio.comun.modulos.ButacasModulo;
import com.tp.cine.escritorio.comun.modulos.VentasModulo;
import com.tp.cine.escritorio.empleado.modulos.AvisosModulo;

import javax.swing.JButton;
import java.util.function.Consumer;

public class EmpleadoPanel extends PanelPersonalBase {
    private final SalasModulo salasModulo;
    private final ButacasModulo butacasModulo;
    private final VentasModulo ventasModulo;
    private final AvisosModulo avisosModulo;

    public EmpleadoPanel(ClienteApi clienteApi, Consumer<String> estado) {
        super(false);
        CatalogoSalas catalogo = new CatalogoSalas(clienteApi, this, estado);
        salasModulo = new SalasModulo(clienteApi, catalogo, true, this, estado);
        butacasModulo = new ButacasModulo(clienteApi, catalogo, true, this, estado);
        ventasModulo = new VentasModulo(clienteApi, true, this, estado);
        avisosModulo = new AvisosModulo(clienteApi, this, estado);

        agregarSeccion("Control de acceso", ventasModulo.panelTickets());
        agregarSeccion("Consumos", ventasModulo.panelConsumos());
        agregarSeccion("Funciones", salasModulo.panelFunciones());
        agregarSeccion("Salas", salasModulo.panelSalas());
        agregarSeccion("Butacas", butacasModulo.panel());
        finalizarMenu("Control de acceso");

        registrarModulo(catalogo);
        registrarModulo(salasModulo);
        registrarModulo(butacasModulo);
        registrarModulo(ventasModulo);
        registrarModulo(avisosModulo);
        recargar();
    }

    @Override
    public JButton botonAvisos() {
        return avisosModulo.boton();
    }
}

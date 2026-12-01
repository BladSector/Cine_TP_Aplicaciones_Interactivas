package com.tp.cine.escritorio.duenio;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.tp.cine.escritorio.comun.api.CarteleraApi;
import com.tp.cine.escritorio.comun.api.ProductosApi;
import com.tp.cine.escritorio.comun.datos.CatalogoSalas;
import com.fasterxml.jackson.databind.JsonNode;
import com.tp.cine.escritorio.comun.modulos.ModuloSwing;
import com.tp.cine.escritorio.duenio.modulos.CategoriasModulo;
import com.tp.cine.escritorio.duenio.modulos.CrudModulo;
import com.tp.cine.escritorio.duenio.modulos.DatosAdministracion;
import com.tp.cine.escritorio.duenio.modulos.FuncionesModulo;
import com.tp.cine.escritorio.duenio.modulos.PeliculasModulo;
import com.tp.cine.escritorio.duenio.modulos.ProductosModulo;
import com.tp.cine.escritorio.duenio.modulos.SalasAdministracionModulo;
import java.util.List;
import java.util.function.Consumer;
import javax.swing.JPanel;

public class AdministracionPanel extends JPanel {
    private final CategoriasModulo categoriasModulo;
    private final PeliculasModulo peliculasModulo;
    private final SalasAdministracionModulo salasModulo;
    private final FuncionesModulo funcionesModulo;
    private final ProductosModulo productosModulo;
    private final List<CrudModulo> modulos;
    private final ModuloSwing cargador;
    private final CatalogoSalas catalogo;
    private final Runnable dejarDeEscuchar;
    private CatalogoSalas.Datos datosSalas;
    private DatosComplementarios datosComplementarios;

    public AdministracionPanel(ClienteApi cliente, CatalogoSalas catalogo, Consumer<String> estado) {
        this.catalogo = catalogo;
        categoriasModulo = new CategoriasModulo(cliente, this, estado, this::actualizarTrasCambio);
        peliculasModulo = new PeliculasModulo(cliente, this, estado, this::actualizarTrasCambio);
        salasModulo = new SalasAdministracionModulo(cliente, this, estado, this::actualizarTrasCambio);
        funcionesModulo = new FuncionesModulo(cliente, this, estado, this::actualizarTrasCambio);
        productosModulo = new ProductosModulo(cliente, this, estado, this::actualizarTrasCambio);
        modulos = List.of(categoriasModulo, peliculasModulo, salasModulo, funcionesModulo, productosModulo);
        CarteleraApi cartelera = new CarteleraApi(cliente);
        ProductosApi productos = new ProductosApi(cliente);
        cargador = new ModuloSwing(this, estado) {
            @Override
            public void recargar() {
                consultar("administracion", "Cargando datos administrativos...", () -> new DatosComplementarios(
                        cartelera.listarCategorias(), cartelera.listarPeliculas(), productos.listarProductos()),
                        datos -> {
                            datosComplementarios = datos;
                            aplicarDatos();
                        });
            }
        };
        dejarDeEscuchar = catalogo.alActualizar(datos -> {
            datosSalas = datos;
            aplicarDatos();
        });
    }

    public JPanel panelCategorias() { return categoriasModulo.panel(); }
    public JPanel panelPeliculas() { return peliculasModulo.panel(); }
    public JPanel panelSalas() { return salasModulo.panel(); }
    public JPanel panelFunciones() { return funcionesModulo.panel(); }
    public JPanel panelProductos() { return productosModulo.panel(); }

    public void recargar() {
        catalogo.recargar();
        cargador.recargar();
    }

    private void actualizarTrasCambio() {
        catalogo.actualizarTrasCambio();
        cargador.recargar();
    }

    private void aplicarDatos() {
        if (datosSalas == null || datosComplementarios == null) return;
        DatosAdministracion datos = new DatosAdministracion(datosComplementarios.categorias(),
                datosComplementarios.peliculas(), datosSalas.salas(), datosSalas.funciones(),
                datosComplementarios.productos());
        modulos.forEach(modulo -> modulo.aplicarDatos(datos));
    }

    public void detener() {
        cargador.detener();
        dejarDeEscuchar.run();
        modulos.forEach(CrudModulo::detener);
    }

    private record DatosComplementarios(JsonNode categorias, JsonNode peliculas, JsonNode productos) { }
}

package com.tp.cine.escritorio.comun.api;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.fasterxml.jackson.databind.JsonNode;

import java.io.IOException;
import java.util.Map;

public final class ProductosApi {
    private final ClienteApi clienteApi;

    public ProductosApi(ClienteApi clienteApi) {
        this.clienteApi = clienteApi;
    }

    public JsonNode listarProductos() throws IOException, InterruptedException {
        return clienteApi.get("/productos-confiteria");
    }

    public JsonNode crearProducto(Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.post("/productos-confiteria", cuerpo);
    }

    public JsonNode actualizarProducto(int productoId, Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.put("/productos-confiteria/" + productoId, cuerpo);
    }

    public void eliminarProducto(int productoId) throws IOException, InterruptedException {
        clienteApi.delete("/productos-confiteria/" + productoId);
    }
}

package com.tp.cine.escritorio.comun.api;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.fasterxml.jackson.databind.JsonNode;

import java.io.IOException;
import java.util.Map;

public final class CarteleraApi {
    private final ClienteApi clienteApi;

    public CarteleraApi(ClienteApi clienteApi) {
        this.clienteApi = clienteApi;
    }

    public JsonNode listarCategorias() throws IOException, InterruptedException {
        return clienteApi.get("/categorias");
    }

    public JsonNode crearCategoria(Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.post("/categorias", cuerpo);
    }

    public JsonNode actualizarCategoria(int id, Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.put("/categorias/" + id, cuerpo);
    }

    public void eliminarCategoria(int id) throws IOException, InterruptedException {
        clienteApi.delete("/categorias/" + id);
    }

    public JsonNode listarPeliculas() throws IOException, InterruptedException {
        return clienteApi.get("/peliculas");
    }

    public JsonNode crearPelicula(Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.post("/peliculas", cuerpo);
    }

    public JsonNode actualizarPelicula(int id, Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.put("/peliculas/" + id, cuerpo);
    }

    public void eliminarPelicula(int id) throws IOException, InterruptedException {
        clienteApi.delete("/peliculas/" + id);
    }

    public JsonNode listarFunciones() throws IOException, InterruptedException {
        return clienteApi.get("/funciones");
    }

    public JsonNode crearFuncion(Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.post("/funciones", cuerpo);
    }

    public JsonNode actualizarFuncion(int id, Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.put("/funciones/" + id, cuerpo);
    }

    public void eliminarFuncion(int id) throws IOException, InterruptedException {
        clienteApi.delete("/funciones/" + id);
    }

    public JsonNode consultarEntradasActivas(int funcionId) throws IOException, InterruptedException {
        return clienteApi.get("/funciones/" + funcionId + "/entradas-activas");
    }

    public JsonNode actualizarHorario(int funcionId, Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.put("/funciones/" + funcionId + "/horario", cuerpo);
    }
}

package com.tp.cine.escritorio.comun.api;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.fasterxml.jackson.databind.JsonNode;

import java.io.IOException;
import java.util.Map;

public final class SesionApi {
    private final ClienteApi clienteApi;

    public SesionApi(ClienteApi clienteApi) {
        this.clienteApi = clienteApi;
    }

    public JsonNode iniciarSesion(String usuario, String contrasenia) throws IOException, InterruptedException {
        clienteApi.post("/sesion/personal", Map.of("usuario", usuario, "contrasenia", contrasenia));
        return consultarSesion();
    }

    public JsonNode consultarSesion() throws IOException, InterruptedException {
        return clienteApi.get("/sesion/personal");
    }

    public void cerrarSesion() throws IOException, InterruptedException {
        clienteApi.delete("/sesion");
    }
}

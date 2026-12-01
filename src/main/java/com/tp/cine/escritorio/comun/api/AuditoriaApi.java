package com.tp.cine.escritorio.comun.api;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.fasterxml.jackson.databind.JsonNode;

import java.io.IOException;

public final class AuditoriaApi {
    private final ClienteApi clienteApi;

    public AuditoriaApi(ClienteApi clienteApi) {
        this.clienteApi = clienteApi;
    }

    public JsonNode listarActividad() throws IOException, InterruptedException {
        return clienteApi.get("/auditorias");
    }
}

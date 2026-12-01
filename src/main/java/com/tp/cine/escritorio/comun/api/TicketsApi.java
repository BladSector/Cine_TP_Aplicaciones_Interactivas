package com.tp.cine.escritorio.comun.api;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.fasterxml.jackson.databind.JsonNode;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

public final class TicketsApi {
    private final ClienteApi clienteApi;

    public TicketsApi(ClienteApi clienteApi) {
        this.clienteApi = clienteApi;
    }

    public JsonNode listarTickets() throws IOException, InterruptedException {
        return clienteApi.get("/tickets");
    }

    public JsonNode buscarPorId(int ticketId) throws IOException, InterruptedException {
        return clienteApi.get("/tickets/" + ticketId);
    }

    public JsonNode buscarPorQr(String codigo) throws IOException, InterruptedException {
        String codigoCodificado = URLEncoder.encode(codigo, StandardCharsets.UTF_8).replace("+", "%20");
        return clienteApi.get("/tickets/qr/" + codigoCodificado);
    }

    public JsonNode validarEntradas(int ticketId) throws IOException, InterruptedException {
        return clienteApi.put("/tickets/" + ticketId + "/validar-entradas", null);
    }

    public JsonNode entregarConsumos(int ticketId) throws IOException, InterruptedException {
        return clienteApi.put("/tickets/" + ticketId + "/entregar-consumos", null);
    }

    public JsonNode reembolsarTicket(int ticketId) throws IOException, InterruptedException {
        return clienteApi.put("/tickets/" + ticketId + "/reembolsar", null);
    }

    public JsonNode listarConsumos() throws IOException, InterruptedException {
        return clienteApi.get("/items-consumo");
    }

    public JsonNode entregarConsumo(int consumoId) throws IOException, InterruptedException {
        return clienteApi.put("/items-consumo/" + consumoId + "/entregar", null);
    }
}

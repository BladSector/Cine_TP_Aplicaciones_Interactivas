package com.tp.cine.escritorio.comun.api;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.fasterxml.jackson.databind.JsonNode;

import java.io.IOException;
import java.util.Map;

public final class SalasApi {
    private final ClienteApi clienteApi;

    public SalasApi(ClienteApi clienteApi) {
        this.clienteApi = clienteApi;
    }

    public JsonNode listarSalas() throws IOException, InterruptedException {
        return clienteApi.get("/salas");
    }

    public JsonNode crearSala(Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.post("/salas/con-matriz", cuerpo);
    }

    public JsonNode actualizarDistribucion(int salaId, Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.put("/salas/" + salaId + "/distribucion", cuerpo);
    }

    public JsonNode cambiarEstado(int salaId, Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.put("/salas/" + salaId + "/estado", cuerpo);
    }

    public void eliminarSala(int salaId) throws IOException, InterruptedException {
        clienteApi.delete("/salas/" + salaId);
    }

    public JsonNode listarButacas() throws IOException, InterruptedException {
        return clienteApi.get("/butacas");
    }

    public JsonNode listarButacasOcupadas(int funcionId) throws IOException, InterruptedException {
        return clienteApi.get("/funciones/" + funcionId + "/butacas-ocupadas");
    }

    public JsonNode ocuparButaca(int butacaId) throws IOException, InterruptedException {
        return clienteApi.put("/butacas/" + butacaId + "/ocupar", null);
    }

    public JsonNode liberarButaca(int butacaId) throws IOException, InterruptedException {
        return clienteApi.put("/butacas/" + butacaId + "/liberar", null);
    }

    public JsonNode habilitarButaca(int butacaId) throws IOException, InterruptedException {
        return clienteApi.put("/butacas/" + butacaId + "/habilitar", null);
    }

    public JsonNode marcarButacaFueraDeServicio(int butacaId, Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.put("/butacas/" + butacaId + "/fuera-de-servicio", cuerpo);
    }

    public JsonNode consultarImpactoButacaFueraDeServicio(int butacaId) throws IOException, InterruptedException {
        return clienteApi.get("/butacas/" + butacaId + "/impacto-fuera-de-servicio");
    }

    public JsonNode listarAvisos() throws IOException, InterruptedException {
        return clienteApi.get("/avisos-sala");
    }

    public JsonNode listarAvisosPendientes() throws IOException, InterruptedException {
        return clienteApi.get("/avisos-sala/pendientes");
    }

    public JsonNode marcarAvisoLeido(long avisoId) throws IOException, InterruptedException {
        return clienteApi.put("/avisos-sala/" + avisoId + "/leer", null);
    }
}

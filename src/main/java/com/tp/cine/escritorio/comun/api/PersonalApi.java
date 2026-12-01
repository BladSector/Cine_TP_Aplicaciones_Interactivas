package com.tp.cine.escritorio.comun.api;

import com.tp.cine.escritorio.comun.ClienteApi;
import com.fasterxml.jackson.databind.JsonNode;

import java.io.IOException;
import java.util.Map;

public final class PersonalApi {
    private final ClienteApi clienteApi;

    public PersonalApi(ClienteApi clienteApi) {
        this.clienteApi = clienteApi;
    }

    public JsonNode listarEmpleados() throws IOException, InterruptedException {
        return clienteApi.get("/empleados");
    }

    public JsonNode listarEmpleadosActivos() throws IOException, InterruptedException {
        return clienteApi.get("/empleados/activos");
    }

    public JsonNode crearEmpleado(Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.post("/empleados", cuerpo);
    }

    public JsonNode activarEmpleado(int empleadoId) throws IOException, InterruptedException {
        return clienteApi.put("/empleados/" + empleadoId + "/activar", null);
    }

    public JsonNode desactivarEmpleado(int empleadoId) throws IOException, InterruptedException {
        return clienteApi.put("/empleados/" + empleadoId + "/desactivar", null);
    }

    public JsonNode restablecerContrasenia(int empleadoId, Map<String, Object> cuerpo) throws IOException, InterruptedException {
        return clienteApi.put("/empleados/" + empleadoId + "/contrasenia", cuerpo);
    }
}

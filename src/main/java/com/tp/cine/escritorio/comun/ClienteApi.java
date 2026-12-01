package com.tp.cine.escritorio.comun;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

public class ClienteApi {
    private final URI uriBase;
    private final HttpClient clienteHttp;
    private final ObjectMapper conversorJson;

    public ClienteApi(String urlBase) {
        String urlNormalizada = urlBase.endsWith("/") ? urlBase : urlBase + "/";
        this.uriBase = URI.create(urlNormalizada);
        // Conserva la cookie de sesión para que todas las peticiones pertenezcan al usuario autenticado.
        CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        this.clienteHttp = HttpClient.newBuilder()
                .cookieHandler(cookies)
                .connectTimeout(Duration.ofSeconds(10))
                .build();
        this.conversorJson = new ObjectMapper().findAndRegisterModules();
    }

    public JsonNode get(String ruta) throws IOException, InterruptedException {
        return enviar("GET", ruta, null);
    }

    public JsonNode post(String ruta, Object cuerpo) throws IOException, InterruptedException {
        return enviar("POST", ruta, cuerpo);
    }

    public JsonNode put(String ruta, Object cuerpo) throws IOException, InterruptedException {
        return enviar("PUT", ruta, cuerpo);
    }

    public void delete(String ruta) throws IOException, InterruptedException {
        enviar("DELETE", ruta, null);
    }

    private JsonNode enviar(String metodo, String ruta, Object cuerpo) throws IOException, InterruptedException {
        HttpRequest.BodyPublisher publicador = cuerpo == null
                ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(conversorJson.writeValueAsString(cuerpo));

        HttpRequest solicitud = HttpRequest.newBuilder(uriBase.resolve(quitarBarraInicial(ruta)))
                .timeout(Duration.ofSeconds(20))
                .header("Accept", "application/json")
                .header("Content-Type", "application/json")
                .method(metodo, publicador)
                .build();

        HttpResponse<String> respuesta = clienteHttp.send(solicitud, HttpResponse.BodyHandlers.ofString());
        if (respuesta.statusCode() < 200 || respuesta.statusCode() >= 300) {
            throw new ExcepcionApi(respuesta.statusCode(), obtenerMensaje(respuesta.body()));
        }
        if (respuesta.body() == null || respuesta.body().isBlank()) {
            return conversorJson.nullNode();
        }
        return conversorJson.readTree(respuesta.body());
    }

    private String obtenerMensaje(String cuerpo) {
        if (cuerpo == null || cuerpo.isBlank()) {
            return "La API no devolvio detalles del error.";
        }
        try {
            JsonNode respuesta = conversorJson.readTree(cuerpo);
            if (respuesta.hasNonNull("message")) {
                return respuesta.get("message").asText();
            }
            if (respuesta.hasNonNull("error") && respuesta.get("error").isTextual()) {
                return respuesta.get("error").asText();
            }
        } catch (IOException ignored) {
        }
        return cuerpo;
    }

    private String quitarBarraInicial(String ruta) {
        return ruta.startsWith("/") ? ruta.substring(1) : ruta;
    }

    public static class ExcepcionApi extends RuntimeException {
        private final int estadoHttp;

        public ExcepcionApi(int estadoHttp, String mensaje) {
            super(mensaje);
            this.estadoHttp = estadoHttp;
        }

        public int getStatus() {
            return estadoHttp;
        }
    }
}

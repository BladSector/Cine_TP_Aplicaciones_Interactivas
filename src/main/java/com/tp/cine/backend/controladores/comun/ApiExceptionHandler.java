package com.tp.cine.backend.controladores.comun;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> manejarEstadoHttp(
            ResponseStatusException excepcion,
            HttpServletRequest peticion
    ) {
        Map<String, Object> error = new LinkedHashMap<>();
        error.put("timestamp", LocalDateTime.now());
        error.put("status", excepcion.getStatusCode().value());
        error.put("error", excepcion.getStatusCode().toString());
        error.put("message", excepcion.getReason());
        error.put("path", peticion.getRequestURI());

        return ResponseEntity.status(excepcion.getStatusCode()).body(error);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> manejarJsonInvalido(
            HttpMessageNotReadableException excepcion,
            HttpServletRequest peticion
    ) {
        return crearError(HttpStatus.BAD_REQUEST, "El cuerpo JSON no es válido.", peticion);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> manejarIntegridad(
            DataIntegrityViolationException excepcion,
            HttpServletRequest peticion
    ) {
        return crearError(HttpStatus.CONFLICT, "La operacion viola una relacion existente en la base de datos.", peticion);
    }

    private ResponseEntity<Map<String, Object>> crearError(
            HttpStatus estado,
            String mensaje,
            HttpServletRequest peticion
    ) {
        Map<String, Object> error = new LinkedHashMap<>();
        error.put("timestamp", LocalDateTime.now());
        error.put("status", estado.value());
        error.put("error", estado.getReasonPhrase());
        error.put("message", mensaje);
        error.put("path", peticion.getRequestURI());
        return ResponseEntity.status(estado).body(error);
    }
}

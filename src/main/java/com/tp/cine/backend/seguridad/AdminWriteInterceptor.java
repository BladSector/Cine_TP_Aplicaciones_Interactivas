package com.tp.cine.backend.seguridad;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import com.tp.cine.backend.modelo.enums.Permiso;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import com.tp.cine.backend.servicios.usuarios.SesionService;

import java.util.Set;

@Component
public class AdminWriteInterceptor implements HandlerInterceptor {
    private static final Set<String> METODOS_DE_ESCRITURA = Set.of("POST", "PUT", "PATCH", "DELETE");
    private final SesionService sesionService;

    public AdminWriteInterceptor(SesionService sesionService) {
        this.sesionService = sesionService;
    }

    @Override
    public boolean preHandle(HttpServletRequest peticion, HttpServletResponse respuesta, Object manejador) {
        if (METODOS_DE_ESCRITURA.contains(peticion.getMethod())) {
            var sesion = peticion.getSession(false);
            if ("PUT".equals(peticion.getMethod())
                    && peticion.getRequestURI().matches("/tickets/\\d+/cancelar-compra")
                    && sesionService.obtenerEspectadorId(sesion) != null) {
                // El service valida que sea su ticket y que aún pueda cancelarlo.
                return true;
            }
            if (sesionService.esDuenio(sesion)) {
                return true;
            }
            Permiso permisoRequerido = permisoRequerido(peticion);
            if (permisoRequerido != null) {
                sesionService.validarPermiso(sesion, permisoRequerido);
                return true;
            }
            sesionService.validarDuenio(sesion);
        }
        return true;
    }

    // Solo estas operaciones se delegan al empleado; las demás escrituras quedan reservadas al dueño.
    private Permiso permisoRequerido(HttpServletRequest peticion) {
        String ruta = peticion.getRequestURI();
        if ("PUT".equals(peticion.getMethod()) && (ruta.matches("/salas/\\d+/estado")
                || ruta.matches("/butacas/\\d+/(fuera-de-servicio|habilitar)"))) {
            return Permiso.GESTIONAR_SALAS;
        }
        if ("PUT".equals(peticion.getMethod()) && (ruta.matches("/entradas/\\d+/escanear")
                || ruta.matches("/tickets/\\d+/(validar-entradas|procesar-ingreso)"))) {
            return Permiso.VALIDAR_TICKETS;
        }
        if ("PUT".equals(peticion.getMethod()) && (ruta.matches("/items-consumo/\\d+/entregar")
                || ruta.matches("/tickets/\\d+/entregar-consumos"))) {
            return Permiso.OPERAR_POS;
        }
        if ("PUT".equals(peticion.getMethod()) && ruta.matches("/entradas/\\d+/reembolsar")) {
            return Permiso.AUTORIZAR_REEMBOLSO;
        }
        if ("PUT".equals(peticion.getMethod()) && ruta.matches("/tickets/\\d+/reembolsar")) {
            return Permiso.AUTORIZAR_REEMBOLSO;
        }
        return null;
    }
}

package com.tp.cine.backend.controladores.instalaciones;

import com.tp.cine.backend.seguridad.AuditoriaInterceptor;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import com.tp.cine.backend.modelo.entidades.Empleado;
import com.tp.cine.backend.modelo.enums.Permiso;
import com.tp.cine.backend.modelo.entidades.Sala;
import com.tp.cine.backend.modelo.enums.EstadoSala;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import com.tp.cine.backend.servicios.instalaciones.SalaService;
import com.tp.cine.backend.servicios.usuarios.EmpleadoService;
import com.tp.cine.backend.servicios.usuarios.SesionService;

import java.util.List;

@RestController
@RequestMapping("/salas")
public class SalaController {
    private final SalaService salaService;
    private final SesionService sesionService;
    private final EmpleadoService empleadoService;

    public SalaController(SalaService salaService, SesionService sesionService,
                          EmpleadoService empleadoService) {
        this.salaService = salaService;
        this.sesionService = sesionService;
        this.empleadoService = empleadoService;
    }

    @GetMapping
    public List<SalaResponse> listar() {
        return salaService.listar().stream()
                .map(SalaResponse::desde)
                .toList();
    }

    @GetMapping("/{id}")
    public SalaResponse buscarPorId(@PathVariable int id) {
        return SalaResponse.desde(salaService.buscarPorId(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SalaResponse guardar(@RequestBody SalaRequest peticion) {
        return SalaResponse.desde(salaService.guardar(peticion.nombre(), peticion.capacidad()));
    }

    @PostMapping("/con-butacas")
    @ResponseStatus(HttpStatus.CREATED)
    public SalaResponse guardarConButacas(@RequestBody SalaConButacasRequest peticion) {
        return SalaResponse.desde(salaService.guardarConButacas(
                peticion.nombre(),
                peticion.filas(),
                peticion.butacasPorFila()
        ));
    }

    @PostMapping("/con-matriz")
    @ResponseStatus(HttpStatus.CREATED)
    public SalaResponse guardarConMatriz(@RequestBody SalaConMatrizRequest peticion) {
        return SalaResponse.desde(salaService.guardarConMatriz(peticion.nombre(), peticion.butacas()));
    }

    @PutMapping("/{id}")
    public SalaResponse actualizar(@PathVariable int id, @RequestBody SalaRequest peticion) {
        return SalaResponse.desde(salaService.actualizar(id, peticion.nombre(), peticion.capacidad()));
    }

    @PutMapping("/{id}/matriz")
    public SalaResponse actualizarConMatriz(@PathVariable int id, @RequestBody SalaMatrizUpdateRequest peticion) {
        return SalaResponse.desde(salaService.actualizarConMatriz(id, peticion.nombre(), peticion.butacasActivasIds()));
    }

    @PutMapping("/{id}/distribucion")
    public SalaResponse actualizarDistribucion(@PathVariable int id,
                                                @RequestBody SalaConMatrizRequest peticion) {
        return SalaResponse.desde(salaService.actualizarDistribucion(id, peticion.nombre(), peticion.butacas()));
    }

    @PutMapping("/{id}/estado")
    public SalaResponse cambiarEstado(@PathVariable int id, @RequestBody EstadoSalaRequest peticionEstado,
                                      HttpSession sesion, HttpServletRequest peticion) {
        sesionService.validarPermiso(sesion, Permiso.GESTIONAR_SALAS);
        Sala sala = salaService.cambiarEstado(
                id,
                peticionEstado.estado(),
                peticionEstado.descripcion(),
                sesionService.obtenerEmpleadoId(sesion),
                peticionEstado.destinatarioEmpleadoId()
        );
        peticion.setAttribute(
                AuditoriaInterceptor.DETALLE_PERSONALIZADO_REQUEST,
                detalleCambioEstado(sala, peticionEstado)
        );
        return SalaResponse.desde(sala);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable int id) {
        salaService.eliminar(id);
    }

    public record SalaRequest(String nombre, int capacidad) {
    }

    public record SalaConButacasRequest(String nombre, int filas, int butacasPorFila) {
    }

    public record SalaConMatrizRequest(String nombre, List<SalaService.UbicacionButaca> butacas) {
    }

    public record SalaMatrizUpdateRequest(String nombre, List<Integer> butacasActivasIds) {
    }

    public record EstadoSalaRequest(EstadoSala estado, String descripcion,
                                    Integer destinatarioEmpleadoId) {
    }

    private String detalleCambioEstado(Sala sala, EstadoSalaRequest peticion) {
        StringBuilder detalle = new StringBuilder()
                .append("Sala: ").append(sala.getNombre())
                .append(". Nuevo estado: ").append(nombreEstado(peticion.estado()))
                .append(". Destinatario: ").append(nombreDestinatario(peticion.destinatarioEmpleadoId()))
                .append('.');
        if (peticion.descripcion() != null && !peticion.descripcion().isBlank()) {
            detalle.append(" Mensaje: ").append(peticion.descripcion().trim()).append('.');
        }
        return detalle.toString();
    }

    private String nombreDestinatario(Integer empleadoId) {
        if (empleadoId == null) {
            return "todos los empleados";
        }
        Empleado empleado = empleadoService.buscarPorId(empleadoId);
        return empleado.getNombre() + " " + empleado.getApellido()
                + " (" + empleado.getUsuario() + ")";
    }

    private String nombreEstado(EstadoSala estado) {
        return switch (estado) {
            case DISPONIBLE -> "Disponible";
            case LIMPIEZA -> "Limpieza";
            case CERRADA -> "Cerrada";
            case PROBLEMA_PARTICULAR -> "Problema particular";
        };
    }

    public record SalaResponse(int id, String nombre, int capacidad, EstadoSala estado,
                               String detalleEstado) {
        public static SalaResponse desde(Sala sala) {
            return new SalaResponse(
                    sala.getId(),
                    sala.getNombre(),
                    sala.getCapacidad(),
                    sala.getEstado(),
                    sala.getDetalleEstado()
            );
        }
    }
}

package com.tp.cine.backend.controladores.instalaciones;

import jakarta.servlet.http.HttpSession;
import com.tp.cine.backend.modelo.entidades.Butaca;
import com.tp.cine.backend.modelo.enums.EstadoButaca;
import com.tp.cine.backend.modelo.enums.Permiso;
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
import com.tp.cine.backend.servicios.instalaciones.ButacaService;
import com.tp.cine.backend.servicios.usuarios.SesionService;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/butacas")
public class ButacaController {
    private final ButacaService butacaService;
    private final SesionService sesionService;

    public ButacaController(ButacaService butacaService, SesionService sesionService) {
        this.butacaService = butacaService;
        this.sesionService = sesionService;
    }

    @GetMapping
    public List<ButacaResponse> listar() {
        return butacaService.listar().stream()
                .map(ButacaResponse::desde)
                .toList();
    }

    @GetMapping("/{id}")
    public ButacaResponse buscarPorId(@PathVariable int id) {
        return ButacaResponse.desde(butacaService.buscarPorId(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ButacaResponse guardar(@RequestBody ButacaRequest peticion) {
        return ButacaResponse.desde(butacaService.guardar(peticion.fila(), peticion.numero(), peticion.salaId()));
    }

    @PutMapping("/{id}")
    public ButacaResponse actualizar(@PathVariable int id, @RequestBody ButacaRequest peticion) {
        return ButacaResponse.desde(butacaService.actualizar(id, peticion.fila(), peticion.numero(), peticion.salaId()));
    }

    @PutMapping("/{id}/bloquear")
    public ButacaResponse bloquear(@PathVariable int id, @RequestBody BloqueoRequest peticion) {
        return ButacaResponse.desde(butacaService.bloquear(id, peticion.minutos()));
    }

    @PutMapping("/{id}/ocupar")
    public ButacaResponse ocupar(@PathVariable int id) {
        return ButacaResponse.desde(butacaService.ocupar(id));
    }

    @PutMapping("/{id}/liberar")
    public ButacaResponse liberar(@PathVariable int id) {
        return ButacaResponse.desde(butacaService.liberar(id));
    }

    @GetMapping("/{id}/impacto-fuera-de-servicio")
    public ButacaService.ImpactoFueraDeServicio consultarImpactoFueraDeServicio(
            @PathVariable int id, HttpSession sesion) {
        sesionService.validarPermiso(sesion, Permiso.GESTIONAR_SALAS);
        return butacaService.consultarImpactoFueraDeServicio(id);
    }

    @PutMapping("/{id}/fuera-de-servicio")
    public ButacaResponse marcarFueraDeServicio(
            @PathVariable int id,
            @RequestBody(required = false) EstadoButacaRequest peticion,
            HttpSession sesion) {
        sesionService.validarPermiso(sesion, Permiso.GESTIONAR_SALAS);
        String descripcion = peticion == null ? null : peticion.descripcion();
        Integer destinatarioEmpleadoId = peticion == null ? null : peticion.destinatarioEmpleadoId();
        return ButacaResponse.desde(butacaService.marcarFueraDeServicio(
                id,
                descripcion,
                sesionService.obtenerEmpleadoId(sesion),
                destinatarioEmpleadoId,
                peticion != null && Boolean.TRUE.equals(peticion.confirmarVentasAfectadas())
        ));
    }

    @PutMapping("/{id}/habilitar")
    public ButacaResponse habilitar(@PathVariable int id) {
        return ButacaResponse.desde(butacaService.habilitarFueraDeServicio(id));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable int id) {
        butacaService.eliminar(id);
    }

    public record ButacaRequest(String fila, int numero, int salaId) {
    }

    public record BloqueoRequest(int minutos) {
    }

    public record EstadoButacaRequest(String descripcion, Integer destinatarioEmpleadoId,
                                      Boolean confirmarVentasAfectadas) {
    }

    public record ButacaResponse(int id, String fila, int numero, String butacaNombre,
                                 EstadoButaca estado, LocalDateTime bloqueoHasta, int salaId, String salaNombre,
                                 boolean espacioSillaDeRuedas) {
        public static ButacaResponse desde(Butaca butaca) {
            return new ButacaResponse(
                    butaca.getId(),
                    butaca.getFila(),
                    butaca.getNumero(),
                    butaca.getFila() + butaca.getNumero(),
                    butaca.getEstado(),
                    butaca.getBloqueoHasta(),
                    butaca.getSala().getId(),
                    butaca.getSala().getNombre(),
                    butaca.isEspacioSillaDeRuedas()
            );
        }
    }
}

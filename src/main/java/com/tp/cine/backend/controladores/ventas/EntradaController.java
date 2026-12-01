package com.tp.cine.backend.controladores.ventas;

import com.tp.cine.backend.modelo.entidades.Entrada;
import com.tp.cine.backend.modelo.enums.EstadoEntrada;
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
import com.tp.cine.backend.servicios.ventas.EntradaService;
import com.tp.cine.backend.servicios.usuarios.SesionService;
import jakarta.servlet.http.HttpSession;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/entradas")
public class EntradaController {
    private final EntradaService entradaService;
    private final SesionService sesionService;

    public EntradaController(EntradaService entradaService, SesionService sesionService) {
        this.entradaService = entradaService;
        this.sesionService = sesionService;
    }

    @GetMapping
    public List<EntradaResponse> listar(HttpSession sesion) {
        List<Entrada> entradas = sesionService.esPersonal(sesion)
                ? entradaService.listar()
                : entradaService.listarPorEspectador(requerirEspectador(sesion));
        return entradas.stream()
                .map(EntradaResponse::desde)
                .toList();
    }

    @GetMapping("/{id}")
    public EntradaResponse buscarPorId(@PathVariable int id, HttpSession sesion) {
        Entrada entrada = entradaService.buscarPorId(id);
        if (!sesionService.esPersonal(sesion)) {
            sesionService.validarEspectador(sesion, entrada.getEspectador().getId());
        }
        return EntradaResponse.desde(entrada);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EntradaResponse vender(@RequestBody EntradaRequest peticion) {
        return EntradaResponse.desde(entradaService.vender(
                peticion.precio(),
                peticion.espectadorId(),
                peticion.funcionId(),
                peticion.butacaId()
        ));
    }

    @PutMapping("/{id}/pendiente-pago")
    public EntradaResponse marcarPendienteDePago(@PathVariable int id) {
        return EntradaResponse.desde(entradaService.marcarPendienteDePago(id));
    }

    @PutMapping("/{id}/pagar")
    public EntradaResponse pagar(@PathVariable int id) {
        return EntradaResponse.desde(entradaService.pagar(id));
    }

    @PutMapping("/{id}/escanear")
    public EntradaResponse escanear(@PathVariable int id) {
        return EntradaResponse.desde(entradaService.escanear(id));
    }

    @PutMapping("/{id}/reembolsar")
    public EntradaResponse reembolsar(@PathVariable int id) {
        return EntradaResponse.desde(entradaService.reembolsar(id));
    }

    @PutMapping("/{id}/cancelar")
    public EntradaResponse cancelar(@PathVariable int id) {
        return EntradaResponse.desde(entradaService.cancelar(id));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable int id) {
        entradaService.eliminar(id);
    }

    private int requerirEspectador(HttpSession sesion) {
        Integer espectadorId = sesionService.obtenerEspectadorId(sesion);
        if (espectadorId == null) {
            throw new org.springframework.web.server.ResponseStatusException(HttpStatus.UNAUTHORIZED, "Debe iniciar sesion.");
        }
        return espectadorId;
    }

    public record EntradaRequest(double precio, int espectadorId, int funcionId, int butacaId) {
    }

    public record EntradaResponse(int id, double precio, EstadoEntrada estado, LocalDateTime horario,
                                  int espectadorId, String espectadorNombre,
                                  int funcionId, String funcionDetalle, String peliculaTitulo, String salaNombre,
                                  int butacaId, String butacaNombre, Integer ticketId) {
        public static EntradaResponse desde(Entrada entrada) {
            Integer ticketId = entrada.getTicket() == null ? null : entrada.getTicket().getId();
            return new EntradaResponse(
                    entrada.getId(),
                    entrada.getPrecio(),
                    entrada.getEstado(),
                    entrada.getHorario(),
                    entrada.getEspectador().getId(),
                    entrada.getEspectador().getNombre() + " " + entrada.getEspectador().getApellido(),
                    entrada.getFuncion().getId(),
                    entrada.getFuncion().getFecha() + " " + entrada.getFuncion().getHorario(),
                    entrada.getFuncion().getPelicula().getTitulo(),
                    entrada.getFuncion().getSala().getNombre(),
                    entrada.getButaca().getId(),
                    entrada.getButaca().getFila() + entrada.getButaca().getNumero(),
                    ticketId
            );
        }
    }
}

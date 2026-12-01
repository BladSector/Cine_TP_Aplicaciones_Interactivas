package com.tp.cine.backend.controladores.ventas;

import com.tp.cine.backend.modelo.entidades.Ticket;
import com.tp.cine.backend.modelo.entidades.Suscripcion;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import com.tp.cine.backend.servicios.ventas.CompraService;
import com.tp.cine.backend.servicios.ventas.MembresiaService;
import com.tp.cine.backend.servicios.ventas.TicketService;
import com.tp.cine.backend.servicios.usuarios.SesionService;
import jakarta.servlet.http.HttpSession;

import java.util.List;

@RestController
@RequestMapping("/compras")
public class CompraController {
    private final CompraService compraService;
    private final MembresiaService membresiaService;
    private final TicketService ticketService;
    private final SesionService sesionService;

    public CompraController(CompraService compraService, MembresiaService membresiaService,
                            TicketService ticketService, SesionService sesionService) {
        this.compraService = compraService;
        this.membresiaService = membresiaService;
        this.ticketService = ticketService;
        this.sesionService = sesionService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TicketController.TicketResponse comprar(@RequestBody CompraRequest peticion, HttpSession sesion,
            @RequestHeader(value = "Idempotency-Key", required = false) String claveOperacion) {
        sesionService.validarEspectador(sesion, peticion.espectadorId());
        Ticket ticket = compraService.comprar(
                peticion.espectadorId(),
                peticion.metodoDePagoId(),
                peticion.funcionId(),
                peticion.butacasIds(),
                peticion.items(),
                peticion.debeGuardarMetodoDePago(),
                claveOperacion
        );
        return crearRespuesta(ticket);
    }

    @PostMapping("/candy")
    @ResponseStatus(HttpStatus.CREATED)
    public TicketController.TicketResponse comprarCandy(@RequestBody CompraCandyRequest peticion,
                                                         HttpSession sesion,
            @RequestHeader(value = "Idempotency-Key", required = false) String claveOperacion) {
        sesionService.validarEspectador(sesion, peticion.espectadorId());
        Ticket ticket = compraService.comprarConsumibles(
                peticion.espectadorId(),
                peticion.metodoDePagoId(),
                peticion.items(),
                peticion.debeGuardarMetodoDePago(),
                claveOperacion
        );
        return crearRespuesta(ticket);
    }

    @PostMapping("/membresia")
    @ResponseStatus(HttpStatus.CREATED)
    public MembresiaController.SuscripcionResponse comprarMembresia(@RequestBody CompraMembresiaRequest peticion,
                                                                     HttpSession sesion) {
        sesionService.validarEspectador(sesion, peticion.espectadorId());
        Suscripcion suscripcion = membresiaService.comprar(
                peticion.espectadorId(),
                peticion.metodoDePagoId(),
                peticion.membresiaId()
        );
        return MembresiaController.SuscripcionResponse.desde(
                suscripcion,
                membresiaService.calcularFechaCambioProgramado(suscripcion)
        );
    }

    private TicketController.TicketResponse crearRespuesta(Ticket ticket) {
        List<TicketController.ItemConsumoDetalle> items = ticket.getItemsConsumo().stream()
                .map(item -> TicketController.ItemConsumoDetalle.desde(item, ticketService.calcularSubtotal(item)))
                .toList();
        return TicketController.TicketResponse.desde(
                ticket,
                ticketService.calcularEstado(ticket),
                ticketService.calcularTotal(ticket),
                items,
                ticketService.evaluarCancelacion(ticket)
        );
    }

    public record CompraRequest(int espectadorId, int metodoDePagoId, int funcionId,
                                List<Integer> butacasIds, List<CompraService.ItemCompra> items,
                                Boolean guardarMetodoPago) {
        public boolean debeGuardarMetodoDePago() {
            return guardarMetodoPago == null || guardarMetodoPago;
        }
    }

    public record CompraCandyRequest(int espectadorId, int metodoDePagoId,
                                     List<CompraService.ItemCompra> items,
                                     Boolean guardarMetodoPago) {
        public boolean debeGuardarMetodoDePago() {
            return guardarMetodoPago == null || guardarMetodoPago;
        }
    }

    public record CompraMembresiaRequest(int espectadorId, int metodoDePagoId, int membresiaId) {
    }
}

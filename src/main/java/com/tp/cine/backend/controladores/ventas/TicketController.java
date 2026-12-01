package com.tp.cine.backend.controladores.ventas;

import com.tp.cine.backend.modelo.entidades.Butaca;
import com.tp.cine.backend.modelo.entidades.Pelicula;
import com.tp.cine.backend.modelo.entidades.Sala;

import com.tp.cine.backend.modelo.entidades.Entrada;
import com.tp.cine.backend.modelo.entidades.ItemConsumo;
import com.tp.cine.backend.modelo.enums.EstadoConsumo;
import com.tp.cine.backend.modelo.enums.EstadoEntrada;
import com.tp.cine.backend.modelo.enums.EstadoTicket;
import com.tp.cine.backend.modelo.enums.Permiso;
import com.tp.cine.backend.modelo.entidades.Ticket;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import com.tp.cine.backend.servicios.ventas.TicketService;
import com.tp.cine.backend.servicios.usuarios.SesionService;
import jakarta.servlet.http.HttpSession;

import java.util.List;

@RestController
@RequestMapping("/tickets")
public class TicketController {
    private final TicketService ticketService;
    private final SesionService sesionService;

    public TicketController(TicketService ticketService, SesionService sesionService) {
        this.ticketService = ticketService;
        this.sesionService = sesionService;
    }

    @GetMapping
    public List<TicketResponse> listar(HttpSession sesion) {
        List<Ticket> tickets = puedeOperarTickets(sesion)
                ? ticketService.listar()
                : ticketService.listarPorEspectador(requerirEspectador(sesion));
        return tickets.stream()
                .map(this::crearRespuesta)
                .toList();
    }

    @GetMapping("/{id}")
    public TicketResponse buscarPorId(@PathVariable int id, HttpSession sesion) {
        Ticket ticket = ticketService.buscarPorId(id);
        validarPropietarioOAdmin(ticket, sesion);
        return crearRespuesta(ticket);
    }

    @GetMapping("/qr/{codigoQR}")
    public TicketResponse buscarPorCodigoQR(@PathVariable String codigoQR, HttpSession sesion) {
        sesionService.validarPermiso(sesion, Permiso.VALIDAR_TICKETS);
        return crearRespuesta(ticketService.buscarPorCodigoQR(codigoQR));
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> descargarPdf(@PathVariable int id, HttpSession sesion) {
        Ticket ticket = ticketService.buscarPorId(id);
        validarPropietarioOAdmin(ticket, sesion);
        byte[] pdf = ticketService.generarPdf(id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=ticket-" + id + ".pdf")
                .body(pdf);
    }

    @PutMapping("/{id}/validar-entradas")
    public TicketResponse validarEntradas(@PathVariable int id, HttpSession sesion) {
        sesionService.validarPermiso(sesion, Permiso.VALIDAR_TICKETS);
        return crearRespuesta(ticketService.validarEntradas(id));
    }

    @PutMapping("/{id}/entregar-consumos")
    public TicketResponse entregarConsumos(@PathVariable int id, HttpSession sesion) {
        sesionService.validarPermiso(sesion, Permiso.OPERAR_POS);
        return crearRespuesta(ticketService.entregarConsumos(id));
    }

    @PutMapping("/{id}/procesar-ingreso")
    public TicketResponse procesarIngreso(@PathVariable int id, HttpSession sesion) {
        sesionService.validarPermiso(sesion, Permiso.VALIDAR_TICKETS);
        sesionService.validarPermiso(sesion, Permiso.OPERAR_POS);
        return crearRespuesta(ticketService.procesarIngreso(id));
    }

    @PutMapping("/{id}/reembolsar")
    public TicketResponse reembolsar(@PathVariable int id, HttpSession sesion) {
        sesionService.validarPermiso(sesion, Permiso.AUTORIZAR_REEMBOLSO);
        return crearRespuesta(ticketService.reembolsar(id));
    }

    @PutMapping("/{id}/cancelar-compra")
    public TicketResponse cancelarCompra(@PathVariable int id, HttpSession sesion) {
        return crearRespuesta(ticketService.cancelarPorEspectador(id, requerirEspectador(sesion)));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TicketResponse guardar(@RequestBody TicketRequest peticion) {
        return crearRespuesta(ticketService.guardar(peticion.espectadorId(), peticion.metodoDePagoId()));
    }

    @PostMapping("/{id}/entradas/{entradaId}")
    public TicketResponse agregarEntrada(@PathVariable int id, @PathVariable int entradaId) {
        return crearRespuesta(ticketService.agregarEntrada(id, entradaId));
    }

    @PostMapping("/{id}/items/{itemId}")
    public TicketResponse agregarItem(@PathVariable int id, @PathVariable int itemId) {
        return crearRespuesta(ticketService.agregarItem(id, itemId));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable int id) {
        ticketService.eliminar(id);
    }

    public TicketResponse crearRespuesta(Ticket ticket) {
        List<ItemConsumoDetalle> items = ticket.getItemsConsumo().stream()
                .map(item -> ItemConsumoDetalle.desde(item, ticketService.calcularSubtotal(item)))
                .toList();
        TicketService.EvaluacionCancelacion cancelacion = ticketService.evaluarCancelacion(ticket);
        return TicketResponse.desde(
                ticket,
                ticketService.calcularEstado(ticket),
                ticketService.calcularTotal(ticket),
                items,
                cancelacion
        );
    }

    private int requerirEspectador(HttpSession sesion) {
        Integer espectadorId = sesionService.obtenerEspectadorId(sesion);
        if (espectadorId == null) {
            throw new org.springframework.web.server.ResponseStatusException(HttpStatus.UNAUTHORIZED, "Debe iniciar sesion.");
        }
        return espectadorId;
    }

    private void validarPropietarioOAdmin(Ticket ticket, HttpSession sesion) {
        if (!puedeOperarTickets(sesion)) {
            sesionService.validarEspectador(sesion, ticket.getEspectador().getId());
        }
    }

    private boolean puedeOperarTickets(HttpSession sesion) {
        return sesionService.tienePermiso(sesion, Permiso.VALIDAR_TICKETS)
                || sesionService.tienePermiso(sesion, Permiso.OPERAR_POS);
    }

    public record TicketRequest(int espectadorId, Integer metodoDePagoId) {
    }

    public record TicketResponse(int id, int espectadorId, String espectadorNombre, String codigoQR,
                                 Integer metodoDePagoId, String metodoDePagoResumen,
                                 EstadoTicket estado, List<EntradaDetalle> entradas,
                                 List<ItemConsumoDetalle> itemsConsumo, double total,
                                 boolean cancelacionPermitida, String limiteCancelacion,
                                 String motivoCancelacion) {
        public static TicketResponse desde(Ticket ticket, EstadoTicket estado, double total,
                                            List<ItemConsumoDetalle> itemsConsumo,
                                            TicketService.EvaluacionCancelacion cancelacion) {
            return new TicketResponse(
                    ticket.getId(),
                    ticket.getEspectador().getId(),
                    ticket.getEspectador().getNombre() + " " + ticket.getEspectador().getApellido(),
                    ticket.getCodigoQR(),
                    ticket.getMetodoDePago() == null ? null : ticket.getMetodoDePago().getId(),
                    ticket.getMetodoDePagoResumen(),
                    estado,
                    ticket.getEntradas().stream().map(EntradaDetalle::desde).toList(),
                    itemsConsumo,
                    total,
                    cancelacion.permitida(),
                    cancelacion.limite() == null ? null : cancelacion.limite().toString(),
                    cancelacion.motivo()
            );
        }
    }

    public record EntradaDetalle(int id, String pelicula, String sala, String butaca, EstadoEntrada estado,
                                 String fecha, String horario, String formato, String idioma, double precio) {
        public static EntradaDetalle desde(Entrada entrada) {
            return new EntradaDetalle(
                    entrada.getId(),
                    entrada.getFuncion().getPelicula().getTitulo(),
                    entrada.getFuncion().getSala().getNombre(),
                    entrada.getButaca().getFila() + entrada.getButaca().getNumero(),
                    entrada.getEstado(),
                    entrada.getFuncion().getFecha().toString(),
                    entrada.getFuncion().getHorario().toString(),
                    entrada.getFuncion().getFormato().name(),
                    entrada.getFuncion().getIdioma().name(),
                    entrada.getPrecio()
            );
        }
    }

    public record ItemConsumoDetalle(int id, String producto, int cantidad, EstadoConsumo estado, double subtotal) {
        public static ItemConsumoDetalle desde(ItemConsumo itemConsumo, double subtotal) {
            return new ItemConsumoDetalle(
                    itemConsumo.getId(),
                    itemConsumo.getProducto().getNombre(),
                    itemConsumo.getCantidad(),
                    itemConsumo.getEstado(),
                    subtotal
            );
        }
    }
}

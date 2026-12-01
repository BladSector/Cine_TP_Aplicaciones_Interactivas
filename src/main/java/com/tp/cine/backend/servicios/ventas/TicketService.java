package com.tp.cine.backend.servicios.ventas;

import com.tp.cine.backend.servicios.comunicacion.TicketPdfService;
import com.tp.cine.backend.servicios.usuarios.MetodoDePagoService;

import com.tp.cine.backend.modelo.entidades.Entrada;
import com.tp.cine.backend.modelo.entidades.Espectador;
import com.tp.cine.backend.modelo.entidades.ItemConsumo;
import com.tp.cine.backend.modelo.enums.EstadoConsumo;
import com.tp.cine.backend.modelo.enums.EstadoEntrada;
import com.tp.cine.backend.modelo.enums.EstadoTicket;
import com.tp.cine.backend.modelo.entidades.MetodoDePago;
import com.tp.cine.backend.modelo.entidades.Ticket;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.tp.cine.backend.repositorios.ventas.EntradaRepository;
import com.tp.cine.backend.repositorios.usuarios.EspectadorRepository;
import com.tp.cine.backend.repositorios.ventas.ItemConsumoRepository;
import com.tp.cine.backend.repositorios.ventas.TicketRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class TicketService {
    private final TicketRepository ticketRepository;
    private final EspectadorRepository espectadorRepository;
    private final EntradaRepository entradaRepository;
    private final ItemConsumoRepository itemConsumoRepository;
    private final MetodoDePagoService metodoDePagoService;
    private final EntradaService entradaService;
    private final ItemConsumoService itemConsumoService;
    private final TicketPdfService ticketPdfService;

    public TicketService(TicketRepository ticketRepository,
                         EspectadorRepository espectadorRepository,
                         EntradaRepository entradaRepository,
                         ItemConsumoRepository itemConsumoRepository,
                         MetodoDePagoService metodoDePagoService,
                         EntradaService entradaService,
                         ItemConsumoService itemConsumoService,
                         TicketPdfService ticketPdfService) {
        this.ticketRepository = ticketRepository;
        this.espectadorRepository = espectadorRepository;
        this.entradaRepository = entradaRepository;
        this.itemConsumoRepository = itemConsumoRepository;
        this.metodoDePagoService = metodoDePagoService;
        this.entradaService = entradaService;
        this.itemConsumoService = itemConsumoService;
        this.ticketPdfService = ticketPdfService;
    }

    public List<Ticket> listar() {
        return ticketRepository.findAll();
    }

    public List<Ticket> listarPorEspectador(int espectadorId) {
        return ticketRepository.findByEspectadorId(espectadorId);
    }

    public Ticket buscarPorId(int id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe un ticket con ese id."));
    }

    public Ticket buscarPorCodigoQR(String codigoQR) {
        if (codigoQR == null || codigoQR.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El codigo QR es obligatorio.");
        }
        return ticketRepository.findByCodigoQR(codigoQR.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe un ticket con ese codigo QR."));
    }

    private Ticket buscarPorIdConBloqueo(int id) {
        return ticketRepository.findByIdConBloqueo(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe un ticket con ese id."));
    }

    @Transactional
    public Ticket validarEntradas(int id) {
        Ticket ticket = buscarPorIdConBloqueo(id);
        if (ticket.getEntradas().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El ticket no contiene entradas.");
        }
        boolean tieneEntradaInvalida = ticket.getEntradas().stream()
                .anyMatch(entrada -> entrada.getEstado() != EstadoEntrada.PAGADA
                        && entrada.getEstado() != EstadoEntrada.ESCANEADA);
        if (tieneEntradaInvalida) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El ticket contiene entradas que no se pueden validar."
            );
        }
        boolean tieneEntradasPendientes = ticket.getEntradas().stream()
                .anyMatch(entrada -> entrada.getEstado() == EstadoEntrada.PAGADA);
        if (!tieneEntradasPendientes) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Las entradas del ticket ya fueron validadas.");
        }

        ticket.getEntradas().stream()
                .filter(entrada -> entrada.getEstado() == EstadoEntrada.PAGADA)
                .forEach(entrada -> entradaService.escanear(entrada.getId()));
        return ticket;
    }

    @Transactional
    public Ticket entregarConsumos(int id) {
        Ticket ticket = buscarPorIdConBloqueo(id);
        if (ticket.getItemsConsumo().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El ticket no contiene consumos.");
        }
        boolean tieneConsumoCancelado = ticket.getItemsConsumo().stream()
                .anyMatch(item -> item.getEstado() == EstadoConsumo.CANCELADO);
        if (tieneConsumoCancelado) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El ticket contiene consumos cancelados."
            );
        }
        boolean tieneConsumosPendientes = ticket.getItemsConsumo().stream()
                .anyMatch(item -> item.getEstado() == EstadoConsumo.PENDIENTE);
        if (!tieneConsumosPendientes) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Los consumos del ticket ya fueron entregados.");
        }

        ticket.getItemsConsumo().stream()
                .filter(item -> item.getEstado() == EstadoConsumo.PENDIENTE)
                .forEach(item -> itemConsumoService.entregar(item.getId()));
        return ticket;
    }

    // La ruta anterior de ingreso conserva solo la validacion de acceso, nunca entrega Candy.
    @Transactional
    public Ticket procesarIngreso(int id) {
        return validarEntradas(id);
    }

    @Transactional
    public Ticket reembolsar(int id) {
        Ticket ticket = buscarPorIdConBloqueo(id);
        validarEstadosParaCancelacion(ticket);
        cancelarContenido(ticket);
        return ticket;
    }

    @Transactional
    public Ticket cancelarPorEspectador(int id, int espectadorId) {
        Ticket ticket = buscarPorIdConBloqueo(id);
        if (ticket.getEspectador().getId() != espectadorId) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "El ticket pertenece a otro espectador.");
        }

        EvaluacionCancelacion evaluacion = evaluarCancelacion(ticket);
        if (!evaluacion.permitida()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, evaluacion.motivo());
        }

        cancelarContenido(ticket);
        return ticket;
    }

    public EvaluacionCancelacion evaluarCancelacion(Ticket ticket) {
        return evaluarCancelacion(ticket, LocalDateTime.now());
    }

    EvaluacionCancelacion evaluarCancelacion(Ticket ticket, LocalDateTime ahora) {
        String problemaEstado = obtenerProblemaDeEstado(ticket);
        if (problemaEstado != null) {
            return new EvaluacionCancelacion(false, null, problemaEstado);
        }

        if (ticket.getEntradas().isEmpty()) {
            return new EvaluacionCancelacion(
                    true,
                    null,
                    "Podés cancelar la compra mientras los consumos no hayan sido entregados."
            );
        }

        LocalDateTime limite = ticket.getEntradas().stream()
                .map(entrada -> LocalDateTime.of(
                        entrada.getFuncion().getFecha(),
                        entrada.getFuncion().getHorario()
                ).minusHours(2))
                .min(LocalDateTime::compareTo)
                .orElse(null);

        if (limite == null || ahora.isAfter(limite)) {
            return new EvaluacionCancelacion(
                    false,
                    limite,
                    "La compra solo puede cancelarse hasta 2 horas antes de la función."
            );
        }

        return new EvaluacionCancelacion(
                true,
                limite,
                "Podés cancelar la compra hasta 2 horas antes de la función."
        );
    }

    private void validarEstadosParaCancelacion(Ticket ticket) {
        String problema = obtenerProblemaDeEstado(ticket);
        if (problema != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, problema);
        }
    }

    private String obtenerProblemaDeEstado(Ticket ticket) {
        if (ticket.getEntradas().isEmpty() && ticket.getItemsConsumo().isEmpty()) {
            return "El ticket no contiene compras para cancelar.";
        }

        boolean tieneEntradaActiva = ticket.getEntradas().stream().anyMatch(
                entrada -> entrada.getEstado() != EstadoEntrada.REEMBOLSADA
                        && entrada.getEstado() != EstadoEntrada.CANCELADA
        );
        boolean tieneConsumoPendiente = ticket.getItemsConsumo().stream().anyMatch(
                item -> item.getEstado() == EstadoConsumo.PENDIENTE
        );
        if (!tieneEntradaActiva && !tieneConsumoPendiente) {
            return "La compra ya fue cancelada o procesada.";
        }

        if (ticket.getEntradas().stream().anyMatch(
                entrada -> entrada.getEstado() == EstadoEntrada.ESCANEADA)) {
            return "No se puede cancelar una compra con entradas ya validadas.";
        }
        if (ticket.getItemsConsumo().stream().anyMatch(
                item -> item.getEstado() == EstadoConsumo.ENTREGADO)) {
            return "No se puede cancelar una compra con consumos ya entregados.";
        }

        return null;
    }

    private void cancelarContenido(Ticket ticket) {
        ticket.getEntradas().stream()
                .filter(entrada -> entrada.getEstado() != EstadoEntrada.REEMBOLSADA
                        && entrada.getEstado() != EstadoEntrada.CANCELADA)
                .forEach(entrada -> entradaService.reembolsar(entrada.getId()));
        ticket.getItemsConsumo().stream()
                .filter(item -> item.getEstado() == EstadoConsumo.PENDIENTE)
                .forEach(item -> itemConsumoService.cancelar(item.getId()));
    }

    public Ticket guardar(int espectadorId) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debe seleccionar un metodo de pago.");
    }

    @Transactional
    public Ticket guardar(int espectadorId, Integer metodoDePagoId) {
        Espectador espectador = buscarEspectador(espectadorId);
        validarEmailVerificado(espectador);
        if (metodoDePagoId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debe seleccionar un metodo de pago.");
        }
        MetodoDePago metodoDePago = metodoDePagoService.validarParaCompra(metodoDePagoId, espectador);
        return crearTicket(espectador, metodoDePago);
    }

    @Transactional
    public Ticket agregarEntrada(int ticketId, int entradaId) {
        Ticket ticket = buscarPorId(ticketId);
        Entrada entrada = entradaRepository.findById(entradaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe una entrada con ese id."));
        if (entrada.getEspectador().getId() != ticket.getEspectador().getId()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La entrada pertenece a otro espectador.");
        }
        if (entrada.getTicket() != null && entrada.getTicket().getId() != ticketId) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La entrada ya pertenece a otro ticket.");
        }
        ticket.agregarEntrada(entrada);
        entradaRepository.save(entrada);
        return ticketRepository.save(ticket);
    }

    @Transactional
    public Ticket agregarItem(int ticketId, int itemId) {
        Ticket ticket = buscarPorId(ticketId);
        ItemConsumo itemConsumo = itemConsumoRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe un item de consumo con ese id."));
        if (itemConsumo.getTicket() != null && itemConsumo.getTicket().getId() != ticketId) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El item ya pertenece a otro ticket.");
        }
        ticket.agregarItem(itemConsumo);
        itemConsumoRepository.save(itemConsumo);
        return ticketRepository.save(ticket);
    }

    public void eliminar(int id) {
        Ticket ticket = buscarPorId(id);
        if (!ticket.getEntradas().isEmpty() || !ticket.getItemsConsumo().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No se puede eliminar un ticket con compras asociadas.");
        }
        ticketRepository.delete(ticket);
    }

    public Ticket crearTicket(Espectador espectador, MetodoDePago metodoDePago) {
        return crearTicket(espectador, metodoDePago, null);
    }

    public Ticket crearTicket(Espectador espectador, MetodoDePago metodoDePago, String codigoOperacion) {
        validarEmailVerificado(espectador);
        metodoDePagoService.validarParaCompra(metodoDePago.getId(), espectador);
        String codigoQr = codigoOperacion == null ? "TCK-" + UUID.randomUUID() : codigoOperacion;
        return ticketRepository.save(new Ticket(
                espectador,
                metodoDePago,
                metodoDePagoService.crearResumen(metodoDePago),
                codigoQr
        ));
    }

    public double calcularTotal(Ticket ticket) {
        double totalEntradas = ticket.getEntradas().stream().mapToDouble(Entrada::getPrecio).sum();
        double totalConsumos = ticket.getItemsConsumo().stream()
                .mapToDouble(item -> item.getProducto().getPrecio() * item.getCantidad())
                .sum();
        return totalEntradas + totalConsumos;
    }

    public double calcularSubtotal(ItemConsumo item) {
        return item.getProducto().getPrecio() * item.getCantidad();
    }

    // El estado se deriva de entradas y consumos para no duplicar información persistida.
    public EstadoTicket calcularEstado(Ticket ticket) {
        if (ticket.getEntradas().isEmpty() && !ticket.getItemsConsumo().isEmpty()) {
            boolean todosCancelados = ticket.getItemsConsumo().stream()
                    .allMatch(item -> item.getEstado() == EstadoConsumo.CANCELADO);
            if (todosCancelados) {
                return EstadoTicket.REEMBOLSADO;
            }
            boolean consumosPendientes = ticket.getItemsConsumo().stream()
                    .anyMatch(item -> item.getEstado() == EstadoConsumo.PENDIENTE);
            return consumosPendientes ? EstadoTicket.CONSUMOS_PENDIENTES : EstadoTicket.PROCESADO;
        }

        boolean todasReembolsadas = ticket.getEntradas().stream()
                .allMatch(entrada -> entrada.getEstado() == EstadoEntrada.REEMBOLSADA);
        if (!ticket.getEntradas().isEmpty() && todasReembolsadas) {
            return EstadoTicket.REEMBOLSADO;
        }

        boolean todasEscaneadas = ticket.getEntradas().stream()
                .allMatch(entrada -> entrada.getEstado() == EstadoEntrada.ESCANEADA);
        if (!ticket.getEntradas().isEmpty() && todasEscaneadas) {
            boolean consumosPendientes = ticket.getItemsConsumo().stream()
                    .anyMatch(item -> item.getEstado() == EstadoConsumo.PENDIENTE);
            return consumosPendientes ? EstadoTicket.CONSUMOS_PENDIENTES : EstadoTicket.PROCESADO;
        }
        return EstadoTicket.PENDIENTE_DE_INGRESO;
    }

    public byte[] generarPdf(int id) {
        Ticket ticket = buscarPorId(id);
        return ticketPdfService.generar(ticket, calcularTotal(ticket));
    }

    private Espectador buscarEspectador(int id) {
        return espectadorRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe un espectador con ese id."));
    }

    private void validarEmailVerificado(Espectador espectador) {
        if (!espectador.isEmailVerificado()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debe verificar el email antes de comprar.");
        }
    }

    public record EvaluacionCancelacion(boolean permitida, LocalDateTime limite, String motivo) {
    }
}

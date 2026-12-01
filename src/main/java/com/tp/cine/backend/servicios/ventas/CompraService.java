package com.tp.cine.backend.servicios.ventas;

import com.tp.cine.backend.servicios.cartelera.PrecioService;
import com.tp.cine.backend.servicios.comunicacion.TicketCompradoEvent;
import com.tp.cine.backend.servicios.usuarios.MetodoDePagoService;

import com.tp.cine.backend.modelo.entidades.Butaca;
import com.tp.cine.backend.modelo.entidades.Entrada;
import com.tp.cine.backend.modelo.entidades.Espectador;
import com.tp.cine.backend.modelo.entidades.Funcion;
import com.tp.cine.backend.modelo.entidades.ItemConsumo;
import com.tp.cine.backend.modelo.entidades.MetodoDePago;
import com.tp.cine.backend.modelo.entidades.ProductoConfiteria;
import com.tp.cine.backend.modelo.entidades.Ticket;
import org.springframework.http.HttpStatus;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.tp.cine.backend.repositorios.instalaciones.ButacaRepository;
import com.tp.cine.backend.repositorios.usuarios.EspectadorRepository;
import com.tp.cine.backend.repositorios.cartelera.FuncionRepository;
import com.tp.cine.backend.repositorios.ventas.ItemConsumoRepository;
import com.tp.cine.backend.repositorios.ventas.ProductoConfiteriaRepository;
import com.tp.cine.backend.repositorios.ventas.TicketRepository;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class CompraService {
    private final EspectadorRepository espectadorRepository;
    private final FuncionRepository funcionRepository;
    private final ButacaRepository butacaRepository;
    private final ProductoConfiteriaRepository productoRepository;
    private final ItemConsumoRepository itemConsumoRepository;
    private final TicketRepository ticketRepository;
    private final MetodoDePagoService metodoDePagoService;
    private final PrecioService precioService;
    private final EntradaService entradaService;
    private final TicketService ticketService;
    private final ReservaButacaService reservaButacaService;
    private final ApplicationEventPublisher publicadorEventos;

    public CompraService(EspectadorRepository espectadorRepository,
                         FuncionRepository funcionRepository,
                         ButacaRepository butacaRepository,
                         ProductoConfiteriaRepository productoRepository,
                         ItemConsumoRepository itemConsumoRepository,
                         TicketRepository ticketRepository,
                         MetodoDePagoService metodoDePagoService,
                         PrecioService precioService,
                         EntradaService entradaService,
                         TicketService ticketService,
                         ReservaButacaService reservaButacaService,
                         ApplicationEventPublisher publicadorEventos) {
        this.espectadorRepository = espectadorRepository;
        this.funcionRepository = funcionRepository;
        this.butacaRepository = butacaRepository;
        this.productoRepository = productoRepository;
        this.itemConsumoRepository = itemConsumoRepository;
        this.ticketRepository = ticketRepository;
        this.metodoDePagoService = metodoDePagoService;
        this.precioService = precioService;
        this.entradaService = entradaService;
        this.ticketService = ticketService;
        this.reservaButacaService = reservaButacaService;
        this.publicadorEventos = publicadorEventos;
    }

    // La compra es atómica: si falla una entrada o un consumo, no queda un ticket incompleto.
    @Transactional
    public Ticket comprar(int espectadorId, int metodoDePagoId, int funcionId,
                          List<Integer> butacasIds, List<ItemCompra> items,
                          boolean guardarMetodoPago) {
        return comprar(espectadorId, metodoDePagoId, funcionId, butacasIds, items, guardarMetodoPago, null);
    }

    @Transactional
    public Ticket comprar(int espectadorId, int metodoDePagoId, int funcionId,
                          List<Integer> butacasIds, List<ItemCompra> items,
                          boolean guardarMetodoPago, String claveOperacion) {
        validarButacasSolicitadas(butacasIds);
        if (items != null && !items.isEmpty()) validarItemsSolicitados(items);

        String codigoQR = codigoOperacion(claveOperacion);
        Espectador espectador = buscarEspectadorConBloqueo(espectadorId);
        Ticket existente = buscarCompraAnterior(codigoQR, espectadorId, metodoDePagoId, funcionId, butacasIds, items);
        if (existente != null) return existente;
        validarEmailVerificado(espectador);

        Funcion funcion = funcionRepository.findById(funcionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe una funcion con ese id."));
        MetodoDePago metodoDePago = metodoDePagoService.validarParaCompra(metodoDePagoId, espectador);

        // El orden estable reduce bloqueos cruzados cuando dos compras compiten por las mismas butacas.
        List<Integer> idsOrdenados = butacasIds.stream().sorted().toList();
        List<Butaca> butacas = butacaRepository.buscarPorIdsConBloqueo(idsOrdenados);
        if (butacas.size() != idsOrdenados.size()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Una o mas butacas no existen.");
        }
        reservaButacaService.validarDisponibilidadParaCompra(funcion, espectador, butacas);

        double totalEntradas = precioService.calcularTotal(
                funcion, espectador, funcion.getPrecioEntrada(), butacas.size()
        );
        double precioPorEntrada = totalEntradas / butacas.size();

        Ticket ticket = ticketService.crearTicket(espectador, metodoDePago, codigoQR);
        for (Butaca butaca : butacas) {
            Entrada entrada = entradaService.crearEntradaPagada(funcion, espectador, butaca, precioPorEntrada);
            ticket = ticketService.agregarEntrada(ticket.getId(), entrada.getId());
        }

        if (items != null) {
            for (ItemCompra itemCompra : items) {
                agregarItem(ticket, itemCompra);
            }
        }

        reservaButacaService.liberarTrasCompra(funcion, espectador, butacas);

        Ticket ticketGuardado = ticketRepository.save(ticket);
        desactivarMetodoTemporal(metodoDePago, guardarMetodoPago);
        // El correo se procesa después del commit para no informar una compra que luego se revierta.
        publicadorEventos.publishEvent(new TicketCompradoEvent(ticketGuardado.getId()));
        return ticketGuardado;
    }

    @Transactional
    public Ticket comprarConsumibles(int espectadorId, int metodoDePagoId, List<ItemCompra> items,
                                     boolean guardarMetodoPago) {
        return comprarConsumibles(espectadorId, metodoDePagoId, items, guardarMetodoPago, null);
    }

    @Transactional
    public Ticket comprarConsumibles(int espectadorId, int metodoDePagoId, List<ItemCompra> items,
                                     boolean guardarMetodoPago, String claveOperacion) {
        validarItemsSolicitados(items);

        String codigoQR = codigoOperacion(claveOperacion);
        Espectador espectador = buscarEspectadorConBloqueo(espectadorId);
        Ticket existente = buscarCompraAnterior(codigoQR, espectadorId, metodoDePagoId, null, List.of(), items);
        if (existente != null) return existente;
        validarEmailVerificado(espectador);
        MetodoDePago metodoDePago = metodoDePagoService.validarParaCompra(metodoDePagoId, espectador);
        Ticket ticket = ticketService.crearTicket(espectador, metodoDePago, codigoQR);

        for (ItemCompra itemCompra : items) {
            agregarItem(ticket, itemCompra);
        }

        Ticket ticketGuardado = ticketRepository.save(ticket);
        desactivarMetodoTemporal(metodoDePago, guardarMetodoPago);
        publicadorEventos.publishEvent(new TicketCompradoEvent(ticketGuardado.getId()));
        return ticketGuardado;
    }

    private void desactivarMetodoTemporal(MetodoDePago metodoDePago, boolean guardarMetodoPago) {
        if (!guardarMetodoPago) {
            metodoDePagoService.eliminar(metodoDePago.getId());
        }
    }

    private void agregarItem(Ticket ticket, ItemCompra itemCompra) {
        if (itemCompra == null || itemCompra.cantidad() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La cantidad de cada consumible debe ser mayor a 0.");
        }
        ProductoConfiteria producto = productoRepository.findById(itemCompra.productoId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe un producto con ese id."));
        ItemConsumo item = new ItemConsumo(producto, itemCompra.cantidad());
        ticket.agregarItem(item);
        itemConsumoRepository.save(item);
    }

    private void validarButacasSolicitadas(List<Integer> butacasIds) {
        if (butacasIds == null || butacasIds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debe seleccionar al menos una butaca.");
        }
        Set<Integer> idsUnicos = new HashSet<>(butacasIds);
        if (idsUnicos.size() != butacasIds.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No se puede seleccionar dos veces la misma butaca.");
        }
    }

    private void validarItemsSolicitados(List<ItemCompra> items) {
        if (items == null || items.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Debe seleccionar al menos un producto del Candy."
            );
        }
        Set<Integer> productosUnicos = new HashSet<>();
        for (ItemCompra item : items) {
            if (item == null || item.cantidad() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "La cantidad de cada consumible debe ser mayor a 0."
                );
            }
            if (!productosUnicos.add(item.productoId())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "No se puede incluir dos veces el mismo producto."
                );
            }
        }
    }

    private Espectador buscarEspectadorConBloqueo(int espectadorId) {
        // Serializa los reintentos del mismo comprador antes de buscar su ticket confirmado.
        return espectadorRepository.buscarPorIdConBloqueo(espectadorId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No existe un espectador con ese id."
                ));
    }

    private void validarEmailVerificado(Espectador espectador) {
        if (!espectador.isEmailVerificado()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Debe verificar el email antes de comprar."
            );
        }
    }

    private String codigoOperacion(String clave) {
        if (clave == null) return null;
        try {
            UUID uuid = UUID.fromString(clave);
            if (!uuid.toString().equalsIgnoreCase(clave)) throw new IllegalArgumentException();
            return "TCK-" + uuid;
        } catch (IllegalArgumentException excepcion) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La clave de la compra debe ser un UUID válido.");
        }
    }

    private Ticket buscarCompraAnterior(String codigoQR, int espectadorId, int metodoId,
                                        Integer funcionId, List<Integer> butacas, List<ItemCompra> items) {
        if (codigoQR == null) return null;
        Ticket ticket = ticketRepository.findByCodigoQR(codigoQR).orElse(null);
        if (ticket == null) return null;
        Set<Integer> asientos = ticket.getEntradas().stream()
                .map(entrada -> entrada.getButaca().getId()).collect(Collectors.toSet());
        boolean mismaFuncion = funcionId == null
                ? ticket.getEntradas().isEmpty()
                : !ticket.getEntradas().isEmpty() && ticket.getEntradas().stream()
                        .allMatch(entrada -> entrada.getFuncion().getId() == funcionId);
        Map<Integer, Integer> productos = ticket.getItemsConsumo().stream().collect(Collectors.toMap(
                item -> item.getProducto().getId(), ItemConsumo::getCantidad, Integer::sum));
        Map<Integer, Integer> solicitados = items == null ? Map.of() : items.stream().collect(Collectors.toMap(
                ItemCompra::productoId, ItemCompra::cantidad, Integer::sum));
        if (ticket.getEspectador().getId() != espectadorId || ticket.getMetodoDePago() == null
                || ticket.getMetodoDePago().getId() != metodoId || !mismaFuncion
                || !asientos.equals(new HashSet<>(butacas)) || !productos.equals(solicitados)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La clave ya corresponde a otra compra. Revisá tus tickets antes de continuar.");
        }
        return ticket;
    }

    public record ItemCompra(int productoId, int cantidad) {
    }
}

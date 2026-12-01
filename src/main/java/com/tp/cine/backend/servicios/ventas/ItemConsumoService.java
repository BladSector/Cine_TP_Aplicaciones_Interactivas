package com.tp.cine.backend.servicios.ventas;

import com.tp.cine.backend.modelo.entidades.ItemConsumo;
import com.tp.cine.backend.modelo.enums.EstadoConsumo;
import com.tp.cine.backend.modelo.entidades.ProductoConfiteria;
import com.tp.cine.backend.modelo.entidades.Ticket;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import com.tp.cine.backend.repositorios.ventas.ItemConsumoRepository;
import com.tp.cine.backend.repositorios.ventas.ProductoConfiteriaRepository;
import com.tp.cine.backend.repositorios.ventas.TicketRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ItemConsumoService {
    private final ItemConsumoRepository itemConsumoRepository;
    private final ProductoConfiteriaRepository productoConfiteriaRepository;
    private final TicketRepository ticketRepository;
    private final EntityManager entityManager;

    public ItemConsumoService(ItemConsumoRepository itemConsumoRepository,
                              ProductoConfiteriaRepository productoConfiteriaRepository,
                              TicketRepository ticketRepository,
                              EntityManager entityManager) {
        this.itemConsumoRepository = itemConsumoRepository;
        this.productoConfiteriaRepository = productoConfiteriaRepository;
        this.ticketRepository = ticketRepository;
        this.entityManager = entityManager;
    }

    public List<ItemConsumo> listar() {
        return itemConsumoRepository.findAll();
    }

    public ItemConsumo buscarPorId(int id) {
        return itemConsumoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe un item de consumo con ese id."));
    }

    public ItemConsumo guardar(int productoId, int cantidad, Integer ticketId) {
        validarCantidad(cantidad);
        ProductoConfiteria producto = buscarProducto(productoId);
        ItemConsumo item = new ItemConsumo(producto, cantidad);

        if (ticketId != null) {
            Ticket ticket = buscarTicket(ticketId);
            ticket.agregarItem(item);
        }

        return itemConsumoRepository.save(item);
    }

    @Transactional
    public ItemConsumo actualizar(int id, int productoId, int cantidad) {
        validarCantidad(cantidad);
        ItemConsumo item = buscarParaActualizar(id);
        validarPendiente(item);
        ProductoConfiteria producto = buscarProducto(productoId);
        item.actualizarDatos(producto, cantidad);
        return itemConsumoRepository.save(item);
    }

    @Transactional
    public ItemConsumo entregar(int id) {
        ItemConsumo item = buscarParaActualizar(id);
        validarPendiente(item);
        item.actualizarEstado(EstadoConsumo.ENTREGADO);
        return itemConsumoRepository.save(item);
    }

    @Transactional
    public ItemConsumo cancelar(int id) {
        ItemConsumo item = buscarParaActualizar(id);
        validarPendiente(item);
        item.actualizarEstado(EstadoConsumo.CANCELADO);
        return itemConsumoRepository.save(item);
    }

    @Transactional
    public void eliminar(int id) {
        ItemConsumo item = buscarParaActualizar(id);
        validarPendiente(item);
        itemConsumoRepository.delete(item);
    }

    private ItemConsumo buscarParaActualizar(int id) {
        // El ticket se bloquea primero, incluso al entregar un solo item desde Swing.
        ticketRepository.findByItemIdConBloqueo(id);
        ItemConsumo item = itemConsumoRepository.findByIdConBloqueo(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe un item de consumo con ese id."));
        entityManager.refresh(item, LockModeType.PESSIMISTIC_WRITE);
        return item;
    }

    private ProductoConfiteria buscarProducto(int id) {
        return productoConfiteriaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe un producto de confiteria con ese id."));
    }

    private Ticket buscarTicket(int id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe un ticket con ese id."));
    }

    public double calcularSubtotal(ItemConsumo item) {
        return item.getProducto().getPrecio() * item.getCantidad();
    }

    private void validarCantidad(int cantidad) {
        if (cantidad <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La cantidad debe ser mayor a 0.");
        }
    }

    private void validarPendiente(ItemConsumo item) {
        if (item.getEstado() != EstadoConsumo.PENDIENTE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Solo se puede modificar un consumo pendiente."
            );
        }
    }
}

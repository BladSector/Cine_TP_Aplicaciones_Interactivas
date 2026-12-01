package com.tp.cine.backend.controladores.ventas;

import com.tp.cine.backend.modelo.entidades.ItemConsumo;
import com.tp.cine.backend.modelo.enums.EstadoConsumo;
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
import com.tp.cine.backend.servicios.ventas.ItemConsumoService;
import com.tp.cine.backend.servicios.usuarios.SesionService;
import jakarta.servlet.http.HttpSession;

import java.util.List;

@RestController
@RequestMapping("/items-consumo")
public class ItemConsumoController {
    private final ItemConsumoService itemConsumoService;
    private final SesionService sesionService;

    public ItemConsumoController(ItemConsumoService itemConsumoService, SesionService sesionService) {
        this.itemConsumoService = itemConsumoService;
        this.sesionService = sesionService;
    }

    @GetMapping
    public List<ItemConsumoResponse> listar(HttpSession sesion) {
        sesionService.validarPermiso(sesion, Permiso.OPERAR_POS);
        return itemConsumoService.listar().stream()
                .map(this::crearRespuesta)
                .toList();
    }

    @GetMapping("/{id}")
    public ItemConsumoResponse buscarPorId(@PathVariable int id, HttpSession sesion) {
        sesionService.validarPermiso(sesion, Permiso.OPERAR_POS);
        return crearRespuesta(itemConsumoService.buscarPorId(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ItemConsumoResponse guardar(@RequestBody ItemConsumoRequest peticion) {
        return crearRespuesta(itemConsumoService.guardar(
                peticion.productoId(),
                peticion.cantidad(),
                peticion.ticketId()
        ));
    }

    @PutMapping("/{id}")
    public ItemConsumoResponse actualizar(@PathVariable int id, @RequestBody ItemConsumoRequest peticion) {
        return crearRespuesta(itemConsumoService.actualizar(id, peticion.productoId(), peticion.cantidad()));
    }

    @PutMapping("/{id}/entregar")
    public ItemConsumoResponse entregar(@PathVariable int id) {
        return crearRespuesta(itemConsumoService.entregar(id));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable int id) {
        itemConsumoService.eliminar(id);
    }

    private ItemConsumoResponse crearRespuesta(ItemConsumo item) {
        return ItemConsumoResponse.desde(item, itemConsumoService.calcularSubtotal(item));
    }

    public record ItemConsumoRequest(int productoId, int cantidad, Integer ticketId) {
    }

    public record ItemConsumoResponse(int id, int productoId, String productoNombre,
                                      int cantidad, Integer ticketId, EstadoConsumo estado, double subtotal,
                                      Integer espectadorId, String espectadorNombre) {
        public static ItemConsumoResponse desde(ItemConsumo item, double subtotal) {
            Integer ticketId = item.getTicket() == null ? null : item.getTicket().getId();
            var espectador = item.getTicket() == null ? null : item.getTicket().getEspectador();
            return new ItemConsumoResponse(
                    item.getId(),
                    item.getProducto().getId(),
                    item.getProducto().getNombre(),
                    item.getCantidad(),
                    ticketId,
                    item.getEstado(),
                    subtotal,
                    espectador == null ? null : espectador.getId(),
                    espectador == null ? "-" : espectador.getNombre() + " " + espectador.getApellido()
            );
        }
    }
}

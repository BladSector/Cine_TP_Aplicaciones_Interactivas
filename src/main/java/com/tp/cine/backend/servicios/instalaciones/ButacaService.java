package com.tp.cine.backend.servicios.instalaciones;

import com.tp.cine.backend.modelo.entidades.Butaca;
import com.tp.cine.backend.modelo.entidades.Entrada;
import com.tp.cine.backend.modelo.entidades.Sala;
import com.tp.cine.backend.modelo.enums.EstadoButaca;
import com.tp.cine.backend.modelo.enums.EstadoEntrada;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.tp.cine.backend.repositorios.instalaciones.ButacaRepository;
import com.tp.cine.backend.repositorios.instalaciones.SalaRepository;
import com.tp.cine.backend.repositorios.ventas.EntradaRepository;

import java.util.List;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.LocalTime;

@Service
public class ButacaService {
    private final ButacaRepository butacaRepository;
    private final SalaRepository salaRepository;
    private final AvisoSalaService avisoSalaService;
    private final EntradaRepository entradaRepository;

    public ButacaService(ButacaRepository butacaRepository, SalaRepository salaRepository,
                         AvisoSalaService avisoSalaService, EntradaRepository entradaRepository) {
        this.butacaRepository = butacaRepository;
        this.salaRepository = salaRepository;
        this.avisoSalaService = avisoSalaService;
        this.entradaRepository = entradaRepository;
    }

    public List<Butaca> listar() {
        return butacaRepository.findAll();
    }

    public Butaca buscarPorId(int id) {
        Butaca butaca = butacaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe una butaca con ese id."));
        liberarBloqueoVencido(butaca);
        return butaca;
    }

    public Butaca guardar(String fila, int numero, int salaId) {
        validarDatos(fila, numero);
        Sala sala = buscarSala(salaId);
        if (butacaRepository.findBySalaId(salaId).size() >= sala.getCapacidad()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La sala ya alcanzo su capacidad maxima.");
        }
        Butaca butaca = new Butaca(fila.trim().toUpperCase(), numero, sala);
        sala.agregarButaca(butaca);
        return butacaRepository.save(butaca);
    }

    public Butaca actualizar(int id, String fila, int numero, int salaId) {
        validarDatos(fila, numero);
        Butaca butaca = buscarPorId(id);
        Sala sala = buscarSala(salaId);
        butaca.actualizarDatos(fila.trim().toUpperCase(), numero, sala);
        return butacaRepository.save(butaca);
    }

    public Butaca bloquear(int id, int minutos) {
        if (minutos <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Los minutos de bloqueo deben ser mayores a 0.");
        }
        Butaca butaca = buscarPorId(id);
        if (!butaca.estaDisponible()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La butaca no esta disponible para bloquear.");
        }
        butaca.bloquear(minutos);
        return butacaRepository.save(butaca);
    }

    public Butaca ocupar(int id) {
        Butaca butaca = buscarPorId(id);
        if (!butaca.estaDisponible()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La butaca no esta disponible.");
        }
        butaca.ocupar();
        return butacaRepository.save(butaca);
    }

    public Butaca liberar(int id) {
        Butaca butaca = buscarPorId(id);
        butaca.liberarButaca();
        return butacaRepository.save(butaca);
    }

    @Transactional
    public Butaca marcarFueraDeServicio(int id, String descripcion,
                                         Integer creadoPorEmpleadoId,
                                         Integer destinatarioEmpleadoId) {
        return marcarFueraDeServicio(id, descripcion, creadoPorEmpleadoId, destinatarioEmpleadoId, false);
    }

    @Transactional(readOnly = true)
    public ImpactoFueraDeServicio consultarImpactoFueraDeServicio(int id) {
        Butaca butaca = butacaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe una butaca con ese id."));
        return consultarImpacto(butaca);
    }

    @Transactional
    public Butaca marcarFueraDeServicio(int id, String descripcion,
                                         Integer creadoPorEmpleadoId,
                                         Integer destinatarioEmpleadoId,
                                         boolean confirmarVentasAfectadas) {
        // Comparte el bloqueo de compras: primero espera su commit y luego consulta las ventas.
        Butaca butaca = butacaRepository.buscarPorIdConBloqueo(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe una butaca con ese id."));
        ImpactoFueraDeServicio impacto = consultarImpacto(butaca);
        if (!impacto.ventasAfectadas().isEmpty() && !confirmarVentasAfectadas) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La butaca tiene " + impacto.totalEntradasAfectadas()
                            + " entrada(s) vendida(s) para funciones futuras. Consulte el impacto y confirme"
                            + " con confirmarVentasAfectadas=true. No se cancelaran ni reubicaran entradas.");
        }
        butaca.marcarFueraDeServicio();
        Butaca actualizada = butacaRepository.save(butaca);
        avisoSalaService.notificarButacaFueraDeServicio(
                actualizada,
                descripcion,
                creadoPorEmpleadoId,
                destinatarioEmpleadoId
        );
        return actualizada;
    }

    private ImpactoFueraDeServicio consultarImpacto(Butaca butaca) {
        LocalDateTime ahora = LocalDateTime.now();
        List<VentaAfectada> ventas = entradaRepository.buscarVentasFuturasParaMantenimiento(
                        butaca.getId(), List.of(EstadoEntrada.PAGADA, EstadoEntrada.ESCANEADA),
                        ahora.toLocalDate(), ahora.toLocalTime()).stream()
                .map(VentaAfectada::desde).toList();
        return new ImpactoFueraDeServicio(butaca.getId(), butaca.getSala().getId(),
                butaca.getSala().getNombre(), butaca.getFila(), butaca.getNumero(),
                butaca.getFila() + butaca.getNumero(), ventas.size(), ventas);
    }

    public record ImpactoFueraDeServicio(int butacaId, int salaId, String salaNombre,
                                        String fila, int numero, String butacaNombre,
                                        int totalEntradasAfectadas, List<VentaAfectada> ventasAfectadas) {
    }

    public record VentaAfectada(int entradaId, Integer ticketId, int funcionId,
                                int peliculaId, String peliculaTitulo,
                                LocalDate fecha, LocalTime horario, EstadoEntrada estadoEntrada) {
        private static VentaAfectada desde(Entrada entrada) {
            return new VentaAfectada(entrada.getId(),
                    entrada.getTicket() == null ? null : entrada.getTicket().getId(),
                    entrada.getFuncion().getId(), entrada.getFuncion().getPelicula().getId(),
                    entrada.getFuncion().getPelicula().getTitulo(), entrada.getFuncion().getFecha(),
                    entrada.getFuncion().getHorario(), entrada.getEstado());
        }
    }

    public Butaca habilitarFueraDeServicio(int id) {
        Butaca butaca = buscarPorId(id);
        if (butaca.getEstado() != EstadoButaca.FUERA_DE_SERVICIO) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Solo se puede habilitar una butaca fuera de servicio."
            );
        }
        butaca.liberarButaca();
        return butacaRepository.save(butaca);
    }

    public void eliminar(int id) {
        Butaca butaca = buscarPorId(id);
        butacaRepository.delete(butaca);
    }

    private Sala buscarSala(int id) {
        return salaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe una sala con ese id."));
    }

    private void liberarBloqueoVencido(Butaca butaca) {
        if (butaca.getEstado() == com.tp.cine.backend.modelo.enums.EstadoButaca.BLOQUEADA
                && butaca.getBloqueoHasta() != null
                && LocalDateTime.now().isAfter(butaca.getBloqueoHasta())) {
            butaca.liberarButaca();
            butacaRepository.save(butaca);
        }
    }

    private void validarDatos(String fila, int numero) {
        if (fila == null || fila.isBlank() || numero <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La fila es obligatoria y el numero debe ser mayor a 0.");
        }
    }
}

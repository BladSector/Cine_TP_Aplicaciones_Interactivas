package com.tp.cine.backend.servicios.instalaciones;

import com.tp.cine.backend.modelo.entidades.Butaca;
import com.tp.cine.backend.modelo.enums.EstadoSala;
import com.tp.cine.backend.modelo.entidades.Sala;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.tp.cine.backend.repositorios.instalaciones.ButacaRepository;
import com.tp.cine.backend.repositorios.instalaciones.SalaRepository;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class SalaService {
    private final SalaRepository salaRepository;
    private final ButacaRepository butacaRepository;
    private final AvisoSalaService avisoSalaService;

    public SalaService(SalaRepository salaRepository, ButacaRepository butacaRepository,
                       AvisoSalaService avisoSalaService) {
        this.salaRepository = salaRepository;
        this.butacaRepository = butacaRepository;
        this.avisoSalaService = avisoSalaService;
    }

    public List<Sala> listar() {
        return salaRepository.findAll();
    }

    public Sala buscarPorId(int id) {
        return salaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe una sala con ese id."));
    }

    public Sala guardar(String nombre, int capacidad) {
        validarSala(nombre, capacidad);
        return salaRepository.save(new Sala(nombre.trim(), capacidad));
    }

    @Transactional
    public Sala guardarConButacas(String nombre, int filas, int butacasPorFila) {
        validarNombre(nombre);
        if (filas <= 0 || filas > 26 || butacasPorFila <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Filas y butacas por fila deben ser mayores a 0.");
        }

        Sala sala = salaRepository.save(new Sala(nombre.trim(), filas * butacasPorFila));

        for (int fila = 0; fila < filas; fila++) {
            String letraFila = String.valueOf((char) ('A' + fila));

            for (int numero = 1; numero <= butacasPorFila; numero++) {
                Butaca butaca = new Butaca(letraFila, numero, sala);
                sala.agregarButaca(butaca);
                butacaRepository.save(butaca);
            }
        }

        return sala;
    }

    @Transactional
    public Sala guardarConMatriz(String nombre, List<UbicacionButaca> ubicaciones) {
        validarNombre(nombre);
        if (ubicaciones == null || ubicaciones.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La sala debe tener al menos una butaca.");
        }
        validarUbicaciones(ubicaciones);

        Sala sala = salaRepository.save(new Sala(nombre.trim(), ubicaciones.size()));

        for (UbicacionButaca ubicacion : ubicaciones) {
            Butaca butaca = new Butaca(ubicacion.fila().trim().toUpperCase(), ubicacion.numero(), sala);
            butaca.actualizarAccesibilidad(Boolean.TRUE.equals(ubicacion.espacioSillaDeRuedas()));
            sala.agregarButaca(butaca);
            butacaRepository.save(butaca);
        }

        return sala;
    }

    public Sala actualizar(int id, String nombre, int capacidad) {
        validarSala(nombre, capacidad);
        Sala sala = buscarPorId(id);
        int cantidadButacas = butacaRepository.findBySalaId(id).size();
        if (capacidad < cantidadButacas) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La capacidad no puede ser menor a la cantidad de butacas existentes.");
        }
        sala.actualizarDatos(nombre.trim(), capacidad);
        return salaRepository.save(sala);
    }

    @Transactional
    public Sala cambiarEstado(int id, EstadoSala estado, String descripcion,
                              Integer creadoPorEmpleadoId, Integer destinatarioEmpleadoId) {
        if (estado == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El estado de la sala es obligatorio.");
        }

        Sala sala = buscarPorId(id);
        String detalle = descripcion == null || descripcion.isBlank() ? null : descripcion.trim();
        if (estado == EstadoSala.PROBLEMA_PARTICULAR && detalle == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Debe describir el problema particular de la sala."
            );
        }
        sala.actualizarEstado(estado, detalle);
        Sala actualizada = salaRepository.save(sala);
        avisoSalaService.notificarCambio(
                actualizada,
                estado,
                detalle,
                creadoPorEmpleadoId,
                destinatarioEmpleadoId
        );
        return actualizada;
    }

    @Transactional
    public Sala actualizarConMatriz(int id, String nombre, List<Integer> butacasActivasIds) {
        validarNombre(nombre);
        if (butacasActivasIds == null || butacasActivasIds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La sala debe conservar al menos una butaca.");
        }

        try {
            Sala sala = buscarPorId(id);
            List<Butaca> butacasActuales = butacaRepository.findBySalaId(id);
            Set<Integer> idsActivos = butacasActivasIds.stream().collect(Collectors.toSet());
            boolean idsInvalidos = idsActivos.stream()
                    .anyMatch(butacaId -> butacasActuales.stream().noneMatch(butaca -> butaca.getId() == butacaId));

            if (idsInvalidos) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hay butacas que no pertenecen a la sala.");
            }

            List<Butaca> butacasAEliminar = butacasActuales.stream()
                    .filter(butaca -> !idsActivos.contains(butaca.getId()))
                    .toList();

            butacaRepository.deleteAll(butacasAEliminar);
            butacaRepository.flush();
            sala.actualizarDatos(nombre.trim(), idsActivos.size());
            return salaRepository.save(sala);
        } catch (DataIntegrityViolationException excepcion) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No se puede quitar una butaca que ya tiene entradas asociadas."
            );
        }
    }

    @Transactional
    public Sala actualizarDistribucion(int id, String nombre, List<UbicacionButaca> ubicaciones) {
        validarNombre(nombre);
        if (ubicaciones == null || ubicaciones.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La sala debe conservar al menos una butaca.");
        }
        validarUbicaciones(ubicaciones);

        try {
            Sala sala = buscarPorId(id);
            List<Butaca> actuales = butacaRepository.buscarPorSalaConBloqueo(id);
            Map<String, Butaca> actualesPorPosicion = actuales.stream().collect(Collectors.toMap(
                    butaca -> posicion(butaca.getFila(), butaca.getNumero()),
                    Function.identity()
            ));
            Set<String> posicionesNuevas = ubicaciones.stream()
                    .map(ubicacion -> posicion(ubicacion.fila(), ubicacion.numero()))
                    .collect(Collectors.toSet());

            List<Butaca> aEliminar = actuales.stream()
                    .filter(butaca -> !posicionesNuevas.contains(posicion(butaca.getFila(), butaca.getNumero())))
                    .toList();
            butacaRepository.deleteAll(aEliminar);
            butacaRepository.flush();

            for (UbicacionButaca ubicacion : ubicaciones) {
                String posicion = posicion(ubicacion.fila(), ubicacion.numero());
                if (!actualesPorPosicion.containsKey(posicion)) {
                    Butaca nueva = new Butaca(ubicacion.fila().trim().toUpperCase(), ubicacion.numero(), sala);
                    nueva.actualizarAccesibilidad(Boolean.TRUE.equals(ubicacion.espacioSillaDeRuedas()));
                    sala.agregarButaca(nueva);
                    butacaRepository.save(nueva);
                } else if (ubicacion.espacioSillaDeRuedas() != null) {
                    Butaca existente = actualesPorPosicion.get(posicion);
                    validarCambioAccesibilidad(existente, ubicacion.espacioSillaDeRuedas());
                    existente.actualizarAccesibilidad(ubicacion.espacioSillaDeRuedas());
                    butacaRepository.save(existente);
                }
            }

            sala.actualizarDatos(nombre.trim(), ubicaciones.size());
            return salaRepository.save(sala);
        } catch (DataIntegrityViolationException excepcion) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No se puede quitar una butaca que ya tiene entradas asociadas."
            );
        }
    }

    public void eliminar(int id) {
        Sala sala = buscarPorId(id);
        try {
            salaRepository.delete(sala);
            salaRepository.flush();
        } catch (DataIntegrityViolationException excepcion) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No se puede eliminar una sala con funciones o entradas asociadas.");
        }
    }

    private void validarCambioAccesibilidad(Butaca butaca, boolean accesible) {
        if (butaca.isEspacioSillaDeRuedas() == accesible) return;
        java.time.LocalDateTime ahora = java.time.LocalDateTime.now();
        if (butacaRepository.tieneEntradasVigentes(butaca.getId(), ahora.toLocalDate(), ahora.toLocalTime())
                || butacaRepository.tieneReservasVigentes(butaca.getId(), ahora)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede cambiar el tipo de un lugar con entradas o reservas vigentes: "
                            + butaca.getFila() + butaca.getNumero());
        }
    }

    private void validarSala(String nombre, int capacidad) {
        validarNombre(nombre);
        if (capacidad <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La capacidad debe ser mayor a 0.");
        }
    }

    private void validarNombre(String nombre) {
        if (nombre == null || nombre.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre de la sala es obligatorio.");
        }
    }

    private void validarUbicaciones(List<UbicacionButaca> ubicaciones) {
        Set<String> posiciones = ubicaciones.stream()
                .map(ubicacion -> {
                    if (ubicacion == null || ubicacion.fila() == null || ubicacion.fila().isBlank() || ubicacion.numero() <= 0) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cada butaca debe tener fila y numero validos.");
                    }
                    return ubicacion.fila().trim().toUpperCase() + "-" + ubicacion.numero();
                })
                .collect(Collectors.toSet());

        if (posiciones.size() != ubicaciones.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La matriz contiene butacas repetidas.");
        }
    }

    private String posicion(String fila, int numero) {
        return fila.trim().toUpperCase() + "-" + numero;
    }

    public record UbicacionButaca(String fila, int numero, Boolean espacioSillaDeRuedas) {
        public UbicacionButaca(String fila, int numero) {
            this(fila, numero, null);
        }
    }
}

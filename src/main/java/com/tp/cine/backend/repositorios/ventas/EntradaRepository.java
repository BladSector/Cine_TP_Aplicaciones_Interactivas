package com.tp.cine.backend.repositorios.ventas;


import com.tp.cine.backend.modelo.enums.EstadoEntrada;
import com.tp.cine.backend.modelo.entidades.Entrada;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface EntradaRepository extends JpaRepository<Entrada, Integer> {
    List<Entrada> findByEspectadorId(int espectadorId);

    long countByEspectadorIdAndEstadoIn(int espectadorId, List<EstadoEntrada> estados);

    long countByFuncionIdAndEstadoNotIn(int funcionId, List<EstadoEntrada> estados);

    @Query("""
            SELECT DISTINCT e.butaca.id FROM Entrada e
            WHERE e.funcion.id = :funcionId AND e.estado NOT IN :estadosLibres
            """)
    List<Integer> buscarButacasOcupadas(@Param("funcionId") int funcionId,
                                      @Param("estadosLibres") List<EstadoEntrada> estadosLibres);

    @Query("""
            SELECT COUNT(e) > 0
            FROM Entrada e
            WHERE e.funcion.id = :funcionId
            AND e.butaca.id = :butacaId
            AND e.estado NOT IN :estadosLibres
            """)
    boolean existeEntradaActivaParaButaca(@Param("funcionId") int funcionId,
                                          @Param("butacaId") int butacaId,
                                          @Param("estadosLibres") List<EstadoEntrada> estadosLibres);
    @Query("""
            SELECT e FROM Entrada e
            JOIN FETCH e.funcion f
            JOIN FETCH f.pelicula
            LEFT JOIN FETCH e.ticket
            WHERE e.butaca.id = :butacaId AND e.estado IN :estadosVendidos
            AND (f.fecha > :hoy OR (f.fecha = :hoy AND f.horario >= :hora))
            ORDER BY f.fecha, f.horario, f.id, e.id
            """)
    List<Entrada> buscarVentasFuturasParaMantenimiento(@Param("butacaId") int butacaId,
                                                      @Param("estadosVendidos") List<EstadoEntrada> estadosVendidos,
                                                      @Param("hoy") java.time.LocalDate hoy,
                                                      @Param("hora") java.time.LocalTime hora);
}

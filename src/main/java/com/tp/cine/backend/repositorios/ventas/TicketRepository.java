package com.tp.cine.backend.repositorios.ventas;

import com.tp.cine.backend.modelo.entidades.Ticket;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TicketRepository extends JpaRepository<Ticket, Integer> {
    List<Ticket> findByEspectadorId(int espectadorId);

    Optional<Ticket> findByCodigoQR(String codigoQR);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Ticket t where t.id = :id")
    Optional<Ticket> findByIdConBloqueo(@Param("id") int id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Ticket t where t.id = (select e.ticket.id from Entrada e where e.id = :entradaId)")
    Optional<Ticket> findByEntradaIdConBloqueo(@Param("entradaId") int entradaId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Ticket t where t.id = (select i.ticket.id from ItemConsumo i where i.id = :itemId)")
    Optional<Ticket> findByItemIdConBloqueo(@Param("itemId") int itemId);
}

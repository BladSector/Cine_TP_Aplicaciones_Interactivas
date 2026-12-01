package com.tp.cine.backend.repositorios.ventas;

import com.tp.cine.backend.modelo.entidades.ItemConsumo;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ItemConsumoRepository extends JpaRepository<ItemConsumo, Integer> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from ItemConsumo i where i.id = :id")
    Optional<ItemConsumo> findByIdConBloqueo(@Param("id") int id);
}

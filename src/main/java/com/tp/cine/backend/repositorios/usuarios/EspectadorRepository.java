package com.tp.cine.backend.repositorios.usuarios;

import com.tp.cine.backend.modelo.entidades.Espectador;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.util.Optional;

public interface EspectadorRepository extends JpaRepository<Espectador, Integer> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Espectador e where e.id = :id")
    Optional<Espectador> buscarPorIdConBloqueo(@Param("id") int id);

    Optional<Espectador> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    Optional<Espectador> findByTokenVerificacionEmail(String token);
    Optional<Espectador> findByTokenRecuperacionContrasenia(String token);
}

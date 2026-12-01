package com.tp.cine.backend.repositorios.administracion;

import com.tp.cine.backend.modelo.entidades.Auditoria;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditoriaRepository extends JpaRepository<Auditoria, Long> {
    List<Auditoria> findAllByOrderByFechaHoraDesc();
}

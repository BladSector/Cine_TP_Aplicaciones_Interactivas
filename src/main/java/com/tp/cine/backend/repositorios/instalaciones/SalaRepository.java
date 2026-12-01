package com.tp.cine.backend.repositorios.instalaciones;

import com.tp.cine.backend.modelo.entidades.Sala;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SalaRepository extends JpaRepository<Sala, Integer> {
}

package com.tp.cine.backend.servicios.comunicacion;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import com.tp.cine.backend.repositorios.ventas.SuscripcionRepository;

@Service
public class MembresiaEmailListener {
    private final SuscripcionRepository suscripcionRepository;
    private final EmailService correoService;

    public MembresiaEmailListener(SuscripcionRepository suscripcionRepository, EmailService correoService) {
        this.suscripcionRepository = suscripcionRepository;
        this.correoService = correoService;
    }

    @Transactional(readOnly = true, propagation = Propagation.REQUIRES_NEW)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void enviarConfirmacion(MembresiaAdquiridaEvent evento) {
        suscripcionRepository.findById(evento.suscripcionId()).ifPresent(suscripcion -> {
            try {
                correoService.enviarConfirmacionMembresia(suscripcion);
            } catch (RuntimeException excepcion) {
                System.err.println("No se pudo enviar la membresia " + evento.suscripcionId() + ": " + excepcion.getMessage());
            }
        });
    }
}

package com.tp.cine.backend.servicios.comunicacion;

import com.tp.cine.backend.servicios.ventas.TicketService;

import com.tp.cine.backend.modelo.entidades.Ticket;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import com.tp.cine.backend.repositorios.ventas.TicketRepository;

@Service
public class TicketEmailListener {
    private final TicketRepository ticketRepository;
    private final TicketService ticketService;
    private final EmailService correoService;

    public TicketEmailListener(TicketRepository ticketRepository,
                               TicketService ticketService,
                               EmailService correoService) {
        this.ticketRepository = ticketRepository;
        this.ticketService = ticketService;
        this.correoService = correoService;
    }

    // AFTER_COMMIT impide enviar el PDF si la transacción de compra termina en rollback.
    @Transactional(readOnly = true, propagation = Propagation.REQUIRES_NEW)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void enviarTicket(TicketCompradoEvent evento) {
        ticketRepository.findById(evento.ticketId()).ifPresent(ticket -> {
            try {
                correoService.enviarTicket(ticket, ticketService.calcularTotal(ticket));
            } catch (RuntimeException excepcion) {
                System.err.println("No se pudo enviar el ticket " + evento.ticketId() + ": " + excepcion.getMessage());
            }
        });
    }
}

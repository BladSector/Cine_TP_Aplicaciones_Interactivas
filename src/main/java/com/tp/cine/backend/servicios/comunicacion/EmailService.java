package com.tp.cine.backend.servicios.comunicacion;

import com.tp.cine.backend.modelo.entidades.Entrada;
import com.tp.cine.backend.modelo.entidades.Espectador;
import com.tp.cine.backend.modelo.entidades.ItemConsumo;
import com.tp.cine.backend.modelo.entidades.Suscripcion;
import com.tp.cine.backend.modelo.entidades.Ticket;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.StringJoiner;

@Service
public class EmailService {
    private final JavaMailSender emisorCorreo;
    private final boolean correoHabilitado;
    private final String remitente;
    private final String urlBase;
    private final TicketPdfService ticketPdfService;

    public EmailService(ObjectProvider<JavaMailSender> proveedorEmisorCorreo,
                        @Value("${app.mail.enabled:false}") boolean correoHabilitado,
                        @Value("${spring.mail.username:}") String remitente,
                        @Value("${app.base-url:http://localhost:8080}") String urlBase,
                        TicketPdfService ticketPdfService) {
        this.emisorCorreo = proveedorEmisorCorreo.getIfAvailable();
        this.correoHabilitado = correoHabilitado;
        this.remitente = remitente;
        this.urlBase = urlBase;
        this.ticketPdfService = ticketPdfService;
    }

    public void enviarConfirmacionCuenta(Espectador espectador, String token) {
        String enlace = urlBase + "/espectadores/verificar-mail?token=" + token;
        enviar(espectador.getEmail(), "Confirma tu cuenta de Cine API",
                "Hola " + espectador.getNombre() + ", confirma tu cuenta en: " + enlace);
    }

    public void enviarRecuperacionContrasenia(Espectador espectador, String token) {
        String enlace = urlBase + "/recuperar-contrasenia?token=" + token;
        enviar(espectador.getEmail(), "Recupera tu contrasenia de Cine API",
                "Hola " + espectador.getNombre() + ", cambia tu contrasenia en: " + enlace);
    }

    public void enviarTicket(Ticket ticket, double total) {
        StringJoiner cuerpo = new StringJoiner(System.lineSeparator());
        cuerpo.add("Codigo QR: " + ticket.getCodigoQR());
        cuerpo.add("Espectador: " + ticket.getEspectador().getNombre() + " " + ticket.getEspectador().getApellido());

        for (Entrada entrada : ticket.getEntradas()) {
            cuerpo.add("Entrada: "
                    + entrada.getFuncion().getPelicula().getTitulo()
                    + " | " + entrada.getFuncion().getFecha()
                    + " " + entrada.getFuncion().getHorario()
                    + " | Sala " + entrada.getFuncion().getSala().getNombre()
                    + " | Butaca " + entrada.getButaca().getFila() + entrada.getButaca().getNumero());
        }

        for (ItemConsumo itemConsumo : ticket.getItemsConsumo()) {
            cuerpo.add("Consumo: "
                    + itemConsumo.getProducto().getNombre()
                    + " x" + itemConsumo.getCantidad());
        }

        cuerpo.add("Total: $" + total);
        byte[] pdf = ticketPdfService.generar(ticket, total);
        enviarConAdjunto(
                ticket.getEspectador().getEmail(),
                "Tu ticket de Cine API",
                cuerpo.toString(),
                "ticket-" + ticket.getId() + ".pdf",
                pdf
        );
    }

    public void enviarConfirmacionMembresia(Suscripcion suscripcion) {
        DateTimeFormatter fecha = DateTimeFormatter.ofPattern("dd/MM/yyyy");
        StringJoiner cuerpo = new StringJoiner(System.lineSeparator());
        cuerpo.add("Hola " + suscripcion.getEspectador().getNombre() + ",");
        cuerpo.add("Tu membresía " + suscripcion.getMembresia().getNombre() + " ya está activa.");
        cuerpo.add("Importe cobrado: $" + suscripcion.getPrecioCobrado());
        cuerpo.add("Vigente hasta el " + fecha.format(suscripcion.getFechaFin()) + ".");
        cuerpo.add("Incluye:");
        for (String beneficio : suscripcion.getMembresia().listarBeneficios()) {
            cuerpo.add("- " + beneficio);
        }
        enviar(
                suscripcion.getEspectador().getEmail(),
                "Tu membresía de Film Zone",
                cuerpo.toString()
        );
    }

    private void enviar(String destinatario, String asunto, String cuerpo) {
        if (!correoHabilitado || emisorCorreo == null) {
            System.out.println("[MAIL SIMULADO] Para: " + destinatario);
            System.out.println("[MAIL SIMULADO] Asunto: " + asunto);
            System.out.println(cuerpo);
            return;
        }

        SimpleMailMessage mensaje = new SimpleMailMessage();
        if (remitente != null && !remitente.isBlank()) {
            mensaje.setFrom(remitente);
        }
        mensaje.setTo(destinatario);
        mensaje.setSubject(asunto);
        mensaje.setText(cuerpo);
        emisorCorreo.send(mensaje);
    }

    private void enviarConAdjunto(String destinatario, String asunto, String cuerpo,
                                  String nombreArchivo, byte[] archivo) {
        if (!correoHabilitado || emisorCorreo == null) {
            System.out.println("[MAIL SIMULADO] Para: " + destinatario);
            System.out.println("[MAIL SIMULADO] Asunto: " + asunto);
            System.out.println(cuerpo);
            System.out.println("[MAIL SIMULADO] Adjunto: " + nombreArchivo + " (" + archivo.length + " bytes)");
            return;
        }

        try {
            MimeMessage mensaje = emisorCorreo.createMimeMessage();
            MimeMessageHelper asistenteMensaje = new MimeMessageHelper(mensaje, true, "UTF-8");
            if (remitente != null && !remitente.isBlank()) {
                asistenteMensaje.setFrom(remitente);
            }
            asistenteMensaje.setTo(destinatario);
            asistenteMensaje.setSubject(asunto);
            asistenteMensaje.setText(cuerpo);
            asistenteMensaje.addAttachment(nombreArchivo, new ByteArrayResource(archivo), "application/pdf");
            emisorCorreo.send(mensaje);
        } catch (MessagingException excepcion) {
            throw new IllegalStateException("No se pudo adjuntar el PDF al correo.", excepcion);
        }
    }
}

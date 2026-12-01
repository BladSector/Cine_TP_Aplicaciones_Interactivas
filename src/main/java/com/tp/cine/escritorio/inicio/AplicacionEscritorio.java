package com.tp.cine.escritorio.inicio;

import com.tp.cine.escritorio.comun.ClienteApi;

import javax.swing.SwingUtilities;
import javax.swing.UIManager;

public final class AplicacionEscritorio {
    private AplicacionEscritorio() {
    }

    public static void main(String[] args) {
        configurarApariencia();
        SwingUtilities.invokeLater(() -> {
            String apiUrl = System.getProperty("cine.api.url", "http://localhost:8080");
            new VentanaInicioSesion(new ClienteApi(apiUrl)).setVisible(true);
        });
    }

    private static void configurarApariencia() {
        try {
            for (UIManager.LookAndFeelInfo apariencia : UIManager.getInstalledLookAndFeels()) {
                if ("Nimbus".equals(apariencia.getName())) {
                    UIManager.setLookAndFeel(apariencia.getClassName());
                    return;
                }
            }
            UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());
        } catch (Exception ignored) {
        }
    }
}

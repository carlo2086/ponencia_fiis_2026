package pe.edu.unas.fiis.inscripciones.infrastructure.web.dto;

import pe.edu.unas.fiis.inscripciones.application.gestion.GestionarPonencias.ComandoPonencia;

public record PonenciaRequest(String titulo, String expositor, String fecha, Integer version) {
    public ComandoPonencia comando() {
        return new ComandoPonencia(titulo, expositor, fecha);
    }
}

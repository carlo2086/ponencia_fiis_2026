package pe.edu.unas.fiis.inscripciones.infrastructure.web.dto;

import pe.edu.unas.fiis.inscripciones.application.gestion.GestionarTalleres.ComandoTaller;

/** Alta (sin version) y edición (con version). Los montos viajan como cadena decimal. */
public record TallerRequest(String titulo, String instructores, String fecha, Integer cupos,
                            String precioEstudiante, String precioPublico, Integer version) {
    public ComandoTaller comando() {
        return new ComandoTaller(titulo, instructores, fecha, cupos, precioEstudiante, precioPublico);
    }
}

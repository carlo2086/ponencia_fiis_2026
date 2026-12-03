package pe.edu.unas.fiis.inscripciones.infrastructure.web.dto;

import pe.edu.unas.fiis.inscripciones.domain.Taller;

public record TallerResponse(long id, String titulo, String instructores, String fecha, int cupos, int inscritos,
                             boolean activo, int version, String precioEstudiante, String precioPublico) {
    public static TallerResponse de(Taller t) {
        return new TallerResponse(t.id(), t.titulo(), t.instructores(), t.fecha().toString(), t.cupos(),
                t.ocupados(), t.activo(), t.version(), t.precioEstudiante().texto(), t.precioPublico().texto());
    }
}

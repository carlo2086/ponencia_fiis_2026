package pe.edu.unas.fiis.inscripciones.infrastructure.web.dto;

import pe.edu.unas.fiis.inscripciones.domain.Ponencia;

public record PonenciaResponse(long id, String titulo, String expositor, String fecha, boolean activo, int version) {
    public static PonenciaResponse de(Ponencia p) {
        return new PonenciaResponse(p.id(), p.titulo(), p.expositor(), p.fecha().toString(), p.activo(), p.version());
    }
}

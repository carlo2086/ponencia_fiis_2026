package pe.edu.unas.fiis.inscripciones.application.puerto;

import pe.edu.unas.fiis.inscripciones.domain.Dinero;
import pe.edu.unas.fiis.inscripciones.domain.EstadoInscripcion;

public interface Inscripciones {
    long crear(long participanteId, Long tallerId, Dinero monto, EstadoInscripcion estado);
}

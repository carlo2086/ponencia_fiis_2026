package pe.edu.unas.fiis.inscripciones.application.puerto;

import java.util.Map;
import pe.edu.unas.fiis.inscripciones.domain.Actor;

public interface Auditoria {
    enum Accion { CREAR, EDITAR, DESACTIVAR, REACTIVAR }

    enum Entidad { TALLER, PONENCIA }

    /** Solo campos de la actividad; nunca datos de participantes. */
    void registrar(Actor actor, Accion accion, Entidad entidad, long entidadId,
                   Map<String, Object> antes, Map<String, Object> despues);
}

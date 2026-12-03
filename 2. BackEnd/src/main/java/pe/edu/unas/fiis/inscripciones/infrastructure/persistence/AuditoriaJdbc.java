package pe.edu.unas.fiis.inscripciones.infrastructure.persistence;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import pe.edu.unas.fiis.inscripciones.application.puerto.Auditoria;
import pe.edu.unas.fiis.inscripciones.domain.Actor;

/** Solo INSERT. Se escribe en la misma transacción que el cambio auditado. */
public class AuditoriaJdbc implements Auditoria {
    private final JdbcClient jdbc;
    private final ObjectMapper json;

    public AuditoriaJdbc(JdbcClient jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    @Override
    public void registrar(Actor actor, Accion accion, Entidad entidad, long entidadId,
                          Map<String, Object> antes, Map<String, Object> despues) {
        jdbc.sql("""
                        INSERT INTO auditoria_admin (usuario_id, accion, entidad, entidad_id, antes, despues)
                        VALUES (:usuario, :accion, :entidad, :entidadId, CAST(:antes AS jsonb), CAST(:despues AS jsonb))
                        """)
                .param("usuario", actor.id())
                .param("accion", accion.name())
                .param("entidad", entidad.name())
                .param("entidadId", entidadId)
                .param("antes", aJson(antes), java.sql.Types.VARCHAR)
                .param("despues", aJson(despues), java.sql.Types.VARCHAR)
                .update();
    }

    private String aJson(Map<String, Object> mapa) {
        if (mapa == null) return null;
        try {
            return json.writeValueAsString(mapa);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("No se pudo serializar la auditoría");
        }
    }
}

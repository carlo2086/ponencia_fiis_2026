package pe.edu.unas.fiis.inscripciones.infrastructure.persistence;

import org.springframework.jdbc.core.simple.JdbcClient;
import pe.edu.unas.fiis.inscripciones.application.puerto.Inscripciones;
import pe.edu.unas.fiis.inscripciones.domain.Dinero;
import pe.edu.unas.fiis.inscripciones.domain.EstadoInscripcion;

public class InscripcionesJdbc implements Inscripciones {
    private final JdbcClient jdbc;

    public InscripcionesJdbc(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public long crear(long participanteId, Long tallerId, Dinero monto, EstadoInscripcion estado) {
        return jdbc.sql("""
                        INSERT INTO inscripcion (participante_id, taller_id, monto, estado)
                        VALUES (:p, :t, :monto, :estado)
                        RETURNING id
                        """)
                .param("p", participanteId)
                .param("t", tallerId, java.sql.Types.BIGINT)
                .param("monto", monto.valor())
                .param("estado", estado.name())
                .query(Long.class).single();
    }
}

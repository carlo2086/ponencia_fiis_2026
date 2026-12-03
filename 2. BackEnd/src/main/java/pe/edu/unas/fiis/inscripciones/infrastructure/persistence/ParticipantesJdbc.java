package pe.edu.unas.fiis.inscripciones.infrastructure.persistence;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import pe.edu.unas.fiis.inscripciones.application.error.CuentaExistente;
import pe.edu.unas.fiis.inscripciones.application.puerto.Participantes;
import pe.edu.unas.fiis.inscripciones.domain.Participante;

public class ParticipantesJdbc implements Participantes {
    private final JdbcClient jdbc;

    public ParticipantesJdbc(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public long insertar(Participante p) {
        var sql = """
                INSERT INTO participante (dni, nombres, correo_normalizado, categoria, codigo_universitario)
                VALUES (:dni, :nombres, :correo, :categoria, :codigo)
                RETURNING id
                """;
        try {
            return jdbc.sql(sql)
                    .param("dni", p.dni().valor())
                    .param("nombres", p.nombres().valor())
                    .param("correo", p.correo().valor())
                    .param("categoria", p.categoria().name())
                    .param("codigo", p.codigoUniversitario(), java.sql.Types.VARCHAR)
                    .query(Long.class).single();
        } catch (DuplicateKeyException e) {
            // uq_participante_dni o uq_participante_correo. Se descarta la causa: contiene valores personales.
            throw new CuentaExistente();
        }
    }
}

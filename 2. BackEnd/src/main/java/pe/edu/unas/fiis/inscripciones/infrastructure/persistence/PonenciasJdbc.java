package pe.edu.unas.fiis.inscripciones.infrastructure.persistence;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import pe.edu.unas.fiis.inscripciones.application.error.ActividadInexistente;
import pe.edu.unas.fiis.inscripciones.application.error.VersionDesactualizada;
import pe.edu.unas.fiis.inscripciones.application.puerto.Filtro;
import pe.edu.unas.fiis.inscripciones.application.puerto.Ponencias;
import pe.edu.unas.fiis.inscripciones.domain.DatosPonencia;
import pe.edu.unas.fiis.inscripciones.domain.Ponencia;

/** La ponencia vive en la tabla {@code conferencia}. */
public class PonenciasJdbc implements Ponencias {
    private static final String COLUMNAS = "id, titulo, expositor, fecha, activo, version";

    private final JdbcClient jdbc;

    public PonenciasJdbc(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    static Ponencia mapear(ResultSet rs, int n) throws SQLException {
        return new Ponencia(rs.getLong("id"), rs.getString("titulo"), rs.getString("expositor"),
                rs.getDate("fecha").toLocalDate(), rs.getBoolean("activo"), rs.getInt("version"));
    }

    @Override
    public Optional<Ponencia> buscar(long id) {
        return jdbc.sql("SELECT " + COLUMNAS + " FROM conferencia WHERE id = :id")
                .param("id", id).query(PonenciasJdbc::mapear).optional();
    }

    @Override
    public List<Ponencia> listarActivas() {
        return jdbc.sql("SELECT " + COLUMNAS + " FROM conferencia WHERE activo ORDER BY fecha, id")
                .query(PonenciasJdbc::mapear).list();
    }

    @Override
    public List<Ponencia> listarTodas(Filtro filtro) {
        return jdbc.sql("SELECT " + COLUMNAS + """
                         FROM conferencia
                        WHERE (CAST(:activo AS boolean) IS NULL OR activo = CAST(:activo AS boolean))
                        ORDER BY fecha, id
                        """)
                .param("activo", filtro.activo(), java.sql.Types.BOOLEAN)
                .query(PonenciasJdbc::mapear).list();
    }

    @Override
    public Ponencia crear(DatosPonencia n) {
        return jdbc.sql("INSERT INTO conferencia (titulo, expositor, fecha) VALUES (:titulo, :expositor, :fecha) RETURNING "
                        + COLUMNAS)
                .param("titulo", n.titulo())
                .param("expositor", n.expositor())
                .param("fecha", java.sql.Date.valueOf(n.fecha()))
                .query(PonenciasJdbc::mapear).single();
    }

    @Override
    public Ponencia actualizar(long id, int version, DatosPonencia e) {
        var fila = jdbc.sql("""
                        UPDATE conferencia
                           SET titulo = :titulo, expositor = :expositor, fecha = :fecha,
                               version = version + 1, actualizado_en = now()
                         WHERE id = :id AND version = :version
                        RETURNING""" + " " + COLUMNAS)
                .param("titulo", e.titulo())
                .param("expositor", e.expositor())
                .param("fecha", java.sql.Date.valueOf(e.fecha()))
                .param("id", id)
                .param("version", version)
                .query(PonenciasJdbc::mapear).optional();
        if (fila.isPresent()) return fila.get();
        buscar(id).orElseThrow(ActividadInexistente::new);
        throw new VersionDesactualizada();
    }

    @Override
    public Ponencia cambiarEstado(long id, boolean activo, Integer version) {
        var fila = jdbc.sql("""
                        UPDATE conferencia
                           SET activo = :activo, version = version + 1, actualizado_en = now()
                         WHERE id = :id
                           AND (CAST(:version AS integer) IS NULL OR version = CAST(:version AS integer))
                        RETURNING""" + " " + COLUMNAS)
                .param("id", id).param("activo", activo)
                .param("version", version, java.sql.Types.INTEGER)
                .query(PonenciasJdbc::mapear).optional();
        if (fila.isPresent()) return fila.get();
        buscar(id).orElseThrow(ActividadInexistente::new);
        throw new VersionDesactualizada();
    }
}

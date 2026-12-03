package pe.edu.unas.fiis.inscripciones.infrastructure.persistence;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import pe.edu.unas.fiis.inscripciones.application.error.ActividadInexistente;
import pe.edu.unas.fiis.inscripciones.application.error.VersionDesactualizada;
import pe.edu.unas.fiis.inscripciones.application.puerto.Filtro;
import pe.edu.unas.fiis.inscripciones.application.puerto.Talleres;
import pe.edu.unas.fiis.inscripciones.domain.CuposMenoresQueInscritos;
import pe.edu.unas.fiis.inscripciones.domain.DatosTaller;
import pe.edu.unas.fiis.inscripciones.domain.Dinero;
import pe.edu.unas.fiis.inscripciones.domain.Taller;

public class TalleresJdbc implements Talleres {
    private static final String COLUMNAS = """
            id, titulo, instructores, fecha, cupos, ocupados, precio_estudiante, precio_publico, activo, version
            """;

    private final JdbcClient jdbc;

    public TalleresJdbc(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    static Taller mapear(ResultSet rs, int n) throws SQLException {
        return new Taller(rs.getLong("id"), rs.getString("titulo"), rs.getString("instructores"),
                rs.getDate("fecha").toLocalDate(), rs.getInt("cupos"), rs.getInt("ocupados"),
                Dinero.de(rs.getBigDecimal("precio_estudiante")), Dinero.de(rs.getBigDecimal("precio_publico")),
                rs.getBoolean("activo"), rs.getInt("version"));
    }

    @Override
    public Optional<Taller> buscar(long id) {
        return jdbc.sql("SELECT " + COLUMNAS + " FROM taller WHERE id = :id")
                .param("id", id).query(TalleresJdbc::mapear).optional();
    }

    @Override
    public List<Taller> listarActivosConDisponibilidad() {
        return jdbc.sql("SELECT " + COLUMNAS + " FROM taller WHERE activo ORDER BY fecha, id")
                .query(TalleresJdbc::mapear).list();
    }

    @Override
    public List<Taller> listarTodos(Filtro filtro) {
        return jdbc.sql("SELECT " + COLUMNAS + """
                         FROM taller
                        WHERE (CAST(:activo AS boolean) IS NULL OR activo = CAST(:activo AS boolean))
                        ORDER BY fecha, id
                        """)
                .param("activo", filtro.activo(), java.sql.Types.BOOLEAN)
                .query(TalleresJdbc::mapear).list();
    }

    @Override
    public Taller crear(DatosTaller n) {
        return jdbc.sql("""
                        INSERT INTO taller (titulo, instructores, fecha, cupos, precio_estudiante, precio_publico)
                        VALUES (:titulo, :instructores, :fecha, :cupos, :pe, :pp)
                        RETURNING""" + " " + COLUMNAS)
                .param("titulo", n.titulo())
                .param("instructores", n.instructores())
                .param("fecha", java.sql.Date.valueOf(n.fecha()))
                .param("cupos", n.cupos())
                .param("pe", n.precioEstudiante().valor())
                .param("pp", n.precioPublico().valor())
                .query(TalleresJdbc::mapear).single();
    }

    @Override
    public Taller actualizar(long id, int version, DatosTaller e) {
        var sql = """
                UPDATE taller
                   SET titulo = :titulo, instructores = :instructores, fecha = :fecha,
                       cupos = :cupos, precio_estudiante = :pe, precio_publico = :pp,
                       version = version + 1, actualizado_en = now()
                 WHERE id = :id
                   AND version = :version
                   AND ocupados <= :cupos
                RETURNING""" + " " + COLUMNAS;
        var fila = jdbc.sql(sql)
                .param("titulo", e.titulo())
                .param("instructores", e.instructores())
                .param("fecha", java.sql.Date.valueOf(e.fecha()))
                .param("cupos", e.cupos())
                .param("pe", e.precioEstudiante().valor())
                .param("pp", e.precioPublico().valor())
                .param("id", id)
                .param("version", version)
                .query(TalleresJdbc::mapear).optional();
        if (fila.isPresent()) return fila.get();
        // Sin fila: la causa se decide dentro de la misma transacción.
        var actual = buscar(id).orElseThrow(ActividadInexistente::new);
        if (actual.version() != version) throw new VersionDesactualizada();
        throw new CuposMenoresQueInscritos(actual.ocupados());
    }

    @Override
    public Taller cambiarEstado(long id, boolean activo, Integer version) {
        var sql = """
                UPDATE taller
                   SET activo = :activo, version = version + 1, actualizado_en = now()
                 WHERE id = :id
                   AND (CAST(:version AS integer) IS NULL OR version = CAST(:version AS integer))
                RETURNING""" + " " + COLUMNAS;
        var fila = jdbc.sql(sql).param("id", id).param("activo", activo)
                .param("version", version, java.sql.Types.INTEGER)
                .query(TalleresJdbc::mapear).optional();
        if (fila.isPresent()) return fila.get();
        buscar(id).orElseThrow(ActividadInexistente::new);
        throw new VersionDesactualizada();
    }

    @Override
    public boolean reservarCupo(long tallerId) {
        var sql = """
                UPDATE taller
                   SET ocupados = ocupados + 1
                 WHERE id = :tallerId
                   AND activo
                   AND ocupados < cupos
                RETURNING id
                """;
        return jdbc.sql(sql).param("tallerId", tallerId).query(Long.class).optional().isPresent();
    }
}

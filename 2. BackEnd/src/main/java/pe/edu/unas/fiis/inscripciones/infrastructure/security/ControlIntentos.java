package pe.edu.unas.fiis.inscripciones.infrastructure.security;

import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Límite de intentos de inicio de sesión. Al llegar a {@code intentosMaximos} fallos consecutivos
 * se fija {@code bloqueado_hasta} con espera creciente (base · 2^exceso, con tope).
 */
public class ControlIntentos {
    private final JdbcClient jdbc;
    private final int intentosMaximos;
    private final int bloqueoBaseMinutos;
    private final int bloqueoMaximoMinutos;

    public ControlIntentos(JdbcClient jdbc, int intentosMaximos, int bloqueoBaseMinutos, int bloqueoMaximoMinutos) {
        this.jdbc = jdbc;
        this.intentosMaximos = intentosMaximos;
        this.bloqueoBaseMinutos = bloqueoBaseMinutos;
        this.bloqueoMaximoMinutos = bloqueoMaximoMinutos;
    }

    public void registrarFallo(String usuario) {
        jdbc.sql("""
                        UPDATE usuario_admin
                           SET intentos_fallidos = intentos_fallidos + 1,
                               bloqueado_hasta = CASE
                                   WHEN intentos_fallidos + 1 >= CAST(:max AS integer)
                                   THEN now() + make_interval(mins => CAST(LEAST(
                                            CAST(:base AS double precision)
                                              * power(2, LEAST(intentos_fallidos + 1 - CAST(:max AS integer), 20)),
                                            CAST(:tope AS double precision)) AS integer))
                                   ELSE bloqueado_hasta END
                         WHERE usuario = :usuario
                        """)
                .param("max", intentosMaximos)
                .param("base", bloqueoBaseMinutos)
                .param("tope", bloqueoMaximoMinutos)
                .param("usuario", usuario)
                .update();
    }

    public void registrarExito(long usuarioId) {
        jdbc.sql("UPDATE usuario_admin SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = :id")
                .param("id", usuarioId).update();
    }
}

package pe.edu.unas.fiis.inscripciones.infrastructure.security;

import java.time.Instant;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

public class UsuarioAdminDetailsService implements UserDetailsService {
    private final JdbcClient jdbc;

    public UsuarioAdminDetailsService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public UserDetails loadUserByUsername(String usuario) {
        return jdbc.sql("""
                        SELECT id, usuario, hash_contrasena, rol, activo, bloqueado_hasta
                          FROM usuario_admin WHERE usuario = :usuario
                        """)
                .param("usuario", usuario)
                .query((rs, n) -> {
                    var bloqueo = rs.getTimestamp("bloqueado_hasta");
                    return (UserDetails) new UsuarioAdminDetails(rs.getLong("id"), rs.getString("usuario"),
                            rs.getString("hash_contrasena"), rs.getString("rol"), rs.getBoolean("activo"),
                            bloqueo == null ? null : bloqueo.toInstant());
                })
                .optional()
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado"));
    }
}

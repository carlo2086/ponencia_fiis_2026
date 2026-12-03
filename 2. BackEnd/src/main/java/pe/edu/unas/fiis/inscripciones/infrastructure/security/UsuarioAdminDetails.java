package pe.edu.unas.fiis.inscripciones.infrastructure.security;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

public class UsuarioAdminDetails implements UserDetails {
    private final long id;
    private final String usuario;
    private final String hash;
    private final String rol;
    private final boolean activo;
    private final Instant bloqueadoHasta;

    public UsuarioAdminDetails(long id, String usuario, String hash, String rol, boolean activo, Instant bloqueadoHasta) {
        this.id = id;
        this.usuario = usuario;
        this.hash = hash;
        this.rol = rol;
        this.activo = activo;
        this.bloqueadoHasta = bloqueadoHasta;
    }

    public long id() {
        return id;
    }

    public String rol() {
        return rol;
    }

    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return List.of(new SimpleGrantedAuthority("ROLE_" + rol)); }
    @Override public String getPassword() { return hash; }
    @Override public String getUsername() { return usuario; }
    @Override public boolean isAccountNonLocked() { return bloqueadoHasta == null || bloqueadoHasta.isBefore(Instant.now()); }
    @Override public boolean isEnabled() { return activo; }
}

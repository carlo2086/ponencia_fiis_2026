package pe.edu.unas.fiis.inscripciones.infrastructure.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import pe.edu.unas.fiis.inscripciones.domain.Actor;

/** Convierte el usuario autenticado en un {@link Actor}; el núcleo nunca importa Spring Security. */
public final class ActorActual {
    private ActorActual() {}

    public static Actor actual() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a != null && a.getPrincipal() instanceof UsuarioAdminDetails u) {
            return new Actor(u.id(), u.rol());
        }
        throw new IllegalStateException("Sin organizador autenticado");
    }
}

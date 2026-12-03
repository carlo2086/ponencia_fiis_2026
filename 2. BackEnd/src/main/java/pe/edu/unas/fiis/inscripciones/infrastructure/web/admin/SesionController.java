package pe.edu.unas.fiis.inscripciones.infrastructure.web.admin;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.unas.fiis.inscripciones.infrastructure.security.ControlIntentos;
import pe.edu.unas.fiis.inscripciones.infrastructure.security.UsuarioAdminDetails;
import pe.edu.unas.fiis.inscripciones.infrastructure.web.dto.LoginRequest;

@RestController
public class SesionController {
    private final AuthenticationManager autenticador;
    private final ControlIntentos intentos;
    private final SecurityContextRepository contexto;
    private final CsrfTokenRepository csrf;

    public SesionController(AuthenticationManager autenticador, ControlIntentos intentos,
                            SecurityContextRepository contexto, CsrfTokenRepository csrf) {
        this.autenticador = autenticador;
        this.intentos = intentos;
        this.contexto = contexto;
        this.csrf = csrf;
    }

    /** Estado de la sesión. También sirve para que el cliente obtenga la cookie XSRF-TOKEN. */
    @GetMapping("/api/admin/sesion")
    public ResponseEntity<?> actual(Authentication a) {
        if (a == null || !(a.getPrincipal() instanceof UsuarioAdminDetails u)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("codigo", "NO_AUTENTICADO"));
        }
        return ResponseEntity.ok(Map.of("usuario", u.getUsername(), "rol", u.rol()));
    }

    @PostMapping("/api/admin/sesion")
    public ResponseEntity<?> iniciar(@RequestBody LoginRequest c, HttpServletRequest req, HttpServletResponse res) {
        String usuario = c.usuario() == null ? "" : c.usuario().trim();
        String clave = c.contrasena() == null ? "" : c.contrasena();
        Authentication auth;
        try {
            auth = autenticador.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(usuario, clave));
        } catch (LockedException e) {
            return rechazo();                          // bloqueado: no suma intentos y no se distingue del resto
        } catch (AuthenticationException e) {
            intentos.registrarFallo(usuario);
            return rechazo();
        }
        var u = (UsuarioAdminDetails) auth.getPrincipal();
        intentos.registrarExito(u.id());

        if (req.getSession(false) != null) req.changeSessionId();   // contra fijación de sesión
        else req.getSession(true);
        var ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(auth);
        SecurityContextHolder.setContext(ctx);
        contexto.saveContext(ctx, req, res);
        csrf.saveToken(csrf.generateToken(req), req, res);          // token nuevo tras autenticarse
        return ResponseEntity.ok(Map.of("usuario", u.getUsername(), "rol", u.rol()));
    }

    @DeleteMapping("/api/admin/sesion")
    public ResponseEntity<Void> cerrar(HttpServletRequest req) {
        var sesion = req.getSession(false);
        if (sesion != null) sesion.invalidate();
        SecurityContextHolder.clearContext();
        return ResponseEntity.noContent().build();
    }

    private static ResponseEntity<Map<String, String>> rechazo() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("codigo", "CREDENCIALES_INVALIDAS"));
    }
}

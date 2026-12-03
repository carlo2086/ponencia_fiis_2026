package pe.edu.unas.fiis.inscripciones.infrastructure.security;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.Customizer;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;

@Configuration
@EnableMethodSecurity
public class SeguridadConfig {

    @Bean
    CsrfTokenRepository csrfTokenRepository() {
        var repo = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repo.setCookieCustomizer(c -> c.sameSite("Lax").path("/"));
        return repo;
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    SecurityFilterChain cadena(HttpSecurity http, CsrfTokenRepository csrf, SecurityContextRepository contexto)
            throws Exception {
        // Token sin XOR (la SPA lo reenvía en X-XSRF-TOKEN) y cookie XSRF-TOKEN emitida en cada respuesta.
        var manejador = new CsrfTokenRequestAttributeHandler();
        OncePerRequestFilter emitirCookie = new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain cadena)
                    throws ServletException, IOException {
                CsrfToken token = (CsrfToken) req.getAttribute(CsrfToken.class.getName());
                if (token != null) token.getToken();   // fuerza la carga diferida y, con ella, la escritura de la cookie
                cadena.doFilter(req, res);
            }
        };
        return http
                .cors(Customizer.withDefaults())
                .securityContext(c -> c.securityContextRepository(contexto))
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/api/catalogo", "/api/inscripciones",
                                "/actuator/health", "/actuator/info", "/error").permitAll()
                        .requestMatchers("/api/admin/sesion").permitAll()          // inicio de sesión
                        .requestMatchers("/api/admin/**").hasRole("ORGANIZADOR")
                        .anyRequest().denyAll())
                .csrf(c -> c.csrfTokenRepository(csrf)
                        .csrfTokenRequestHandler(manejador)
                        .ignoringRequestMatchers("/api/inscripciones"))            // público, sin sesión
                .sessionManagement(s -> s.sessionFixation().migrateSession())
                .headers(h -> h
                        .contentSecurityPolicy(p -> p.policyDirectives("default-src 'none'; frame-ancestors 'none'"))
                        .referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER)))
                .addFilterAfter(emitirCookie, CsrfFilter.class)
                .formLogin(f -> f.disable())
                .httpBasic(b -> b.disable())
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> json(res, 401, "NO_AUTENTICADO"))
                        .accessDeniedHandler((req, res, ex) -> json(res, 403, "SIN_PERMISO")))
                .build();
    }

    static void json(HttpServletResponse res, int estado, String codigo) throws IOException {
        res.setStatus(estado);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding(StandardCharsets.UTF_8.name());
        res.getWriter().write("{\"codigo\":\"" + codigo + "\"}");
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    UsuarioAdminDetailsService usuarioAdminDetailsService(JdbcClient jdbc) {
        return new UsuarioAdminDetailsService(jdbc);
    }

    @Bean
    AuthenticationManager authenticationManager(UsuarioAdminDetailsService usuarios, PasswordEncoder encoder) {
        var proveedor = new DaoAuthenticationProvider(usuarios);
        proveedor.setPasswordEncoder(encoder);
        return new ProviderManager(proveedor);
    }

    @Bean
    ControlIntentos controlIntentos(JdbcClient jdbc,
                                    @Value("${app.seguridad.intentos-maximos:5}") int maximos,
                                    @Value("${app.seguridad.bloqueo-base-minutos:1}") int base,
                                    @Value("${app.seguridad.bloqueo-maximo-minutos:60}") int tope) {
        return new ControlIntentos(jdbc, maximos, base, tope);
    }
}

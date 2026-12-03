package pe.edu.unas.fiis.inscripciones.seguridad;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MvcResult;
import pe.edu.unas.fiis.inscripciones.infrastructure.PruebaIntegracion;

/**
 * Flujo real de cookie XSRF-TOKEN + cabecera X-XSRF-TOKEN, sin el post-procesador csrf() de
 * spring-security-test (que reemplaza el repositorio del filtro compartido). La propiedad fuerza
 * un contexto de Spring propio para que ninguna otra clase lo contamine.
 */
@TestPropertySource(properties = "app.pruebas.contexto-aislado=csrf-real")
class CsrfRealTest extends PruebaIntegracion {

    static final String TALLER = """
            {"titulo":"T","instructores":"I","fecha":"2026-12-02","cupos":10,"precioEstudiante":"30.00","precioPublico":"40.00"}
            """;

    private static String valorCsrf(MvcResult r) {
        return r.getResponse().getHeaders("Set-Cookie").stream()
                .filter(h -> h.startsWith("XSRF-TOKEN="))
                .map(h -> h.substring(11, h.indexOf(';') < 0 ? h.length() : h.indexOf(';')))
                .reduce((a, b) -> b).orElseThrow();
    }

    @Test
    void inicioDeSesionYGestionConSesionYTokenCsrfReales() throws Exception {
        var anonima = mvc.perform(get("/api/admin/sesion")).andExpect(status().isUnauthorized()).andReturn();
        String token = valorCsrf(anonima);

        // Iniciar sesión exige el token (doble envío: cookie + cabecera).
        mvc.perform(json(post("/api/admin/sesion"),
                        "{\"usuario\":\"organizador\",\"contrasena\":\"" + CLAVE_ORGANIZADOR + "\"}"))
                .andExpect(status().isForbidden());
        var inicio = mvc.perform(json(post("/api/admin/sesion"),
                                "{\"usuario\":\"organizador\",\"contrasena\":\"" + CLAVE_ORGANIZADOR + "\"}")
                        .cookie(new Cookie("XSRF-TOKEN", token)).header("X-XSRF-TOKEN", token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.rol").value("ORGANIZADOR")).andReturn();
        var sesion = (MockHttpSession) inicio.getRequest().getSession(false);
        String tokenNuevo = valorCsrf(inicio);
        assertThat(tokenNuevo).isNotEqualTo(token);   // el token CSRF rota tras autenticarse

        mvc.perform(get("/api/admin/talleres").session(sesion)).andExpect(status().isOk());
        mvc.perform(json(post("/api/admin/talleres"), TALLER).session(sesion)).andExpect(status().isForbidden());
        mvc.perform(json(post("/api/admin/talleres"), TALLER).session(sesion)
                        .cookie(new Cookie("XSRF-TOKEN", tokenNuevo)).header("X-XSRF-TOKEN", tokenNuevo))
                .andExpect(status().isCreated());
        assertThat(jdbc.sql("SELECT count(*) FROM auditoria_admin WHERE usuario_id = :u").param("u", idOrganizador())
                .query(Integer.class).single()).isEqualTo(1);
    }
}

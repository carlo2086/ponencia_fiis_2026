package pe.edu.unas.fiis.inscripciones.seguridad;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import pe.edu.unas.fiis.inscripciones.infrastructure.PruebaIntegracion;

class SeguridadAdminTest extends PruebaIntegracion {

    static final String TALLER = """
            {"titulo":"T","instructores":"I","fecha":"2026-12-02","cupos":10,"precioEstudiante":"30.00","precioPublico":"40.00","version":0}
            """;
    static final String PONENCIA = "{\"titulo\":\"T\",\"expositor\":\"E\",\"fecha\":\"2026-12-01\",\"version\":0}";

    record Ruta(HttpMethod metodo, String ruta, String cuerpo) {
        MockHttpServletRequestBuilder construir() {
            var b = switch (metodo.name()) {
                case "GET" -> get(ruta);
                case "POST" -> post(ruta);
                case "PUT" -> put(ruta);
                case "PATCH" -> patch(ruta);
                default -> delete(ruta);
            };
            return cuerpo == null ? b : b.contentType(MediaType.APPLICATION_JSON).content(cuerpo);
        }

        @Override public String toString() { return metodo + " " + ruta; }
    }

    static Stream<Ruta> rutasAdmin() {
        return Stream.of(
                new Ruta(HttpMethod.GET, "/api/admin/talleres", null),
                new Ruta(HttpMethod.POST, "/api/admin/talleres", TALLER),
                new Ruta(HttpMethod.PUT, "/api/admin/talleres/1", TALLER),
                new Ruta(HttpMethod.PATCH, "/api/admin/talleres/1/estado", "{\"activo\":false}"),
                new Ruta(HttpMethod.GET, "/api/admin/ponencias", null),
                new Ruta(HttpMethod.POST, "/api/admin/ponencias", PONENCIA),
                new Ruta(HttpMethod.PUT, "/api/admin/ponencias/1", PONENCIA),
                new Ruta(HttpMethod.PATCH, "/api/admin/ponencias/1/estado", "{\"activo\":false}"));
    }

    @ParameterizedTest
    @MethodSource("rutasAdmin")
    void sinSesionDevuelve401(Ruta r) throws Exception {
        mvc.perform(r.construir().with(csrf()))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.codigo").value("NO_AUTENTICADO"));
    }

    @ParameterizedTest
    @MethodSource("rutasAdmin")
    void conRolIncorrectoDevuelve403(Ruta r) throws Exception {
        mvc.perform(r.construir().with(otroRol()).with(csrf()))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.codigo").value("SIN_PERMISO"));
    }

    @ParameterizedTest
    @MethodSource("rutasAdmin")
    void conSesionPeroSinCsrfLasEscriturasDevuelven403(Ruta r) throws Exception {
        if (r.metodo() == HttpMethod.GET) return;
        mvc.perform(r.construir().with(organizador())).andExpect(status().isForbidden());
    }

    @Test
    void elTallerNoSeCreaSinCsrf() throws Exception {
        mvc.perform(json(post("/api/admin/talleres"), TALLER).with(organizador()))
                .andExpect(status().isForbidden());
        assertThat(contar("taller")).isZero();
    }

    @Test
    void rutasPublicasNoRequierenSesionNiCsrf() throws Exception {
        mvc.perform(get("/api/catalogo")).andExpect(status().isOk());
        mvc.perform(post("/api/inscripciones").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    void cualquierOtraRutaEstaDenegada() throws Exception {
        mvc.perform(get("/api/otra")).andExpect(status().isUnauthorized());
        mvc.perform(get("/actuator/env")).andExpect(status().isUnauthorized());
    }

    @Test
    void cabecerasDeSeguridad() throws Exception {
        mvc.perform(get("/api/catalogo"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Referrer-Policy", "no-referrer"))
                .andExpect(header().exists("Content-Security-Policy"));
    }

    // --- Inicio de sesión real ---

    private static String login(String clave) {
        return "{\"usuario\":\"organizador\",\"contrasena\":\"" + clave + "\"}";
    }

    @Test
    void cerrarSesionInvalidaElAcceso() throws Exception {
        var inicio = mvc.perform(json(post("/api/admin/sesion"), login(CLAVE_ORGANIZADOR)).with(csrf()))
                .andExpect(status().isOk()).andReturn();
        var sesion = (MockHttpSession) inicio.getRequest().getSession(false);
        mvc.perform(get("/api/admin/talleres").session(sesion)).andExpect(status().isOk());
        mvc.perform(delete("/api/admin/sesion").session(sesion).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/admin/talleres").session(sesion)).andExpect(status().isUnauthorized());
    }

    @Test
    void credencialesErroneasDanRespuestaUniformeSeaUsuarioOContrasena() throws Exception {
        var mala = mvc.perform(json(post("/api/admin/sesion"), login("mala")).with(csrf()))
                .andExpect(status().isUnauthorized()).andReturn().getResponse().getContentAsString();
        var inexistente = mvc.perform(json(post("/api/admin/sesion"), "{\"usuario\":\"fantasma\",\"contrasena\":\"mala\"}").with(csrf()))
                .andExpect(status().isUnauthorized()).andReturn().getResponse().getContentAsString();
        assertThat(mala).isEqualTo(inexistente);
    }

    @Test
    void tras_N_fallos_la_cuenta_se_bloquea_incluso_con_la_clave_correcta() throws Exception {
        for (int i = 0; i < 3; i++) {   // app.seguridad.intentos-maximos = 3 en el perfil de prueba
            mvc.perform(json(post("/api/admin/sesion"), login("mala")).with(csrf())).andExpect(status().isUnauthorized());
        }
        assertThat(jdbc.sql("SELECT bloqueado_hasta IS NOT NULL FROM usuario_admin WHERE usuario='organizador'")
                .query(Boolean.class).single()).isTrue();
        var bloqueada = mvc.perform(json(post("/api/admin/sesion"), login(CLAVE_ORGANIZADOR)).with(csrf()))
                .andExpect(status().isUnauthorized()).andReturn().getResponse().getContentAsString();
        assertThat(bloqueada).contains("CREDENCIALES_INVALIDAS");   // no revela el bloqueo
    }

    @Test
    void unInicioCorrectoReiniciaLosIntentos() throws Exception {
        mvc.perform(json(post("/api/admin/sesion"), login("mala")).with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(json(post("/api/admin/sesion"), login(CLAVE_ORGANIZADOR)).with(csrf())).andExpect(status().isOk());
        assertThat(jdbc.sql("SELECT intentos_fallidos FROM usuario_admin WHERE usuario='organizador'")
                .query(Integer.class).single()).isZero();
    }
}

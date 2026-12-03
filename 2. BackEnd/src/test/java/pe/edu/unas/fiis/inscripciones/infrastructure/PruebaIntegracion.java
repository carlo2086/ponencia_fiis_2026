package pe.edu.unas.fiis.inscripciones.infrastructure;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import pe.edu.unas.fiis.inscripciones.infrastructure.security.UsuarioAdminDetails;

/** Base: PostgreSQL local real (base de pruebas separada), vaciada antes de cada prueba. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class PruebaIntegracion {
    public static final String CLAVE_ORGANIZADOR = "ClavePrueba-123";

    @Autowired protected MockMvc mvc;
    @Autowired protected JdbcClient jdbc;

    @BeforeEach
    protected void limpiar() {
        jdbc.sql("TRUNCATE auditoria_admin, inscripcion, participante, taller, conferencia RESTART IDENTITY CASCADE").update();
        jdbc.sql("UPDATE usuario_admin SET intentos_fallidos = 0, bloqueado_hasta = NULL, activo = true").update();
    }

    protected long idOrganizador() {
        return jdbc.sql("SELECT id FROM usuario_admin WHERE usuario = 'organizador'").query(Long.class).single();
    }

    protected RequestPostProcessor organizador() {
        return user(new UsuarioAdminDetails(idOrganizador(), "organizador", "x", "ORGANIZADOR", true, null));
    }

    protected RequestPostProcessor otroRol() {
        return user("intruso").roles("VISITANTE");
    }

    protected long crearTaller(int cupos, int ocupados, boolean activo) {
        return jdbc.sql("""
                        INSERT INTO taller (titulo, instructores, fecha, cupos, ocupados, precio_estudiante, precio_publico, activo)
                        VALUES ('PROGRAMACIÓN DE RED - SDN', 'Instructor', DATE '2026-12-02', :c, :o, 30.00, 40.00, :a)
                        RETURNING id
                        """)
                .param("c", cupos).param("o", ocupados).param("a", activo).query(Long.class).single();
    }

    protected long crearPonencia(boolean activo) {
        return jdbc.sql("INSERT INTO conferencia (titulo, expositor, fecha, activo) VALUES ('Charla', 'Luis', DATE '2026-12-01', :a) RETURNING id")
                .param("a", activo).query(Long.class).single();
    }

    protected static String inscripcion(String dni, String correo, Long tallerId) {
        return """
                {"dni":"%s","nombres":"Ana Demo","correo":"%s","categoria":"ESTUDIANTE","codigoUniversitario":"DEMO0001","tallerId":%s}
                """.formatted(dni, correo, tallerId);
    }

    protected MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder b, String cuerpo) {
        return b.contentType(MediaType.APPLICATION_JSON).content(cuerpo);
    }

    /** Solicitud de gestión con sesión de organizador y token CSRF. */
    protected MockHttpServletRequestBuilder admin(MockHttpServletRequestBuilder b, String cuerpo) {
        return json(b, cuerpo).with(organizador()).with(csrf());
    }

    protected static String cuerpoTaller(String titulo, int cupos, Integer version) {
        return """
                {"titulo":"%s","instructores":"Nombre Apellido","fecha":"2026-12-02","cupos":%d,
                 "precioEstudiante":"30.00","precioPublico":"40.00"%s}
                """.formatted(titulo, cupos, version == null ? "" : ",\"version\":" + version);
    }

    protected int contar(String tabla) {
        return jdbc.sql("SELECT count(*) FROM " + tabla).query(Integer.class).single();
    }
}

package pe.edu.unas.fiis.inscripciones.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

class ApiGestionTest extends PruebaIntegracion {

    private static long idDe(org.springframework.test.web.servlet.MvcResult r) throws Exception {
        return ((Number) JsonPath.read(r.getResponse().getContentAsString(), "$.id")).longValue();
    }

    @Test
    void altaDeTaller201ApareceEnElCatalogoPublico() throws Exception {
        mvc.perform(admin(post("/api/admin/talleres"), cuerpoTaller("Taller nuevo", 20, null)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.activo").value(true))
                .andExpect(jsonPath("$.version").value(0))
                .andExpect(jsonPath("$.inscritos").value(0))
                .andExpect(jsonPath("$.precioEstudiante").value("30.00"));
        mvc.perform(get("/api/catalogo")).andExpect(jsonPath("$.talleres", hasSize(1)))
                .andExpect(jsonPath("$.talleres[0].titulo").value("Taller nuevo"));
    }

    @Test
    void altaInvalida400PorCampoYNoCreaFilas() throws Exception {
        mvc.perform(admin(post("/api/admin/talleres"),
                        """
                        {"titulo":"","instructores":"x","fecha":"","cupos":0,"precioEstudiante":"-1","precioPublico":"40.00"}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("DATOS_INVALIDOS"))
                .andExpect(jsonPath("$.campos[?(@.campo=='titulo')]").exists())
                .andExpect(jsonPath("$.campos[?(@.campo=='fecha')]").exists())
                .andExpect(jsonPath("$.campos[?(@.campo=='cupos')]").exists())
                .andExpect(jsonPath("$.campos[?(@.campo=='precioEstudiante')]").exists());
        assertThat(contar("taller")).isZero();
        assertThat(contar("auditoria_admin")).isZero();
    }

    @Test
    void edicion200IncrementaVersionYSeReflejaEnElCatalogo() throws Exception {
        long id = crearTaller(10, 0, true);
        mvc.perform(admin(put("/api/admin/talleres/" + id), cuerpoTaller("Título editado", 25, 0)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.cupos").value(25));
        mvc.perform(get("/api/catalogo")).andExpect(jsonPath("$.talleres[0].titulo").value("Título editado"))
                .andExpect(jsonPath("$.talleres[0].cuposDisponibles").value(25));
    }

    @Test
    void cupoMenorQueInscritos409ConElNumeroYSinCambios() throws Exception {
        long id = crearTaller(30, 12, true);
        mvc.perform(admin(put("/api/admin/talleres/" + id), cuerpoTaller("X", 5, 0)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("CUPOS_MENORES_QUE_INSCRITOS"))
                .andExpect(jsonPath("$.inscritos").value(12));
        assertThat(jdbc.sql("SELECT cupos FROM taller WHERE id = :i").param("i", id).query(Integer.class).single()).isEqualTo(30);
        assertThat(contar("auditoria_admin")).isZero();
    }

    @Test
    void versionDesactualizada409Inexistente404YVersionObligatoria400() throws Exception {
        long id = crearTaller(10, 0, true);
        mvc.perform(admin(put("/api/admin/talleres/" + id), cuerpoTaller("A", 10, 0))).andExpect(status().isOk());
        mvc.perform(admin(put("/api/admin/talleres/" + id), cuerpoTaller("B", 10, 0)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.codigo").value("VERSION_DESACTUALIZADA"));
        mvc.perform(admin(put("/api/admin/talleres/9999"), cuerpoTaller("B", 10, 0)))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.codigo").value("ACTIVIDAD_INEXISTENTE"));
        mvc.perform(admin(put("/api/admin/talleres/" + id), cuerpoTaller("B", 10, null)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void desactivarEsIdempotenteConservaInscritosYSaleDelCatalogo() throws Exception {
        long id = crearTaller(30, 12, true);
        for (int i = 0; i < 2; i++) {
            mvc.perform(admin(patch("/api/admin/talleres/" + id + "/estado"), "{\"activo\":false}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.activo").value(false))
                    .andExpect(jsonPath("$.inscritos").value(12));
        }
        mvc.perform(get("/api/catalogo")).andExpect(jsonPath("$.talleres", hasSize(0)));
        mvc.perform(json(post("/api/inscripciones"), inscripcion("00123456", "a@x.org", id)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.codigo").value("TALLER_INACTIVO"));
        mvc.perform(admin(patch("/api/admin/talleres/" + id + "/estado"), "{\"activo\":true}")).andExpect(status().isOk());
        mvc.perform(get("/api/catalogo")).andExpect(jsonPath("$.talleres", hasSize(1)));
        mvc.perform(admin(patch("/api/admin/talleres/9999/estado"), "{\"activo\":true}")).andExpect(status().isNotFound());
        mvc.perform(admin(patch("/api/admin/talleres/" + id + "/estado"), "{}")).andExpect(status().isBadRequest());
    }

    @Test
    void listadoIncluyeInactivosYFiltra() throws Exception {
        crearTaller(10, 3, true);
        crearTaller(10, 0, false);
        mvc.perform(get("/api/admin/talleres").with(organizador()))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].inscritos").value(3)).andExpect(jsonPath("$[0].version").value(0));
        mvc.perform(get("/api/admin/talleres?activo=false").with(organizador()))
                .andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].activo").value(false));
        mvc.perform(get("/api/admin/talleres?activo=true").with(organizador())).andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void ponenciasAltaEdicionEstadoYListado() throws Exception {
        var alta = mvc.perform(admin(post("/api/admin/ponencias"),
                        "{\"titulo\":\"Charla\",\"expositor\":\"Luis\",\"fecha\":\"2026-12-01\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.activo").value(true))
                .andExpect(jsonPath("$.version").value(0)).andReturn();
        long id = idDe(alta);
        mvc.perform(admin(put("/api/admin/ponencias/" + id),
                        "{\"titulo\":\"Charla 2\",\"expositor\":\"Luis\",\"fecha\":\"2026-12-02\",\"version\":0}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
        mvc.perform(admin(put("/api/admin/ponencias/" + id),
                        "{\"titulo\":\"Otra\",\"expositor\":\"Luis\",\"fecha\":\"2026-12-02\",\"version\":0}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.codigo").value("VERSION_DESACTUALIZADA"));
        mvc.perform(admin(patch("/api/admin/ponencias/" + id + "/estado"), "{\"activo\":false}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.activo").value(false));
        mvc.perform(get("/api/catalogo")).andExpect(jsonPath("$.ponencias", hasSize(0)));
        mvc.perform(get("/api/admin/ponencias").with(organizador())).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(admin(post("/api/admin/ponencias"), "{\"titulo\":\"\",\"expositor\":\"\",\"fecha\":\"x\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(admin(put("/api/admin/ponencias/9999"),
                        "{\"titulo\":\"T\",\"expositor\":\"E\",\"fecha\":\"2026-12-02\",\"version\":0}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void auditoriaUnaFilaPorOperacionExitosaYNingunaPorLaFallida() throws Exception {
        var alta = mvc.perform(admin(post("/api/admin/talleres"), cuerpoTaller("T", 10, null))).andReturn();
        long id = idDe(alta);
        mvc.perform(admin(put("/api/admin/talleres/" + id), cuerpoTaller("T2", 12, 0))).andExpect(status().isOk());
        mvc.perform(admin(put("/api/admin/talleres/" + id), cuerpoTaller("T3", 12, 0))).andExpect(status().isConflict());
        mvc.perform(admin(patch("/api/admin/talleres/" + id + "/estado"), "{\"activo\":false}")).andExpect(status().isOk());
        mvc.perform(admin(patch("/api/admin/talleres/" + id + "/estado"), "{\"activo\":true}")).andExpect(status().isOk());

        var filas = jdbc.sql("SELECT accion, usuario_id, antes::text AS antes, despues::text AS despues FROM auditoria_admin ORDER BY id")
                .query((rs, n) -> new String[]{rs.getString("accion"), rs.getString("usuario_id"), rs.getString("antes"), rs.getString("despues")})
                .list();
        assertThat(filas).extracting(f -> f[0]).containsExactly("CREAR", "EDITAR", "DESACTIVAR", "REACTIVAR");
        assertThat(filas).allSatisfy(f -> assertThat(f[1]).isEqualTo(String.valueOf(idOrganizador())));
        assertThat(filas.get(0)[2]).isNull();
        assertThat(filas.get(1)[2]).contains("\"cupos\": 10");
        assertThat(filas.get(1)[3]).contains("\"cupos\": 12");
    }

    @Test
    void laAuditoriaNoContieneDatosDePersonas() throws Exception {
        long id = crearTaller(10, 0, true);
        mvc.perform(json(post("/api/inscripciones"), inscripcion("00123456", "ana@example.org", id))).andExpect(status().isCreated());
        mvc.perform(admin(put("/api/admin/talleres/" + id), cuerpoTaller("T2", 12, 0))).andExpect(status().isOk());
        var todo = String.join(" ", jdbc.sql("SELECT coalesce(antes::text,'') || coalesce(despues::text,'') FROM auditoria_admin")
                .query(String.class).list());
        assertThat(todo).doesNotContain("00123456").doesNotContain("ana@example.org").doesNotContain("DEMO0001");
    }
}

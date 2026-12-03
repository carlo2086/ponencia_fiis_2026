package pe.edu.unas.fiis.inscripciones.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

class ApiPublicaTest extends PruebaIntegracion {

    @Test
    void catalogoMuestraSoloActivasConDisponibilidadYPrecios() throws Exception {
        crearTaller(30, 29, true);
        crearTaller(30, 30, true);
        crearTaller(30, 0, false);
        crearPonencia(true);
        crearPonencia(false);
        mvc.perform(get("/api/catalogo"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pase.ESTUDIANTE").value("20.00"))
                .andExpect(jsonPath("$.pase.PUBLICO_GENERAL").value("30.00"))
                .andExpect(jsonPath("$.ponencias", hasSize(1)))
                .andExpect(jsonPath("$.talleres", hasSize(2)))
                .andExpect(jsonPath("$.talleres[0].cuposDisponibles").value(1))
                .andExpect(jsonPath("$.talleres[0].agotado").value(false))
                .andExpect(jsonPath("$.talleres[1].agotado").value(true))
                .andExpect(jsonPath("$.talleres[0].precios.ESTUDIANTE").value("30.00"))
                .andExpect(jsonPath("$.talleres[0].precios.PUBLICO_GENERAL").value("40.00"));
    }

    @Test
    void inscripcionValidaDevuelve201ConMontoYEstado() throws Exception {
        long taller = crearTaller(30, 29, true);
        mvc.perform(json(post("/api/inscripciones"), inscripcion("00123456", "Ana@Example.org", taller)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.monto").value("50.00"))
                .andExpect(jsonPath("$.estado").value("PENDIENTE_DE_PAGO"))
                .andExpect(jsonPath("$.inscripcionId").isNumber());
        assertThat(jdbc.sql("SELECT ocupados FROM taller WHERE id = :i").param("i", taller).query(Integer.class).single()).isEqualTo(30);
        assertThat(jdbc.sql("SELECT dni FROM participante").query(String.class).single()).isEqualTo("00123456");
        assertThat(jdbc.sql("SELECT correo_normalizado FROM participante").query(String.class).single()).isEqualTo("ana@example.org");
    }

    @Test
    void elPrecioEnviadoPorElClienteSeIgnora() throws Exception {
        mvc.perform(json(post("/api/inscripciones"),
                        """
                        {"dni":"00123457","nombres":"Ana","correo":"a@x.org","categoria":"PUBLICO_GENERAL","monto":"0.01","precio":"0.01"}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.monto").value("30.00"));
    }

    @Test
    void datosInvalidosDevuelven400SinEcoNiFilas() throws Exception {
        mvc.perform(json(post("/api/inscripciones"),
                        """
                        {"dni":"12ab","nombres":"","correo":"mal","categoria":"ESTUDIANTE"}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("DATOS_INVALIDOS"))
                .andExpect(jsonPath("$.campos[?(@.campo=='dni')]").exists())
                .andExpect(jsonPath("$.campos[?(@.campo=='codigoUniversitario')]").exists());
        assertThat(contar("participante")).isZero();
        assertThat(contar("inscripcion")).isZero();
    }

    @Test
    void cuerpoMalFormadoDevuelve400() throws Exception {
        mvc.perform(json(post("/api/inscripciones"), "{no es json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("DATOS_INVALIDOS"));
    }

    @Test
    void tallerInexistente404() throws Exception {
        mvc.perform(json(post("/api/inscripciones"), inscripcion("00123456", "a@x.org", 9999L)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("TALLER_INEXISTENTE"));
        assertThat(contar("participante")).isZero();
    }

    @Test
    void cuentaExistentePorDniOPorCorreo409() throws Exception {
        mvc.perform(json(post("/api/inscripciones"), inscripcion("00123456", "a@x.org", null))).andExpect(status().isCreated());
        mvc.perform(json(post("/api/inscripciones"), inscripcion("00123456", "otro@x.org", null)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.codigo").value("CUENTA_EXISTENTE"));
        mvc.perform(json(post("/api/inscripciones"), inscripcion("99999999", " A@X.ORG ", null)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.codigo").value("CUENTA_EXISTENTE"));
        assertThat(contar("participante")).isEqualTo(1);
    }

    @Test
    void sinCuposYTallerInactivoDevuelven409YNoDejanFilasHuerfanas() throws Exception {
        long lleno = crearTaller(1, 1, true);
        long inactivo = crearTaller(5, 0, false);
        mvc.perform(json(post("/api/inscripciones"), inscripcion("00123456", "a@x.org", lleno)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.codigo").value("SIN_CUPOS"));
        mvc.perform(json(post("/api/inscripciones"), inscripcion("00123457", "b@x.org", inactivo)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.codigo").value("TALLER_INACTIVO"));
        assertThat(contar("participante")).isZero();   // el rechazado no quedó registrado a medias
        assertThat(contar("inscripcion")).isZero();
    }

    @Test
    void inscripcionSoloAlPase() throws Exception {
        mvc.perform(json(post("/api/inscripciones"), inscripcion("00123456", "a@x.org", null)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.monto").value("20.00"));
    }

    @Test
    void correoDemasiadoLargoSeRechazaConUn400SinDetalle() throws Exception {
        String largo = "a".repeat(300) + "@x.org";
        mvc.perform(json(post("/api/inscripciones"), inscripcion("00123456", largo, null)))
                .andExpect(status().isBadRequest());
    }
}

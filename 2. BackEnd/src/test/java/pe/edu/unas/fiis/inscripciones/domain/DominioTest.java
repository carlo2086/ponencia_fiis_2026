package pe.edu.unas.fiis.inscripciones.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import org.junit.jupiter.api.Test;

class DominioTest {

    private static final Map<Categoria, Dinero> PASES = Map.of(
            Categoria.ESTUDIANTE, Dinero.de(new BigDecimal("20.00")),
            Categoria.PUBLICO_GENERAL, Dinero.de(new BigDecimal("30.00")));

    private static Taller taller(int cupos, int ocupados) {
        return new Taller(1L, "SDN", "X", LocalDate.parse("2026-12-01"), cupos, ocupados,
                Dinero.de(new BigDecimal("30.00")), Dinero.de(new BigDecimal("40.00")), true, 0);
    }

    @Test
    void dniConservaCerosIniciales() {
        assertThat(Dni.de("00123456").valor()).isEqualTo("00123456");
    }

    @Test
    void dniInvalidoSeRechazaSinEcoDelValor() {
        for (String malo : new String[]{null, "", "1234567", "123456789", "1234567a", "１２３４５６７８"}) {
            assertThatThrownBy(() -> Dni.de(malo)).isInstanceOf(DatosInvalidos.class)
                    .satisfies(e -> assertThat(((DatosInvalidos) e).campos().toString()).doesNotContain("1234567"));
        }
    }

    @Test
    void correoSeRecortaYPasaAMinusculas() {
        assertThat(CorreoNormalizado.de("  Ana@Example.ORG ").valor()).isEqualTo("ana@example.org");
        assertThatThrownBy(() -> CorreoNormalizado.de("sin-arroba")).isInstanceOf(DatosInvalidos.class);
    }

    @Test
    void codigoUniversitarioObligatorioSoloParaEstudiante() {
        assertThatThrownBy(() -> Categoria.ESTUDIANTE.validarCodigo(" ")).isInstanceOf(DatosInvalidos.class);
        assertThat(Categoria.ESTUDIANTE.validarCodigo("DEMO0001")).isEqualTo("DEMO0001");
        assertThat(Categoria.PUBLICO_GENERAL.validarCodigo(null)).isNull();
        assertThatThrownBy(() -> Categoria.PUBLICO_GENERAL.validarCodigo("DEMO0001")).isInstanceOf(DatosInvalidos.class);
    }

    @Test
    void tarifaSumaPaseYTallerSegunCategoria() {
        var tarifa = new Tarifa(PASES);
        assertThat(tarifa.calcular(Categoria.ESTUDIANTE, taller(30, 0)).texto()).isEqualTo("50.00");
        assertThat(tarifa.calcular(Categoria.PUBLICO_GENERAL, taller(30, 0)).texto()).isEqualTo("70.00");
        assertThat(tarifa.calcular(Categoria.ESTUDIANTE, null).texto()).isEqualTo("20.00");
    }

    @Test
    void dineroRechazaNegativosYMasDeDosDecimales() {
        assertThatThrownBy(() -> Dinero.de("p", "-1.00")).isInstanceOf(DatosInvalidos.class);
        assertThatThrownBy(() -> Dinero.de("p", "1.234")).isInstanceOf(DatosInvalidos.class);
        assertThatThrownBy(() -> Dinero.de("p", "abc")).isInstanceOf(DatosInvalidos.class);
        assertThat(Dinero.de("p", "30").texto()).isEqualTo("30.00");
    }

    @Test
    void cuposMenoresQueInscritosSeRechazanEnElDominio() {
        var datos = DatosTaller.de("T", "I", "2026-12-02", 5, "30.00", "40.00");
        assertThatThrownBy(() -> taller(10, 8).conCambios(datos))
                .isInstanceOfSatisfying(CuposMenoresQueInscritos.class, e -> assertThat(e.inscritos()).isEqualTo(8));
        assertThat(taller(10, 5).conCambios(datos).cupos()).isEqualTo(5);
    }

    @Test
    void datosTallerAcumulaTodosLosCamposInvalidos() {
        assertThatThrownBy(() -> DatosTaller.de(" ", "", "no-es-fecha", 0, "-1", "x"))
                .isInstanceOfSatisfying(DatosInvalidos.class, e -> assertThat(e.campos())
                        .extracting(DatosInvalidos.Campo::campo)
                        .containsExactlyInAnyOrder("titulo", "instructores", "fecha", "cupos",
                                "precioEstudiante", "precioPublico"));
    }

    @Test
    void datosPonenciaValidaCampos() {
        assertThatThrownBy(() -> DatosPonencia.de("", "E", null)).isInstanceOfSatisfying(DatosInvalidos.class,
                e -> assertThat(e.campos()).extracting(DatosInvalidos.Campo::campo).containsExactlyInAnyOrder("titulo", "fecha"));
        assertThat(DatosPonencia.de(" T ", " E ", "2026-12-01").titulo()).isEqualTo("T");
    }

    @Test
    void admiteReservasSoloActivoYConCupo() {
        assertThat(taller(2, 1).admiteReservas()).isTrue();
        assertThat(taller(2, 2).admiteReservas()).isFalse();
        assertThat(taller(2, 1).desactivado().admiteReservas()).isFalse();
        assertThat(taller(2, 1).desactivado().reactivado().admiteReservas()).isTrue();
    }
}

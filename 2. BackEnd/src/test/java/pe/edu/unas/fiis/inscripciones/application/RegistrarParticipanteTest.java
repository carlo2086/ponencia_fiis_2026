package pe.edu.unas.fiis.inscripciones.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import pe.edu.unas.fiis.inscripciones.application.RegistrarParticipante.Comando;
import pe.edu.unas.fiis.inscripciones.application.error.CuentaExistente;
import pe.edu.unas.fiis.inscripciones.application.error.SinCupos;
import pe.edu.unas.fiis.inscripciones.application.error.TallerInactivo;
import pe.edu.unas.fiis.inscripciones.application.error.TallerInexistente;
import pe.edu.unas.fiis.inscripciones.domain.DatosInvalidos;
import pe.edu.unas.fiis.inscripciones.domain.EstadoInscripcion;

class RegistrarParticipanteTest {
    Memoria.ParticipantesMem participantes;
    Memoria.TalleresMem talleres;
    Memoria.InscripcionesMem inscripciones;
    RegistrarParticipante caso;

    @BeforeEach
    void preparar() {
        participantes = new Memoria.ParticipantesMem();
        talleres = new Memoria.TalleresMem();
        inscripciones = new Memoria.InscripcionesMem();
        caso = new RegistrarParticipante(participantes, talleres, inscripciones, new Memoria.PasesMem());
    }

    private Comando estudiante(Long tallerId) {
        return new Comando("00123456", "Ana Demo", " Ana@Example.org ", "ESTUDIANTE", "DEMO0001", tallerId);
    }

    @Test
    void estudianteConTallerPagaCincuentaYQuedaPendiente() {
        long id = talleres.sembrar(30, 29, true).id();
        var r = caso.ejecutar(estudiante(id));
        assertThat(r.monto().texto()).isEqualTo("50.00");
        assertThat(r.estado()).isEqualTo(EstadoInscripcion.PENDIENTE_DE_PAGO);
        assertThat(talleres.buscar(id).orElseThrow().ocupados()).isEqualTo(30);
        assertThat(participantes.guardados.get(0).correo().valor()).isEqualTo("ana@example.org");
    }

    @Test
    void soloPaseSinTaller() {
        var r = caso.ejecutar(new Comando("11111111", "Luis", "l@x.org", "PUBLICO_GENERAL", null, null));
        assertThat(r.monto().texto()).isEqualTo("30.00");
        assertThat(inscripciones.filas).hasSize(1);
    }

    @Test
    void datosInvalidosNoCreanFilas() {
        assertThatThrownBy(() -> caso.ejecutar(new Comando("123", "", "mal", "ESTUDIANTE", null, null)))
                .isInstanceOfSatisfying(DatosInvalidos.class, e -> assertThat(e.campos())
                        .extracting(DatosInvalidos.Campo::campo)
                        .contains("dni", "nombres", "correo", "codigoUniversitario"));
        assertThat(participantes.guardados).isEmpty();
        assertThat(inscripciones.filas).isEmpty();
    }

    @Test
    void estudianteSinCodigoSeRechaza() {
        assertThatThrownBy(() -> caso.ejecutar(new Comando("00123456", "Ana", "a@x.org", "ESTUDIANTE", null, null)))
                .isInstanceOf(DatosInvalidos.class);
    }

    @Test
    void tallerInexistenteEInactivo() {
        assertThatThrownBy(() -> caso.ejecutar(estudiante(99L))).isInstanceOf(TallerInexistente.class);
        long inactivo = talleres.sembrar(30, 0, false).id();
        assertThatThrownBy(() -> caso.ejecutar(estudiante(inactivo))).isInstanceOf(TallerInactivo.class);
    }

    @Test
    void sinCuposSeRechaza() {
        long lleno = talleres.sembrar(1, 1, true).id();
        assertThatThrownBy(() -> caso.ejecutar(estudiante(lleno))).isInstanceOf(SinCupos.class);
    }

    @Test
    void dniOCorreoRepetidoDaCuentaExistente() {
        caso.ejecutar(estudiante(null));
        assertThatThrownBy(() -> caso.ejecutar(new Comando("00123456", "Otra", "otra@x.org", "ESTUDIANTE", "DEMO0002", null)))
                .isInstanceOf(CuentaExistente.class);
        assertThatThrownBy(() -> caso.ejecutar(new Comando("99999999", "Otra", "ANA@example.org", "ESTUDIANTE", "DEMO0002", null)))
                .isInstanceOf(CuentaExistente.class);
    }
}

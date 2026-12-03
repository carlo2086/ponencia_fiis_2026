package pe.edu.unas.fiis.inscripciones.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import pe.edu.unas.fiis.inscripciones.application.error.ActividadInexistente;
import pe.edu.unas.fiis.inscripciones.application.error.VersionDesactualizada;
import pe.edu.unas.fiis.inscripciones.application.gestion.GestionarPonencias;
import pe.edu.unas.fiis.inscripciones.application.gestion.GestionarPonencias.ComandoPonencia;
import pe.edu.unas.fiis.inscripciones.application.gestion.GestionarTalleres;
import pe.edu.unas.fiis.inscripciones.application.gestion.GestionarTalleres.ComandoTaller;
import pe.edu.unas.fiis.inscripciones.application.puerto.Auditoria.Accion;
import pe.edu.unas.fiis.inscripciones.application.puerto.Filtro;
import pe.edu.unas.fiis.inscripciones.domain.Actor;
import pe.edu.unas.fiis.inscripciones.domain.CuposMenoresQueInscritos;
import pe.edu.unas.fiis.inscripciones.domain.DatosInvalidos;

class GestionTest {
    static final Actor ACTOR = new Actor(1, "ORGANIZADOR");
    Memoria.TalleresMem talleres;
    Memoria.PonenciasMem ponencias;
    Memoria.AuditoriaMem auditoria;
    GestionarTalleres gt;
    GestionarPonencias gp;

    @BeforeEach
    void preparar() {
        talleres = new Memoria.TalleresMem();
        ponencias = new Memoria.PonenciasMem();
        auditoria = new Memoria.AuditoriaMem();
        gt = new GestionarTalleres(talleres, auditoria);
        gp = new GestionarPonencias(ponencias, auditoria);
    }

    private static ComandoTaller cmd(int cupos) {
        return new ComandoTaller("Taller nuevo", "Ana", "2026-12-02", cupos, "30.00", "40.00");
    }

    @Test
    void altaValidaQuedaActivaVersionCeroYAudita() {
        var t = gt.crear(ACTOR, cmd(20));
        assertThat(t.activo()).isTrue();
        assertThat(t.ocupados()).isZero();
        assertThat(t.version()).isZero();
        assertThat(auditoria.registros).singleElement().satisfies(r -> {
            assertThat(r.accion()).isEqualTo(Accion.CREAR);
            assertThat(r.antes()).isNull();
        });
    }

    @Test
    void altaInvalidaNoCreaNiAudita() {
        assertThatThrownBy(() -> gt.crear(ACTOR, new ComandoTaller("", "x", "2026-12-02", 0, "-1", "40.00")))
                .isInstanceOf(DatosInvalidos.class);
        assertThat(talleres.datos).isEmpty();
        assertThat(auditoria.registros).isEmpty();
    }

    @Test
    void edicionIncrementaVersionYAuditaAntesYDespues() {
        var t = gt.crear(ACTOR, cmd(20));
        var e = gt.editar(ACTOR, t.id(), 0, cmd(25));
        assertThat(e.version()).isEqualTo(1);
        assertThat(e.cupos()).isEqualTo(25);
        var r = auditoria.registros.get(1);
        assertThat(r.accion()).isEqualTo(Accion.EDITAR);
        assertThat(r.antes()).containsEntry("cupos", 20);
        assertThat(r.despues()).containsEntry("cupos", 25);
    }

    @Test
    void cupoMenorQueInscritosSeRechazaSinCambiosNiAuditoria() {
        long id = talleres.sembrar(30, 12, true).id();
        assertThatThrownBy(() -> gt.editar(ACTOR, id, 0, cmd(5)))
                .isInstanceOfSatisfying(CuposMenoresQueInscritos.class, e -> assertThat(e.inscritos()).isEqualTo(12));
        assertThat(talleres.buscar(id).orElseThrow().cupos()).isEqualTo(30);
        assertThat(auditoria.registros).isEmpty();
    }

    @Test
    void versionVieja_inexistente_y_versionObligatoria() {
        var t = gt.crear(ACTOR, cmd(20));
        gt.editar(ACTOR, t.id(), 0, cmd(21));
        assertThatThrownBy(() -> gt.editar(ACTOR, t.id(), 0, cmd(22))).isInstanceOf(VersionDesactualizada.class);
        assertThatThrownBy(() -> gt.editar(ACTOR, 99, 0, cmd(22))).isInstanceOf(ActividadInexistente.class);
        assertThatThrownBy(() -> gt.editar(ACTOR, t.id(), null, cmd(22))).isInstanceOf(DatosInvalidos.class);
    }

    @Test
    void desactivarYReactivarSonIdempotentesYConservanInscritos() {
        long id = talleres.sembrar(30, 12, true).id();
        var d1 = gt.cambiarEstado(ACTOR, id, false, null);
        var d2 = gt.cambiarEstado(ACTOR, id, false, null);
        assertThat(d1.activo()).isFalse();
        assertThat(d2.activo()).isFalse();
        assertThat(d2.ocupados()).isEqualTo(12);
        assertThat(talleres.listarActivosConDisponibilidad()).isEmpty();
        assertThat(gt.cambiarEstado(ACTOR, id, true, null).activo()).isTrue();
        assertThat(auditoria.registros).extracting(r -> r.accion())
                .containsExactly(Accion.DESACTIVAR, Accion.DESACTIVAR, Accion.REACTIVAR);
    }

    @Test
    void estadoRequiereActivoYActividadExistente() {
        assertThatThrownBy(() -> gt.cambiarEstado(ACTOR, 1, null, null)).isInstanceOf(DatosInvalidos.class);
        assertThatThrownBy(() -> gt.cambiarEstado(ACTOR, 99, false, null)).isInstanceOf(ActividadInexistente.class);
        assertThat(auditoria.registros).isEmpty();
    }

    @Test
    void listarFiltraPorEstado() {
        talleres.sembrar(10, 0, true);
        talleres.sembrar(10, 0, false);
        assertThat(gt.listar(Filtro.TODAS)).hasSize(2);
        assertThat(gt.listar(new Filtro(true))).hasSize(1);
        assertThat(gt.listar(new Filtro(false))).hasSize(1);
    }

    @Test
    void ponenciasAltaEdicionYEstado() {
        var p = gp.crear(ACTOR, new ComandoPonencia("Charla", "Luis", "2026-12-01"));
        assertThat(p.activo()).isTrue();
        var e = gp.editar(ACTOR, p.id(), 0, new ComandoPonencia("Charla 2", "Luis", "2026-12-02"));
        assertThat(e.version()).isEqualTo(1);
        assertThat(gp.cambiarEstado(ACTOR, p.id(), false, null).activo()).isFalse();
        assertThat(ponencias.listarActivas()).isEmpty();
        assertThatThrownBy(() -> gp.crear(ACTOR, new ComandoPonencia("", "", "x"))).isInstanceOf(DatosInvalidos.class);
        assertThat(auditoria.registros).hasSize(3);
    }
}

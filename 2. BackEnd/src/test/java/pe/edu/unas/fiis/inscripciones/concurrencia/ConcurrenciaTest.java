package pe.edu.unas.fiis.inscripciones.concurrencia;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import pe.edu.unas.fiis.inscripciones.infrastructure.PruebaIntegracion;

/** RF-04 y RNF-07 contra PostgreSQL real. Los resultados se comprueban como conjunto, en cualquier orden. */
class ConcurrenciaTest extends PruebaIntegracion {

    private int inscribir(String dni, String correo, Long tallerId) throws Exception {
        return mvc.perform(json(post("/api/inscripciones"), inscripcion(dni, correo, tallerId)))
                .andReturn().getResponse().getStatus();
    }

    private int editar(long tallerId, String titulo, int cupos, int version) throws Exception {
        return mvc.perform(admin(put("/api/admin/talleres/" + tallerId), cuerpoTaller(titulo, cupos, version)))
                .andReturn().getResponse().getStatus();
    }

    private int estado(long tallerId, boolean activo) throws Exception {
        return mvc.perform(admin(patch("/api/admin/talleres/" + tallerId + "/estado"), "{\"activo\":" + activo + "}"))
                .andReturn().getResponse().getStatus();
    }

    private <T> List<T> enParalelo(List<Callable<T>> tareas) throws Exception {
        var inicio = new CountDownLatch(1);
        var pool = Executors.newFixedThreadPool(tareas.size());
        try {
            List<Future<T>> futuros = new ArrayList<>();
            for (var t : tareas) futuros.add(pool.submit(() -> { inicio.await(); return t.call(); }));
            inicio.countDown();
            List<T> resultados = new ArrayList<>();
            for (var f : futuros) resultados.add(f.get());
            return resultados;
        } finally {
            pool.shutdownNow();
        }
    }

    private int ocupados(long tallerId) {
        return jdbc.sql("SELECT ocupados FROM taller WHERE id = :i").param("i", tallerId).query(Integer.class).single();
    }

    @Test
    void dosPersonasPorElUltimoCupo() throws Exception {
        for (int ronda = 0; ronda < 5; ronda++) {   // repetido para dar oportunidad a la carrera
            limpiar();
            long tallerId = crearTaller(1, 0, true);
            var res = enParalelo(List.<Callable<Integer>>of(
                    () -> inscribir("11111111", "a@x.org", tallerId),
                    () -> inscribir("22222222", "b@x.org", tallerId)));

            assertThat(res).containsExactlyInAnyOrder(201, 409);
            assertThat(ocupados(tallerId)).isEqualTo(1);
            assertThat(contar("inscripcion")).isEqualTo(1);
            assertThat(contar("participante")).isEqualTo(1);   // el rechazado no quedó registrado
        }
    }

    @Test
    void muchasPersonasPorPocosCuposNuncaSobrevenden() throws Exception {
        long tallerId = crearTaller(5, 0, true);
        List<Callable<Integer>> tareas = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            String dni = String.format("%08d", 1000 + i);
            String correo = "p" + i + "@x.org";
            tareas.add(() -> inscribir(dni, correo, tallerId));
        }
        var res = enParalelo(tareas);
        assertThat(res.stream().filter(c -> c == 201).count()).isEqualTo(5);
        assertThat(res.stream().filter(c -> c == 409).count()).isEqualTo(15);
        assertThat(ocupados(tallerId)).isEqualTo(5);
        assertThat(contar("participante")).isEqualTo(5);
    }

    @Test
    void mismoDniEnParaleloCreaUnaSolaCuenta() throws Exception {
        List<Callable<Integer>> tareas = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            String correo = "c" + i + "@x.org";
            tareas.add(() -> inscribir("33333333", correo, null));
        }
        var res = enParalelo(tareas);
        assertThat(res.stream().filter(c -> c == 201).count()).isEqualTo(1);
        assertThat(res.stream().filter(c -> c == 409).count()).isEqualTo(5);
        assertThat(contar("participante")).isEqualTo(1);
    }

    @Test
    void bajarCuposNuncaDejaOcupadosPorEncimaDelCupo() throws Exception {
        long tallerId = crearTaller(10, 0, true);
        List<Callable<Integer>> tareas = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            String dni = String.format("%08d", 2000 + i);
            String correo = "q" + i + "@x.org";
            tareas.add(() -> inscribir(dni, correo, tallerId));
        }
        tareas.add(() -> editar(tallerId, "Editado", 5, 0));
        enParalelo(tareas);

        var fila = jdbc.sql("SELECT ocupados, cupos FROM taller WHERE id = :i").param("i", tallerId)
                .query((rs, n) -> new int[]{rs.getInt(1), rs.getInt(2)}).single();
        assertThat(fila[0]).isLessThanOrEqualTo(fila[1]);
        assertThat(contar("inscripcion")).isEqualTo(fila[0]);
    }

    @Test
    void trasDesactivarNingunaInscripcionSeAcepta() throws Exception {
        long tallerId = crearTaller(5, 0, true);
        assertThat(estado(tallerId, false)).isEqualTo(200);
        assertThat(inscribir("11111111", "a@x.org", tallerId)).isEqualTo(409);
        assertThat(contar("inscripcion")).isZero();
    }

    @Test
    void desactivarMientrasLlegaGente_lasAceptadasCoincidenConLosOcupados() throws Exception {
        long tallerId = crearTaller(30, 0, true);
        List<Callable<Integer>> tareas = new ArrayList<>();
        for (int i = 0; i < 15; i++) {
            String dni = String.format("%08d", 3000 + i);
            String correo = "r" + i + "@x.org";
            tareas.add(() -> inscribir(dni, correo, tallerId));
        }
        tareas.add(() -> estado(tallerId, false));
        var res = enParalelo(tareas);
        long aceptadas = res.subList(0, 15).stream().filter(c -> c == 201).count();
        assertThat(ocupados(tallerId)).isEqualTo((int) aceptadas);
        assertThat(contar("inscripcion")).isEqualTo((int) aceptadas);
        assertThat(inscribir("99999999", "tarde@x.org", tallerId)).isEqualTo(409);   // después del cambio, nada entra
    }

    @Test
    void dosEdicionesConLaMismaVersion_unaGanaYLaOtraRecibe409() throws Exception {
        long tallerId = crearTaller(10, 0, true);
        var res = enParalelo(List.<Callable<Integer>>of(
                () -> editar(tallerId, "A", 11, 0),
                () -> editar(tallerId, "B", 12, 0)));
        assertThat(res).containsExactlyInAnyOrder(200, 409);
        assertThat(jdbc.sql("SELECT version FROM taller WHERE id = :i").param("i", tallerId).query(Integer.class).single()).isEqualTo(1);
        assertThat(contar("auditoria_admin")).isEqualTo(1);
    }
}

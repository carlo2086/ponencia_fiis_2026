package pe.edu.unas.fiis.inscripciones.application;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import pe.edu.unas.fiis.inscripciones.application.error.ActividadInexistente;
import pe.edu.unas.fiis.inscripciones.application.error.CuentaExistente;
import pe.edu.unas.fiis.inscripciones.application.error.VersionDesactualizada;
import pe.edu.unas.fiis.inscripciones.application.puerto.Auditoria;
import pe.edu.unas.fiis.inscripciones.application.puerto.Filtro;
import pe.edu.unas.fiis.inscripciones.application.puerto.Inscripciones;
import pe.edu.unas.fiis.inscripciones.application.puerto.Participantes;
import pe.edu.unas.fiis.inscripciones.application.puerto.Pases;
import pe.edu.unas.fiis.inscripciones.application.puerto.Ponencias;
import pe.edu.unas.fiis.inscripciones.application.puerto.Talleres;
import pe.edu.unas.fiis.inscripciones.domain.Actor;
import pe.edu.unas.fiis.inscripciones.domain.Categoria;
import pe.edu.unas.fiis.inscripciones.domain.CuposMenoresQueInscritos;
import pe.edu.unas.fiis.inscripciones.domain.DatosPonencia;
import pe.edu.unas.fiis.inscripciones.domain.DatosTaller;
import pe.edu.unas.fiis.inscripciones.domain.Dinero;
import pe.edu.unas.fiis.inscripciones.domain.EstadoInscripcion;
import pe.edu.unas.fiis.inscripciones.domain.Participante;
import pe.edu.unas.fiis.inscripciones.domain.Ponencia;
import pe.edu.unas.fiis.inscripciones.domain.Taller;

/** Repositorios en memoria para probar los casos de uso sin base de datos ni Spring. */
final class Memoria {
    private Memoria() {}

    static final class ParticipantesMem implements Participantes {
        final Set<String> dnis = new HashSet<>();
        final Set<String> correos = new HashSet<>();
        long siguiente = 1;
        final List<Participante> guardados = new ArrayList<>();

        @Override
        public long insertar(Participante p) {
            if (!dnis.add(p.dni().valor()) || !correos.add(p.correo().valor())) throw new CuentaExistente();
            guardados.add(p);
            return siguiente++;
        }
    }

    static final class PasesMem implements Pases {
        @Override
        public Map<Categoria, Dinero> vigentes() {
            return Map.of(Categoria.ESTUDIANTE, Dinero.de(new java.math.BigDecimal("20.00")),
                    Categoria.PUBLICO_GENERAL, Dinero.de(new java.math.BigDecimal("30.00")));
        }
    }

    static final class InscripcionesMem implements Inscripciones {
        record Fila(long participante, Long taller, Dinero monto, EstadoInscripcion estado) {}

        final List<Fila> filas = new ArrayList<>();

        @Override
        public long crear(long participanteId, Long tallerId, Dinero monto, EstadoInscripcion estado) {
            filas.add(new Fila(participanteId, tallerId, monto, estado));
            return filas.size();
        }
    }

    static final class TalleresMem implements Talleres {
        final Map<Long, Taller> datos = new TreeMap<>();
        long siguiente = 1;

        Taller sembrar(int cupos, int ocupados, boolean activo) {
            var t = new Taller(siguiente, "Taller " + siguiente, "Instructor", java.time.LocalDate.parse("2026-12-01"),
                    cupos, ocupados, Dinero.de(new java.math.BigDecimal("30.00")),
                    Dinero.de(new java.math.BigDecimal("40.00")), activo, 0);
            datos.put(siguiente++, t);
            return t;
        }

        @Override public Optional<Taller> buscar(long id) { return Optional.ofNullable(datos.get(id)); }

        @Override
        public List<Taller> listarActivosConDisponibilidad() {
            return datos.values().stream().filter(Taller::activo).toList();
        }

        @Override
        public List<Taller> listarTodos(Filtro f) {
            return datos.values().stream().filter(t -> f.activo() == null || t.activo() == f.activo())
                    .sorted(Comparator.comparing(Taller::id)).toList();
        }

        @Override
        public Taller crear(DatosTaller n) {
            var t = new Taller(siguiente, n.titulo(), n.instructores(), n.fecha(), n.cupos(), 0,
                    n.precioEstudiante(), n.precioPublico(), true, 0);
            datos.put(siguiente++, t);
            return t;
        }

        @Override
        public synchronized Taller actualizar(long id, int version, DatosTaller e) {
            var actual = buscar(id).orElseThrow(ActividadInexistente::new);
            if (actual.version() != version) throw new VersionDesactualizada();
            if (e.cupos() < actual.ocupados()) throw new CuposMenoresQueInscritos(actual.ocupados());
            var nuevo = actual.conCambios(e);
            nuevo = new Taller(nuevo.id(), nuevo.titulo(), nuevo.instructores(), nuevo.fecha(), nuevo.cupos(),
                    nuevo.ocupados(), nuevo.precioEstudiante(), nuevo.precioPublico(), nuevo.activo(), version + 1);
            datos.put(id, nuevo);
            return nuevo;
        }

        @Override
        public Taller cambiarEstado(long id, boolean activo, Integer version) {
            var actual = buscar(id).orElseThrow(ActividadInexistente::new);
            if (version != null && actual.version() != version) throw new VersionDesactualizada();
            var base = activo ? actual.reactivado() : actual.desactivado();
            var nuevo = new Taller(base.id(), base.titulo(), base.instructores(), base.fecha(), base.cupos(),
                    base.ocupados(), base.precioEstudiante(), base.precioPublico(), base.activo(), actual.version() + 1);
            datos.put(id, nuevo);
            return nuevo;
        }

        @Override
        public synchronized boolean reservarCupo(long id) {
            var t = datos.get(id);
            if (t == null || !t.admiteReservas()) return false;
            datos.put(id, new Taller(t.id(), t.titulo(), t.instructores(), t.fecha(), t.cupos(), t.ocupados() + 1,
                    t.precioEstudiante(), t.precioPublico(), t.activo(), t.version()));
            return true;
        }
    }

    static final class PonenciasMem implements Ponencias {
        final Map<Long, Ponencia> datos = new HashMap<>();
        long siguiente = 1;

        @Override public Optional<Ponencia> buscar(long id) { return Optional.ofNullable(datos.get(id)); }
        @Override public List<Ponencia> listarActivas() { return datos.values().stream().filter(Ponencia::activo).toList(); }

        @Override
        public List<Ponencia> listarTodas(Filtro f) {
            return datos.values().stream().filter(p -> f.activo() == null || p.activo() == f.activo()).toList();
        }

        @Override
        public Ponencia crear(DatosPonencia n) {
            var p = new Ponencia(siguiente, n.titulo(), n.expositor(), n.fecha(), true, 0);
            datos.put(siguiente++, p);
            return p;
        }

        @Override
        public Ponencia actualizar(long id, int version, DatosPonencia e) {
            var a = buscar(id).orElseThrow(ActividadInexistente::new);
            if (a.version() != version) throw new VersionDesactualizada();
            var n = new Ponencia(id, e.titulo(), e.expositor(), e.fecha(), a.activo(), version + 1);
            datos.put(id, n);
            return n;
        }

        @Override
        public Ponencia cambiarEstado(long id, boolean activo, Integer version) {
            var a = buscar(id).orElseThrow(ActividadInexistente::new);
            if (version != null && a.version() != version) throw new VersionDesactualizada();
            var n = new Ponencia(id, a.titulo(), a.expositor(), a.fecha(), activo, a.version() + 1);
            datos.put(id, n);
            return n;
        }
    }

    static final class AuditoriaMem implements Auditoria {
        record Registro(Actor actor, Accion accion, Entidad entidad, long id, Map<String, Object> antes,
                        Map<String, Object> despues) {}

        final List<Registro> registros = new ArrayList<>();

        @Override
        public void registrar(Actor actor, Accion accion, Entidad entidad, long entidadId,
                              Map<String, Object> antes, Map<String, Object> despues) {
            registros.add(new Registro(actor, accion, entidad, entidadId, antes, despues));
        }
    }
}

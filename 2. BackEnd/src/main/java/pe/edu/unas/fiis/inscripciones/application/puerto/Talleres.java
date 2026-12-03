package pe.edu.unas.fiis.inscripciones.application.puerto;

import java.util.List;
import java.util.Optional;
import pe.edu.unas.fiis.inscripciones.domain.DatosTaller;
import pe.edu.unas.fiis.inscripciones.domain.Taller;

public interface Talleres {
    Optional<Taller> buscar(long id);

    /** Catálogo público: solo talleres activos. */
    List<Taller> listarActivosConDisponibilidad();

    /** Gestión: activos e inactivos. */
    List<Taller> listarTodos(Filtro filtro);

    Taller crear(DatosTaller nuevo);

    /** UPDATE … WHERE version AND ocupados <= cupos. @throws VersionDesactualizada, CuposMenoresQueInscritos, ActividadInexistente */
    Taller actualizar(long id, int version, DatosTaller cambios);

    /** Idempotente. {@code version} es opcional. @throws ActividadInexistente, VersionDesactualizada */
    Taller cambiarEstado(long id, boolean activo, Integer version);

    /** UPDATE … WHERE activo AND ocupados < cupos RETURNING id. */
    boolean reservarCupo(long id);
}

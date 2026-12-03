package pe.edu.unas.fiis.inscripciones.application.puerto;

import java.util.List;
import java.util.Optional;
import pe.edu.unas.fiis.inscripciones.domain.DatosPonencia;
import pe.edu.unas.fiis.inscripciones.domain.Ponencia;

public interface Ponencias {
    Optional<Ponencia> buscar(long id);

    List<Ponencia> listarActivas();

    List<Ponencia> listarTodas(Filtro filtro);

    Ponencia crear(DatosPonencia nueva);

    Ponencia actualizar(long id, int version, DatosPonencia cambios);

    Ponencia cambiarEstado(long id, boolean activo, Integer version);
}

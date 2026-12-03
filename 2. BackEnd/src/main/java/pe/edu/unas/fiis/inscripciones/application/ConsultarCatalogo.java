package pe.edu.unas.fiis.inscripciones.application;

import java.util.List;
import java.util.Map;
import pe.edu.unas.fiis.inscripciones.application.puerto.Pases;
import pe.edu.unas.fiis.inscripciones.application.puerto.Ponencias;
import pe.edu.unas.fiis.inscripciones.application.puerto.Talleres;
import pe.edu.unas.fiis.inscripciones.domain.Categoria;
import pe.edu.unas.fiis.inscripciones.domain.Dinero;
import pe.edu.unas.fiis.inscripciones.domain.Ponencia;
import pe.edu.unas.fiis.inscripciones.domain.Taller;

public class ConsultarCatalogo {

    public record Catalogo(Map<Categoria, Dinero> pase, List<Ponencia> ponencias, List<Taller> talleres) {}

    private final Pases pases;
    private final Ponencias ponencias;
    private final Talleres talleres;

    public ConsultarCatalogo(Pases pases, Ponencias ponencias, Talleres talleres) {
        this.pases = pases;
        this.ponencias = ponencias;
        this.talleres = talleres;
    }

    /** Solo actividades activas. */
    public Catalogo ejecutar() {
        return new Catalogo(pases.vigentes(), ponencias.listarActivas(), talleres.listarActivosConDisponibilidad());
    }
}

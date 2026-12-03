package pe.edu.unas.fiis.inscripciones.application.puerto;

import java.util.Map;
import pe.edu.unas.fiis.inscripciones.domain.Categoria;
import pe.edu.unas.fiis.inscripciones.domain.Dinero;

public interface Pases {
    Map<Categoria, Dinero> vigentes();
}

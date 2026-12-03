package pe.edu.unas.fiis.inscripciones.infrastructure.web.publico;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.unas.fiis.inscripciones.application.ConsultarCatalogo;
import pe.edu.unas.fiis.inscripciones.infrastructure.web.dto.CatalogoDto;

@RestController
public class CatalogoController {
    private final ConsultarCatalogo consultar;

    public CatalogoController(ConsultarCatalogo consultar) {
        this.consultar = consultar;
    }

    @GetMapping("/api/catalogo")
    public CatalogoDto catalogo() {
        return CatalogoDto.de(consultar.ejecutar());
    }
}

package pe.edu.unas.fiis.inscripciones.infrastructure.persistence;

import java.util.EnumMap;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import pe.edu.unas.fiis.inscripciones.application.puerto.Pases;
import pe.edu.unas.fiis.inscripciones.domain.Categoria;
import pe.edu.unas.fiis.inscripciones.domain.Dinero;

public class PasesJdbc implements Pases {
    private final JdbcClient jdbc;

    public PasesJdbc(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Map<Categoria, Dinero> vigentes() {
        Map<Categoria, Dinero> mapa = new EnumMap<>(Categoria.class);
        jdbc.sql("SELECT categoria, precio FROM pase")
                .query((rs, n) -> {
                    mapa.put(Categoria.valueOf(rs.getString("categoria")), Dinero.de(rs.getBigDecimal("precio")));
                    return null;
                }).list();
        return mapa;
    }
}

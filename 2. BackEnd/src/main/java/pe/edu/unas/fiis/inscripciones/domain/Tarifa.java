package pe.edu.unas.fiis.inscripciones.domain;

import java.util.Map;

/** Calcula el monto en el servidor: pase + taller (si lo hay), según la categoría. */
public final class Tarifa {
    private final Map<Categoria, Dinero> pases;

    public Tarifa(Map<Categoria, Dinero> pases) {
        this.pases = Map.copyOf(pases);
    }

    public Dinero calcular(Categoria categoria, Taller tallerOpcional) {
        Dinero pase = pases.get(categoria);
        if (pase == null) throw new IllegalStateException("Pase sin precio configurado");
        return tallerOpcional == null ? pase : pase.mas(tallerOpcional.precioPara(categoria));
    }
}

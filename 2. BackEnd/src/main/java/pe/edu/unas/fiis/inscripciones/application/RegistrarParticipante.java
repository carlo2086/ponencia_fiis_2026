package pe.edu.unas.fiis.inscripciones.application;

import pe.edu.unas.fiis.inscripciones.application.error.SinCupos;
import pe.edu.unas.fiis.inscripciones.application.error.TallerInactivo;
import pe.edu.unas.fiis.inscripciones.application.error.TallerInexistente;
import pe.edu.unas.fiis.inscripciones.application.puerto.Inscripciones;
import pe.edu.unas.fiis.inscripciones.application.puerto.Participantes;
import pe.edu.unas.fiis.inscripciones.application.puerto.Pases;
import pe.edu.unas.fiis.inscripciones.application.puerto.Talleres;
import pe.edu.unas.fiis.inscripciones.domain.Categoria;
import pe.edu.unas.fiis.inscripciones.domain.CorreoNormalizado;
import pe.edu.unas.fiis.inscripciones.domain.Dinero;
import pe.edu.unas.fiis.inscripciones.domain.Dni;
import pe.edu.unas.fiis.inscripciones.domain.EstadoInscripcion;
import pe.edu.unas.fiis.inscripciones.domain.Nombres;
import pe.edu.unas.fiis.inscripciones.domain.Participante;
import pe.edu.unas.fiis.inscripciones.domain.Tarifa;
import pe.edu.unas.fiis.inscripciones.domain.DatosInvalidos;
import pe.edu.unas.fiis.inscripciones.domain.Taller;

/** Una sola transacción (la frontera la pone la configuración): cualquier fallo revierte todo. */
public class RegistrarParticipante {

    public record Comando(String dni, String nombres, String correo, String categoria,
                          String codigoUniversitario, Long tallerId) {}

    public record Resultado(long inscripcionId, Dinero monto, EstadoInscripcion estado) {}

    private final Participantes participantes;
    private final Talleres talleres;
    private final Inscripciones inscripciones;
    private final Pases pases;

    public RegistrarParticipante(Participantes participantes, Talleres talleres,
                                 Inscripciones inscripciones, Pases pases) {
        this.participantes = participantes;
        this.talleres = talleres;
        this.inscripciones = inscripciones;
        this.pases = pases;
    }

    public Resultado ejecutar(Comando c) {
        var errores = new DatosInvalidos.Acumulador();
        Dni dni = null;
        CorreoNormalizado correo = null;
        Categoria categoria = null;
        Nombres nombres = null;
        String codigo = null;
        try { dni = Dni.de(c.dni()); } catch (DatosInvalidos e) { copiar(errores, e); }
        try { nombres = Nombres.de(c.nombres()); } catch (DatosInvalidos e) { copiar(errores, e); }
        try { correo = CorreoNormalizado.de(c.correo()); } catch (DatosInvalidos e) { copiar(errores, e); }
        try { categoria = Categoria.de(c.categoria()); } catch (DatosInvalidos e) { copiar(errores, e); }
        if (categoria != null) {
            try { codigo = categoria.validarCodigo(c.codigoUniversitario()); } catch (DatosInvalidos e) { copiar(errores, e); }
        }
        errores.lanzarSiHayErrores();

        Taller taller = null;
        if (c.tallerId() != null) {
            taller = talleres.buscar(c.tallerId()).orElseThrow(TallerInexistente::new);
            if (!taller.activo()) throw new TallerInactivo();
        }
        // Precios vigentes ahora; nunca vienen del navegador.
        Dinero monto = new Tarifa(pases.vigentes()).calcular(categoria, taller);

        long pid = participantes.insertar(new Participante(dni, nombres, correo, categoria, codigo));
        if (taller != null && !talleres.reservarCupo(taller.id())) {
            // El UPDATE no devolvió fila: se distingue el motivo dentro de la misma transacción.
            throw talleres.buscar(taller.id())
                    .<RuntimeException>map(t -> t.activo() ? new SinCupos() : new TallerInactivo())
                    .orElseGet(TallerInexistente::new);
        }
        long iid = inscripciones.crear(pid, taller == null ? null : taller.id(), monto,
                EstadoInscripcion.PENDIENTE_DE_PAGO);
        return new Resultado(iid, monto, EstadoInscripcion.PENDIENTE_DE_PAGO);
    }

    private static void copiar(DatosInvalidos.Acumulador destino, DatosInvalidos e) {
        e.campos().forEach(x -> destino.agregar(x.campo(), x.motivo()));
    }
}

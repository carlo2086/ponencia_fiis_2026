package pe.edu.unas.fiis.inscripciones.infrastructure.security;

import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;

/**
 * Utilidad de línea de comandos: genera el hash Argon2id para ADMIN_INICIAL_HASH.
 * La contraseña se pasa como argumento y no se guarda en ningún archivo del repositorio.
 */
public final class GenerarHash {
    private GenerarHash() {}

    public static void main(String[] args) {
        if (args.length != 1 || args[0].isBlank()) {
            System.err.println("Uso: GenerarHash <contraseña>");
            System.exit(1);
        }
        System.out.println(Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8().encode(args[0]));
    }
}

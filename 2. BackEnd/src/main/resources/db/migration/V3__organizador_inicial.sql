-- El hash proviene de la variable de entorno ADMIN_INICIAL_HASH (placeholder de Flyway).
-- El repositorio no contiene ninguna contraseña.
INSERT INTO usuario_admin (usuario, hash_contrasena, rol)
VALUES ('${admin_usuario}', '${admin_hash}', 'ORGANIZADOR');

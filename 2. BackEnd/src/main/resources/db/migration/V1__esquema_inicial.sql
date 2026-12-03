CREATE TABLE conferencia (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titulo         varchar(200) NOT NULL CHECK (btrim(titulo) <> ''),
    expositor      varchar(200) NOT NULL CHECK (btrim(expositor) <> ''),
    fecha          date         NOT NULL,
    activo         boolean      NOT NULL DEFAULT true,
    version        integer      NOT NULL DEFAULT 0,
    creado_en      timestamptz  NOT NULL DEFAULT now(),
    actualizado_en timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE pase (
    categoria varchar(15)  PRIMARY KEY
              CHECK (categoria IN ('ESTUDIANTE', 'PUBLICO_GENERAL')),
    precio    numeric(6,2) NOT NULL CHECK (precio >= 0)
);

CREATE TABLE taller (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titulo            varchar(200) NOT NULL CHECK (btrim(titulo) <> ''),
    instructores      varchar(300) NOT NULL CHECK (btrim(instructores) <> ''),
    fecha             date         NOT NULL,
    cupos             integer      NOT NULL CHECK (cupos > 0),
    ocupados          integer      NOT NULL DEFAULT 0,
    precio_estudiante numeric(6,2) NOT NULL CHECK (precio_estudiante >= 0),
    precio_publico    numeric(6,2) NOT NULL CHECK (precio_publico >= 0),
    activo            boolean      NOT NULL DEFAULT true,
    version           integer      NOT NULL DEFAULT 0,
    creado_en         timestamptz  NOT NULL DEFAULT now(),
    actualizado_en    timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT ck_taller_cupos CHECK (ocupados BETWEEN 0 AND cupos)
);

CREATE TABLE participante (
    id                   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dni                  varchar(8)   NOT NULL CHECK (dni ~ '^[0-9]{8}$'),
    nombres              varchar(100) NOT NULL CHECK (btrim(nombres) <> ''),
    correo_normalizado   varchar(254) NOT NULL,
    categoria            varchar(15)  NOT NULL
                         CHECK (categoria IN ('ESTUDIANTE', 'PUBLICO_GENERAL')),
    codigo_universitario varchar(20),
    CONSTRAINT uq_participante_dni    UNIQUE (dni),
    CONSTRAINT uq_participante_correo UNIQUE (correo_normalizado),
    CONSTRAINT ck_codigo_estudiante
        CHECK ((categoria = 'ESTUDIANTE') = (codigo_universitario IS NOT NULL))
);

CREATE TABLE inscripcion (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    participante_id bigint       NOT NULL REFERENCES participante (id),
    taller_id       bigint       REFERENCES taller (id),
    monto           numeric(6,2) NOT NULL CHECK (monto >= 0),
    estado          varchar(20)  NOT NULL DEFAULT 'PENDIENTE_DE_PAGO'
                    CHECK (estado IN ('PENDIENTE_DE_PAGO', 'PAGADA', 'ANULADA')),
    creada_en       timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT uq_inscripcion_participante UNIQUE (participante_id)
);
CREATE INDEX ix_inscripcion_taller ON inscripcion (taller_id);

-- Gestión del catálogo
CREATE TABLE usuario_admin (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario           varchar(60)  NOT NULL,
    hash_contrasena   varchar(200) NOT NULL,          -- Argon2id; nunca texto plano
    rol               varchar(20)  NOT NULL DEFAULT 'ORGANIZADOR' CHECK (rol IN ('ORGANIZADOR')),
    activo            boolean      NOT NULL DEFAULT true,
    intentos_fallidos integer      NOT NULL DEFAULT 0,
    bloqueado_hasta   timestamptz,
    CONSTRAINT uq_usuario_admin UNIQUE (usuario)
);

CREATE TABLE auditoria_admin (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id  bigint      NOT NULL REFERENCES usuario_admin (id),
    accion      varchar(30) NOT NULL
                CHECK (accion IN ('CREAR', 'EDITAR', 'DESACTIVAR', 'REACTIVAR')),
    entidad     varchar(20) NOT NULL CHECK (entidad IN ('TALLER', 'PONENCIA')),
    entidad_id  bigint      NOT NULL,
    antes       jsonb,                                  -- solo campos de la actividad
    despues     jsonb,
    ocurrio_en  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ix_auditoria_entidad ON auditoria_admin (entidad, entidad_id, ocurrio_en);

-- Permisos del usuario de la aplicación (mínimo privilegio) para ambientes de ensayo/producción.
-- El secreto NO va en el repositorio. En local se usa el usuario del .env.
-- CREATE ROLE app_inscripciones LOGIN PASSWORD :'secreto';
-- GRANT SELECT, INSERT, UPDATE ON taller, conferencia TO app_inscripciones;   -- sin DELETE
-- GRANT SELECT ON pase TO app_inscripciones;
-- GRANT SELECT, INSERT ON participante, inscripcion TO app_inscripciones;
-- GRANT SELECT, UPDATE (intentos_fallidos, bloqueado_hasta) ON usuario_admin TO app_inscripciones;
-- GRANT SELECT, INSERT ON auditoria_admin TO app_inscripciones;               -- sin UPDATE ni DELETE
-- GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO app_inscripciones;

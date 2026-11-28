-- Bloque C: usuarios con rol, docentes, cursos, matrículas y calificaciones

CREATE TABLE usuario (
    id            BIGSERIAL   PRIMARY KEY,
    username      VARCHAR(50) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    rol           VARCHAR(20) NOT NULL,
    activo        BOOLEAN     NOT NULL DEFAULT TRUE,
    CONSTRAINT uk_usuario_username UNIQUE (username),
    CONSTRAINT ck_usuario_rol CHECK (rol IN ('ADMIN', 'DOCENTE', 'ESTUDIANTE'))
);

-- Un estudiante puede tener (o no) una cuenta para iniciar sesión.
ALTER TABLE estudiante
    ADD COLUMN usuario_id BIGINT,
    ADD CONSTRAINT uk_estudiante_usuario UNIQUE (usuario_id),
    ADD CONSTRAINT fk_estudiante_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuario (id) ON DELETE SET NULL;

CREATE TABLE docente (
    id         BIGSERIAL    PRIMARY KEY,
    nombres    VARCHAR(100) NOT NULL,
    apellidos  VARCHAR(100) NOT NULL,
    email      VARCHAR(150) NOT NULL,
    usuario_id BIGINT,
    CONSTRAINT uk_docente_email UNIQUE (email),
    CONSTRAINT uk_docente_usuario UNIQUE (usuario_id),
    CONSTRAINT fk_docente_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuario (id) ON DELETE SET NULL
);

-- Un docente imparte varios cursos; un curso tiene a lo sumo un docente.
CREATE TABLE curso (
    id         BIGSERIAL    PRIMARY KEY,
    nombre     VARCHAR(120) NOT NULL,
    docente_id BIGINT,
    CONSTRAINT uk_curso_nombre UNIQUE (nombre),
    CONSTRAINT fk_curso_docente FOREIGN KEY (docente_id)
        REFERENCES docente (id) ON DELETE SET NULL
);

-- Relación N:M entre estudiante y curso.
CREATE TABLE matricula (
    id            BIGSERIAL PRIMARY KEY,
    estudiante_id BIGINT    NOT NULL,
    curso_id      BIGINT    NOT NULL,
    CONSTRAINT uk_matricula UNIQUE (estudiante_id, curso_id),
    CONSTRAINT fk_matricula_estudiante FOREIGN KEY (estudiante_id)
        REFERENCES estudiante (id) ON DELETE CASCADE,
    CONSTRAINT fk_matricula_curso FOREIGN KEY (curso_id)
        REFERENCES curso (id) ON DELETE CASCADE
);

-- Notas en escala vigesimal (0 a 20); una por evaluación y matrícula.
CREATE TABLE calificacion (
    id            BIGSERIAL    PRIMARY KEY,
    matricula_id  BIGINT       NOT NULL,
    evaluacion    VARCHAR(50)  NOT NULL,
    nota          NUMERIC(4,2) NOT NULL,
    registrada_en TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_calificacion UNIQUE (matricula_id, evaluacion),
    CONSTRAINT ck_calificacion_nota CHECK (nota BETWEEN 0 AND 20),
    CONSTRAINT fk_calificacion_matricula FOREIGN KEY (matricula_id)
        REFERENCES matricula (id) ON DELETE CASCADE
);

CREATE INDEX ix_curso_docente ON curso (docente_id);
CREATE INDEX ix_matricula_curso ON matricula (curso_id);

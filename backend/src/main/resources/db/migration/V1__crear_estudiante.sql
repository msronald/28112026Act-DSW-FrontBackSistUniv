-- Bloque A: entidad Estudiante
CREATE TABLE estudiante (
    id        BIGSERIAL    PRIMARY KEY,
    nombres   VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    email     VARCHAR(150) NOT NULL,
    CONSTRAINT uk_estudiante_email UNIQUE (email)
);

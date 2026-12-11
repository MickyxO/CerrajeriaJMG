-- =============================================================================
-- Crea el rol de aplicación "pos_app" para Cerrajería JMG POS (idempotente).
--
-- CÓMO EJECUTARLO (como superusuario, conectado A LA BASE cerrajeria_prod):
--   psql -U postgres -h localhost -d cerrajeria_prod -f crear_rol_pos_app.sql
--
-- ANTES DE EJECUTAR: reemplaza 'CAMBIAR_ESTA_CLAVE' por una contraseña real y
-- larga (aparece una sola vez, en el bloque 1). Puede ejecutarse de nuevo sin
-- romper nada; volver a ejecutarlo también actualiza la contraseña.
--
-- DECISIÓN DE DISEÑO (dueño de las tablas):
-- Al arrancar, la app ejecuta ALTER TABLE ... ADD COLUMN IF NOT EXISTS,
-- CREATE TABLE IF NOT EXISTS sesiones y CREATE UNIQUE INDEX IF NOT EXISTS
-- (config/db.js). PostgreSQL exige ser DUEÑO de la tabla para esos comandos.
-- Por eso pos_app se vuelve dueño de las tablas, secuencias y vistas del
-- schema public (bloque 4). No se usa REASSIGN OWNED porque tomaría también
-- objetos fuera de esta base y de public. pos_app sigue SIN ser superusuario:
-- no puede crear roles ni bases, ni leer otras bases del servidor.
-- =============================================================================

-- 1) Rol (LOGIN, sin privilegios de administración) ---------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pos_app') THEN
    CREATE ROLE pos_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION
      PASSWORD 'CAMBIAR_ESTA_CLAVE';
  ELSE
    ALTER ROLE pos_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION
      PASSWORD 'CAMBIAR_ESTA_CLAVE';
  END IF;
END
$$;

-- 2) Conexión a la base y uso del schema --------------------------------------
DO $$
BEGIN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO pos_app', current_database());
END
$$;

GRANT USAGE, CREATE ON SCHEMA public TO pos_app;

-- 3) Permisos sobre objetos existentes ----------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO pos_app;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO pos_app;

-- 4) pos_app como dueño de tablas, secuencias y vistas de public --------------
-- (necesario para los ALTER TABLE / CREATE INDEX del arranque; ver nota arriba)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I OWNER TO pos_app', r.tablename);
  END LOOP;

  FOR r IN SELECT sequencename FROM pg_sequences WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER SEQUENCE public.%I OWNER TO pos_app', r.sequencename);
  END LOOP;

  FOR r IN SELECT viewname FROM pg_views WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER VIEW public.%I OWNER TO pos_app', r.viewname);
  END LOOP;
END
$$;

-- 5) Objetos futuros creados por postgres también quedan accesibles -----------
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO pos_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO pos_app;
-- (Las tablas que cree la propia app como pos_app ya le pertenecen.)

-- 6) Verificación rápida (opcional) --------------------------------------------
-- SELECT rolname, rolsuper, rolcreatedb, rolcreaterole FROM pg_roles WHERE rolname = 'pos_app';
-- SELECT tablename, tableowner FROM pg_tables WHERE schemaname = 'public';

-- 7) CAMBIAR LA CONTRASEÑA DEL SUPERUSUARIO postgres (descomenta y ajusta) -----
-- Hazlo DESPUÉS de actualizar config.env con el usuario pos_app, para no
-- quedarte sin acceso. La clave actual "root" es pública.
-- ALTER ROLE postgres PASSWORD 'NUEVA_CLAVE_FUERTE_PARA_POSTGRES';

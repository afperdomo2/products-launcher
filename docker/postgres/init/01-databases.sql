-- Bases lógicas y usuarios por microservicio (solo desarrollo local).
-- Se ejecuta únicamente al inicializar un volumen vacío de PostgreSQL.
-- CREATEDB se otorga en dev para que `prisma migrate dev` pueda crear la shadow database.
CREATE ROLE orders_app LOGIN CREATEDB PASSWORD '123456';
CREATE ROLE products_app LOGIN CREATEDB PASSWORD '123456';
CREATE ROLE auth_app LOGIN CREATEDB PASSWORD '123456';

CREATE DATABASE orders_db OWNER orders_app;
CREATE DATABASE products_db OWNER products_app;
CREATE DATABASE auth_db OWNER auth_app;

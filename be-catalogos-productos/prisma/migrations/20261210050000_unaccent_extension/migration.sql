-- Búsqueda de productos sin tildes («azucar» encuentra «Azúcar»). Extensión de confianza de
-- PostgreSQL: la crea el dueño de la base sin superusuario.
CREATE EXTENSION IF NOT EXISTS unaccent;

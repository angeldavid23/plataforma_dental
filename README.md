# Clínica Dental

Expedientes, odontogramas, tratamientos y abonos para una clínica dental.

- **App:** https://plataforma-dental.vercel.app (requiere cuenta)
- **Demo con pacientes inventados:** https://plataforma-dental.vercel.app/demo

## Tecnología

React 19, TypeScript, Vite, Tailwind CSS 4, Konva para el dibujo del odontograma y Supabase (Postgres, autenticación y reglas de acceso por fila).

## Estructura

- `src/datos`: interfaz `FuenteDatos` con dos versiones, Supabase y demo en memoria.
- `src/acceso`: inicio de sesión, recuperación y cambio de contraseña.
- `src/paginas` y `src/componentes`: pantallas.
- `src/lib/reglas.ts`: cálculos de saldo, validaciones y lectura del odontograma.
- `supabase/seguridad.sql`: reglas de acceso de la base de datos.

## Desarrollo

```bash
npm install
npm run dev
npm test
```

Para publicar y entregar la app, sigue [docs/ENTREGA.md](docs/ENTREGA.md).

## Derechos

© 2026 Desarrolladora JUDA. Todos los derechos reservados.

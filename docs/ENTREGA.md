# Puesta en marcha y entrega

Sigue los pasos en este orden. Si ejecutas el paso 4 antes del 3, la app publicada dejará de mostrar datos.

## 1. Crear la cuenta del dentista

En Supabase, abre el proyecto y entra a **Authentication > Users > Add user > Create new user**.

- Usa el correo real del dentista.
- Pon una contraseña temporal de al menos 10 caracteres.
- Marca **Auto Confirm User**.

## 2. Ajustar Supabase

- **Authentication > Sign In / Providers:** desactiva **Allow new users to sign up**.
- **Authentication > URL Configuration:** en **Site URL** escribe `https://plataforma-dental.vercel.app`.

## 3. Publicar la app nueva

Une la rama `login-y-rediseno` a `main`. Vercel publica el cambio solo. Entra con la cuenta del paso 1 y confirma que ves los pacientes.

## 4. Cerrar la base de datos

**Este paso es obligatorio:** la página con contraseña no protege los datos por sí sola.

1. Abre `supabase/seguridad.sql` y cambia `CORREO_DEL_DENTISTA` por el correo del paso 1.
2. Pégalo en **SQL Editor** y ejecútalo.
3. En la tabla de resultados, todas las filas deben decir `protegida = true` y `visitantes_pueden_leer = false`.

## 5. Activar la verificación antibots

La app bloquea el acceso 15 minutos después de 3 intentos fallidos en un navegador. Un bot puede saltarse la página
y probar contraseñas directo en Supabase; esta verificación lo impide. Es gratis.

1. En Cloudflare, abre **Turnstile > Add widget**, agrega el dominio `plataforma-dental.vercel.app` y copia las dos claves.
2. En Vercel, **Settings > Environment Variables**, crea `VITE_TURNSTILE_SITE_KEY` con la **Site Key** y vuelve a publicar.
3. Confirma que la verificación aparece en el inicio de sesión.
4. En Supabase, **Settings > Authentication > Bot and Abuse Protection**, activa **Enable CAPTCHA protection**, elige Turnstile y pega la **Secret Key**.

Respeta el orden: si activas Supabase antes de publicar la clave, nadie podrá entrar.

## 6. Comprobar

- Con la cuenta: se ven los pacientes, se guarda un cambio y al registrar un abono baja el saldo.
- En una ventana de incógnito: solo aparece el inicio de sesión, y la demo muestra pacientes inventados.

## 7. Entregar

Da al dentista el enlace, su correo y la contraseña temporal. Pídele que la cambie al entrar con **Cambiar contraseña**.

Para autorizar a otra persona, crea su usuario y ejecuta de nuevo el script con su correo.
Para quitarle el acceso, borra su usuario en **Authentication > Users**.

## Recuperación de contraseña por correo

El servicio de correo incluido en Supabase es solo para pruebas y normalmente no envía a direcciones ajenas a tu equipo.
Para que «¿Olvidaste tu contraseña?» le funcione al dentista, configura un servidor en **Authentication > Emails > SMTP Settings**.
Mientras tanto, puedes asignarle una contraseña nueva desde Supabase.

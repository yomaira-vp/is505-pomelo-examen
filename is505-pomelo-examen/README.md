# Pomelo · Control de proyectos y horas

Adaptación educativa de código abierto con interfaz web, API de Node.js y base de datos PostgreSQL de Supabase. Se conserva la licencia [MIT](LICENSE) del [proyecto original D-henrique/pomelo](https://github.com/D-henrique/pomelo/tree/4227817baa7d80aea788021852c1542aa0b5fbac).


## Aplicación

La versión de partida para el examen está en la rama examen. La aplicación incluye un formulario web, una API de Node.js 24 y el script de base de datos de la carpeta supabase/migrations. Usa un proyecto de Supabase propio y vacío. Las tablas están en el esquema pomelo.

La configuración del servidor requiere SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY, que pueden definirse en .env.local para la ejecución local. Usa la clave publicable y conserva las claves fuera de Git. Los scripts de npm test, build y start permiten probar, compilar y servir la aplicación. El puerto predeterminado es el 3000.

## Datos

GET y PUT en /api/workspace consultan y guardan datos a través de la API de Supabase. El servidor valida las reglas de cada aplicación y envía una clave de espacio derivada de una cookie aleatoria. PostgreSQL aplica el control de acceso por filas, verifica las relaciones entre tablas y usa una revisión para evitar sobrescrituras. Cada navegador conserva su propio espacio. Prueba el guardado y la lectura desde el mismo navegador y dirección.

Usa únicamente datos ficticios. La separación de las sesiones de demostración no sustituye la autenticación de usuarios de un servicio real.

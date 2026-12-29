# CautelaText

**Nuevo:** [CautelaText AI](https://bryanpdro-bit.github.io/CautelaText/ai/) — [instrucciones y extensión local](ai/README.md). Anonimiza correos, DNI y teléfonos etiquetados y términos propios; restauración opcional solo en memoria. La herramienta original no cambia.

**Comparte el texto. No tus secretos.**

CautelaText es una herramienta pequeña, gratuita y de código abierto que oculta posibles credenciales y datos personales antes de compartir texto en un foro, chat de IA, issue o informe técnico.

[**Abrir aplicación**](https://bryanpdro-bit.github.io/CautelaText/) · [English](README.md) · [Modelo de seguridad](SECURITY.md)

## Cómo utilizarla

1. Pega texto en la aplicación o abre un archivo local (hasta 1 MB y 250 000 unidades de código UTF-16).
2. Elige categorías: claves y tokens, autenticación, llaves privadas PEM, credenciales de configuración, correos o IPv4 (opcional).
3. Si necesitas ocultar nombres, dominios internos u otros identificadores, introdúcelos como términos exactos (hasta 20, de 200 unidades de código cada uno, sensibles a mayúsculas).
4. Analiza, inspecciona el resultado completo y confirma que lo revisaste para habilitar copiar o descargar.

El patrón `PASSWORD=ejemplo_ficticio` se convierte en `PASSWORD=[REDACTED:CREDENTIAL]`. Los resultados no incluyen un mapa para recuperar los valores.

## Sin internet

Descarga el archivo [index.html](https://github.com/bryanpdro-bit/CautelaText/blob/main/index.html) desde GitHub o clona el repositorio. Abre el archivo directamente con un navegador moderno. No requiere instalación, cuentas, claves API ni servicios externos. La aplicación no transmite el texto ni lo guarda mediante almacenamiento persistente. El hospedaje web sí puede recibir metadatos normales de la solicitud de página. El archivo local es preferible para material sensible.

## Límites importantes

Es una primera versión, sin auditoría independiente. Sus reglas son heurísticas: no garantizan detectar todo ni validan tokens. Pueden quedar secretos desconocidos, datos codificados, nombres, información de pago, IPv6 u otros datos personales. También puede ocultar contexto legítimo, especialmente cuando las asignaciones de configuración no tienen comillas. Una categoría desactivada puede coincidir con otra regla. Las coincidencias superpuestas se fusionan antes de contarlas.

No es un sistema de anonimización, cifrado o prevención de fugas. Revisa el texto incluso si no hay coincidencias. La aplicación no protege de extensiones maliciosas, acceso al portapapeles, un dispositivo comprometido o una página modificada por terceros. Vaciar los campos no equivale a borrar la memoria de forma segura. Si una credencial ya se filtró, revócala y rótala.

## Desarrollo y contribuciones

Node.js 22+ para desarrollar; ningún paquete de ejecución en el navegador.

```bash
npm run build
npm run check
npm test
```

La prueba de navegador opcional usa Playwright únicamente para desarrollo. Más detalles en [README.md](README.md).

Comparte ideas y ejemplos inventados, nunca registros privados ni credenciales reales. Consulta [CONTRIBUTING.md](CONTRIBUTING.md) y [SECURITY.md](SECURITY.md).

Licencia MIT.

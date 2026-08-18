# Glitch Player // Android

![Android](https://img.shields.io/badge/Android-9+_(API_24+)-3DDC84?style=flat-square&logo=android&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-119EFF?style=flat-square&logo=capacitor&logoColor=white)
![Licencia MIT](https://img.shields.io/badge/Licencia-MIT-9966CC?style=flat-square)

APK de [`music-yt-glitch-web`](https://github.com/LautaroSantiago/music-yt-glitch-web) empaquetado con [Capacitor](https://capacitorjs.com/): la misma app web (local + YouTube en una sola cola, estética glitch) corriendo dentro de un WebView nativo de Android, sin reescribir nada de la lógica.

`minSdkVersion` quedó en 24 (Android 7), así que Android 9 entra sin ningún ajuste.

## Qué cambia respecto a la versión web

Muy poco, a propósito — la idea era envolver la app tal cual, no reescribirla:

- **jsmediatags se empaquetó local** (`www/js/vendor/jsmediatags.min.js`) en vez de cargarse desde un CDN, así leer tags de archivos locales funciona incluso sin conexión.
- El resto (`css/`, `js/`, `index.html`) es una copia directa de la versión web.

Sigue teniendo las mismas limitaciones de plataforma que ya tenía la versión web (detalladas en su propio README): no hay escaneo automático de biblioteca, cada archivo/carpeta se elige a mano con el selector nativo de Android, y un tema local exportado en una lista necesita volver a seleccionarse al reimportarla.

Un detalle específico de Android: el botón "+ Carpeta" depende de que el WebView del sistema soporte selección de carpetas completas, algo que varía según qué tan actualizado esté el WebView del teléfono (se actualiza solo vía Play Store, independiente de la versión de Android). Si falla o no aparece la opción, "+ Archivos" con selección múltiple es la alternativa que funciona siempre.

## Cómo se compila el APK

No hace falta Android Studio ni el SDK instalado en tu máquina: un workflow de GitHub Actions (`.github/workflows/build-apk.yml`) compila el APK en cada push a `main`, usando Gradle sobre una VM de GitHub.

Después de pushear:

1. Ir a la pestaña **Actions** del repo.
2. Entrar al run más reciente de "Build APK".
3. Bajar el artifact `glitch-player-debug` — adentro está `app-debug.apk`.

También se puede disparar el build a mano sin pushear nada, desde la pestaña Actions con el botón "Run workflow", o por terminal:

```bash
gh workflow run build-apk.yml
```

## Instalar el APK en el teléfono

Es un build *debug* (firmado automáticamente por Gradle con una key de debug, no pensado para publicar en Play Store, sí para instalar directo):

1. Pasar `app-debug.apk` al teléfono (cable, Drive, lo que sea).
2. Al abrirlo, Android va a pedir habilitar **"Instalar apps desconocidas"** para el origen que estés usando (el explorador de archivos, Chrome, etc.) — se habilita una sola vez.
3. Instalar. Queda como cualquier otra app.

## Desarrollo local

```bash
npm install
# después de tocar algo en www/ (o en el proyecto web original):
npx cap sync android
```

Si en algún momento se consigue Android Studio o el SDK, `npx cap open android` abre el proyecto nativo para debuggear con más comodidad que solo mirando los logs de Actions.

## Estructura

```
glitch-player-android/
├── www/                    # copia de music-yt-glitch-web (+ jsmediatags empaquetado)
├── android/                # proyecto nativo generado por Capacitor
├── .github/workflows/
│   └── build-apk.yml        # compila el APK en cada push
├── capacitor.config.ts
└── package.json
```

## Licencia

Distribuido bajo licencia [MIT](LICENSE).

## Autor

**Lautaro Subeldia**
Estudiante de la Tecnicatura Universitaria en Programación — UTN, Facultad Regional Avellaneda (UTN FRA)

- GitHub: [github.com/LautaroSantiago](https://github.com/LautaroSantiago)
- LinkedIn: [linkedin.com/in/lautaro-subeldia](https://linkedin.com/in/lautaro-subeldia/)

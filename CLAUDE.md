# Pipeline de videos verticales (worker Windows)

## Reglas de arquitectura
- Backend Debian en la URL de `DEBIAN_URL` (en `.env`; por defecto `http://localhost:8000`):
  - `GET /api/estado`: lista ligera (sin `guion_json`).
  - `obtener_proyecto(id)`: proyecto completo (`cliente_debian.py`, con fallback `PATCH /api/proyectos/{id}` con `{}`).
  - `actualizar_proyecto(...)`: actualiza estado y logs. Debian asigna `etapa_error` solo cuando `estado="error"`.
- Estructura local: `./proyectos/{id}/` con `assets/`, `audio/` y `render/`.
- Estados: `pendiente -> guionado -> ilustrado -> locutado -> renderizado -> auditado` (y `error`).
- `03_audio.py` genera `escena_{numero:02d}.mp3`, `escena_{numero:02d}_words.json` y `manifiesto_audio.json`.
- **Nunca imprimir ni exponer valores de `.env`.**
- `--id N` en cualquier script procesa solo ese proyecto y **no cambia su estado en Debian**.
- **Ignorar `.obsidian/`:** es configuración local de Obsidian. No leerla ni listarla; no aporta contexto del proyecto.

## Reglas permanentes de producción de episodios
- **Aislamiento Creativo Total:** Cada episodio nuevo debe crear sus propios escenarios, personajes, paleta de colores y música desde cero; nunca reciclar visuales o audio de episodios anteriores.
- **Auto-Inspección Visual:** Antes de renderizar un MP4 completo, exportar 3 fotogramas clave (inicio, clímax y cierre) con `npx remotion still`, inspeccionarlos con la herramienta `Read` para verificar que no haya textos cortados ni capas superpuestas, corregir si es necesario y recién entonces renderizar el video final.
- **Masterización de Audio:** Mezclar siempre la música de fondo usando `sidechaincompress` en FFmpeg para que baje automáticamente cuando habla el narrador y suba en las pausas dramáticas.
- **Límite de Recursos:** Ejecutar Remotion siempre con `--concurrency=2 --gl=angle` y nunca cargar modelos locales pesados (PyTorch/Whisper).
- **Memoria del canal:** antes de diseñar cada escena, leer `proyectos/aprendizaje.md`; al terminar el episodio, actualizarlo con el feedback del usuario.
- **Cámara narrativa fluida:** mover la cámara suavemente hacia el objeto o la acción que menciona la voz en cada frase (alternando planos generales y primeros planos, con acercamiento lento en las pausas dramáticas). Nada de planos completamente estáticos.

## Regla de Puerta Cerrada (Quality Gate obligatorio)
- Ningún MP4 se considera terminado ni se entrega al usuario sin la boleta `APROBADO` del Juez (`auditor_calidad`), emitida sobre ese mismo archivo ya renderizado. Vale para cualquier video y nombre (`*_final.mp4`, `video_remotion.mp4`, etc.). Si el MP4 cambia, la boleta anterior deja de valer.
- El mensaje final al usuario incluye siempre la tabla de notas del Juez. Ninguna sesión de producción de video termina sin mostrarla.
- `05_auditoria.py` y el estado `auditado` no sustituyen al Juez.
- Todos los ejes deben tener 8/10 o más. Máximo 2 rondas de corrección por video, sin regenerar audio con ElevenLabs. Si tras ellas sigue `RECHAZADO`, no se entrega como terminado: se muestra la boleta y decide el usuario.
- Si el Juez no se puede ejecutar, el video queda como no entregado y se avisa. No se puede auto-aprobar.

## Navegación rápida (ahorro de tokens)
- No explorar ni buscar en `.obsidian/`, `node_modules/`, `audio/tomas/`, `render/`, ni en los episodios terminados (`proyectos/noches_blancas/`, `proyectos/nikola_tesla/`, `proyectos/bobby_fischer/`).
- Excepción: el episodio en curso sí usa sus rutas concretas (el Juez lee su MP4 en `render/`; `guionista` usa su caché `audio/tomas/`).

## Pipeline oficial de episodios: "Oficina de Producción" (4 agentes)
Obligatorio para todo video nuevo:
`cazador_tendencias` (Haiku) -> `guionista` (Haiku) -> `animador` (Sonnet) -> `auditor_calidad` / Juez (Sonnet), hasta `APROBADO`.
La sesión principal coordina el bucle y cuenta las rondas.
1. `cazador_tendencias`: tendencias, ganchos y 3 datos verificados -> ficha.
2. `guionista` + ElevenLabs: guion y voz, con perfiles de `proyectos/banco_voces.json`. Números escritos en letras.
3. `animador` + Auto-Inspección Visual + FFmpeg `sidechaincompress`.
4. `auditor_calidad` (Juez): puntúa cada MP4 según `proyectos/benchmark_competencia.md`. Si da RECHAZADO, sus correcciones vuelven tal cual al `animador` y se audita de nuevo (ver Regla de Puerta Cerrada).

Las subidas a YouTube son manuales (música nativa de Shorts y portadas): no instalar dependencias ni scripts de YouTube Data API.

**Agente de inteligencia competitiva (bajo demanda, fuera del pipeline):** `radar_virales` (Haiku). Busca canales outlier recientes con `yt-dlp` en modo metadatos (sin descargar video), extrae su fórmula de formato y actualiza los estándares dinámicos de `proyectos/benchmark_competencia.md`. Solo se ejecuta cuando el usuario lo pide; su reporte está en `proyectos/reporte_outliers.md`.

## Mapa de scripts
| Script | Transición | Qué hace |
|---|---|---|
| `cliente_debian.py` | - | Cliente HTTP del backend |
| `comun.py` | - | `.env`, ffmpeg/ffprobe y bucle común de etapa |
| `02_arte.py` | guionado -> ilustrado | ComfyUI (127.0.0.1:8188) -> Hugging Face (`HF_TOKEN`) -> Pollinations. No sobrescribe `assets/escena_XX.png/.jpg/.mp4` |
| `03_audio.py` | ilustrado -> locutado | Kokoro TTS (`KOKORO_VOICE`, por defecto `em_alex`) + tiempos por palabra con faster-whisper `small` |
| `probar_voces.py` | - | Muestras de voz en `modelos_tts/muestras/` |
| `preparar_props.py --id N` | - | Copia el proyecto a `remotion_studio/public/` y genera `props_proyecto_N.json` |
| `remotion_studio/` (`VideoExplainer`) | - | Video explainer opcional: `npx remotion render VideoExplainer ../proyectos/N/render/video_remotion.mp4 --props=props_proyecto_N.json`; música en `assets_globales/musica/` |
| `04_montaje.py` | locutado -> renderizado | `render/video_final.mp4` 1080x1920, 30 fps, H.264/AAC, subtítulos ASS; música opcional `assets_globales/musica.mp3` |
| `05_auditoria.py` | renderizado -> auditado | ffprobe y, si hay `GEMINI_API_KEY`, revisión con Gemini (`GEMINI_MODEL` opcional) |
| `orquestador.py` | todo | 02 -> 03 -> 04 -> 05 |

## Video `re4_intro` (explainer continuo, independiente de Debian)
1. `python proyectos/re4_intro/generar_audio.py` — guion dentro del script; Kokoro (0.94) + faster-whisper en CPU. Genera `audio/`, `remotion_studio/public/proyectos/re4_intro/narracion.wav` y `remotion_studio/props_re4_intro.json`.
2. Desde `remotion_studio/`: `npx remotion render RE4Intro ../proyectos/re4_intro/render/video_re4_intro.mp4 --props=props_re4_intro.json --codec=h264 --crf=18 --x264-preset=slow --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=192k --image-format=png`

Código en `remotion_studio/src/re4/` (todo vectorial, sin ComfyUI). La cámara y el personaje se sincronizan con los `id` de frase del guion (`marcas`).

## Video `re4_forastero` (voz clonada)
- `python proyectos/re4_forastero/generar_audio.py`: Chatterbox multilingüe en GPU (`es`, `exaggeration=0.6`, `cfg_weight=0.5`) con `proyectos/re4_intro/audio_reference/ref_completa.wav`, libera VRAM; faster-whisper en CPU. Pesos en la caché de Hugging Face (~3,2 GB).
- Render igual que `re4_intro`, con composición `RE4Forastero`, `props_re4_forastero.json` y salida `../proyectos/re4_forastero/render/video_re4_forastero.mp4`. Código en `remotion_studio/src/re4b/` (reutiliza `src/re4/`).

## Requisitos
Python 3.13 con `httpx`, `kokoro-onnx`, `faster-whisper` y `soundfile`; modelos en `modelos_tts/`; `ffmpeg`/`ffprobe` (con libass) en el PATH; Node para `remotion_studio/`.

## Mapa de Conocimiento (Obsidian)
Notas enlazadas para la Vista de Grafo:
- Tablero de episodios: [[TABLERO_VIDEOS]]
- Memoria del canal: [[aprendizaje]]
- Estándar de calidad: [[benchmark_competencia]]
- Radar de competencia: [[reporte_outliers]]
- Voces: [[banco_voces]]
- Fichas de tendencias: [[ficha]] (Galois en `proyectos/galois/`, Ramanujan en `proyectos/ramanujan/`)
- Guiones: [[guion]] (`proyectos/galois/guion.md`)
- Sub-agentes: [[cazador_tendencias]] · [[guionista]] · [[animador]] · [[auditor_calidad]] · [[radar_virales]]

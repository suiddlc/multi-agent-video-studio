# Ficha de tendencia: Srinivasa Ramanujan

Estado: investigación parcial. Las cifras de vistas de YouTube NO se pudieron obtener (ver "Limitaciones").

## Tema ganador
**Srinivasa Ramanujan** (matemático indio, 1887-1920): genio autodidacta, carta a Cambridge, enfermedad y muerte joven. Tiene arco dramático completo, personaje real intenso y dominio público.

Por qué gana: encaja con el pilar "genios/personajes intensos reales" y tiene biografía documentada con conflicto (pobreza y falta de formación formal, carta a G. H. Hardy, Cambridge, enfermedad, sanatorio). No está entre los temas ya hechos (Tesla, Noches Blancas, RE4).

**Limitación importante:** no pude verificar que sea tendencia. La elección se basa en encaje temático y en la solidez documental, no en métricas de viralidad.

## 3 temas candidatos
1. **Srinivasa Ramanujan** (elegido). Ventaja: arco biográfico completo y datos verificables. Riesgo: sin cifras de vistas del nicho.
2. **Ada Lovelace**. Ventaja: genio histórico con interés actual. Desventaja: el conflicto dramático es menor y no lo verifiqué en esta sesión.
3. **Edgar Allan Poe / "El corazón delator"**. Ventaja: pilar literario, dominio público, narrador intenso. Desventaja: la búsqueda no encontró un video en español de YouTube con vistas, así que no hay referencia de rendimiento.

## Videos analizados (YouTube)
| URL | Vistas | Fecha | ¿Leí la transcripción? |
|---|---|---|---|
| https://www.youtube.com/watch?v=LUDtPaU5lqI ("Meet These Real-Life Super Geniuses! (World's Smartest People Documentary)") | No obtenidas (la página no mostró vistas ni fecha) | No obtenida | Sí, 1028 segmentos (inglés), leí los primeros 75 s. Se usó para la fórmula de gancho, no para medir rendimiento. |
| Mi Historia Animada (canal, vidIQ 404; sin videos concretos) | No obtenidas | No obtenida | No, no tengo URLs de videos |
| Destripando la Historia, Infonimados, Memorias de Pez (canales mencionados en búsqueda) | No obtenidas | No obtenida | No, no tengo URLs de videos |

No pude acceder a la búsqueda de YouTube ni a la página de canal de vidIQ. No hay yt-dlp instalado, así que no hay ranking por vistas. No se inventaron cifras.

## Fórmula de gancho (de la transcripción leída)
- El video del punto anterior abre con 10 s de anuncio de una app de streaming ("download now", "free, no subscription"). Eso no es gancho narrativo; lo descarto como modelo.
- El contenido real empieza a los ~20 s: una **promesa de lista de casos** ("cinco personas, cinco talentos extraordinarios, vidas muy distintas") seguida de **etiquetas de personaje de 3-5 palabras** que cortan rápido (un tipo de perfil por personaje). Ritmo: un personaje cada ~4 s, con separadores musicales.
- Lectura: la fórmula es "promesa de número + ficha breve de cada protagonista". Para el canal conviene un solo personaje en profundidad, no una lista.

## Gancho de 3 segundos (propuesta, no copiada de nadie)
"Con mínima educación académica, un joven de la India escribió a Cambridge con fórmulas que nadie le había enseñado."
- Afirmación de partida verificada: "autodidacta con mínima educación académica" (Wikipedia en español). Lo demás es el encuadre.

## 3 datos verificados (Wikipedia)
1. **Nacimiento y muerte:** nació en Erode, Tamil Nadu, el 22 de diciembre de 1887, y murió en Kumbakonam el 26 de abril de 1920.
   - Artículo: https://es.wikipedia.org/wiki/Srinivasa_Ramanujan
2. **Royal Society:** fue nombrado miembro de la Royal Society en 1918, el segundo indio en conseguirlo (tras Ardaseer Cursetjee en 1841), a los 30 años (nacido en diciembre de 1887, elegido en 1918).
   - Artículo: https://es.wikipedia.org/wiki/Srinivasa_Ramanujan (el dato aparece también en https://en.wikipedia.org/wiki/Srinivasa_Ramanujan como "second Indian member")
3. **Enfermedad:** fue diagnosticado de tuberculosis y de una deficiencia vitamínica grave, y lo internaron en un sanatorio. Su apoyo en Cambridge incluyó a G. H. Hardy, profesor del Trinity College.
   - Artículo: https://es.wikipedia.org/wiki/Srinivasa_Ramanujan (también https://en.wikipedia.org/wiki/Srinivasa_Ramanujan)

## Afirmaciones dudosas o no verificadas (no usar como hecho sin fuente)
- **Anécdota del taxi con el número 1729** (Hardy lo cuenta como dato curioso de Ramanujan). No la verifiqué en esta sesión; es una anécdota muy repetida.
- **"Le dictaban fórmulas en sueños" / "la diosa Namagiri le revelaba las fórmulas"**: leyenda o atribución del propio Ramanujan. Presentarla como creencia de él, no como hecho.
- **"Nunca tuvo formación universitaria"**: matizable. Wikipedia dice "mínima educación académica"; no precisé qué estudios completó. Usar esa formulación.
- **Cifras de cartas o fechas exactas de la correspondencia con Hardy**: no las verifiqué; evitar números precisos.

## Voz recomendada
- Perfil: **relato_historico** (uso: "biografías y contexto histórico") de `proyectos/banco_voces.json`.
- voice_id: `EXAVITQu4vr4xnSDxMaL`; stability 0.50; similarity_boost 0.80; style 0.35.
- Alternativa para la sección de la enfermedad y el conflicto: **dramatico_intenso** (`pNInz6obpgDQGcFmaJgB`, style 0.70).
- No se llamó a ElevenLabs ni se leyó `.env`, como se pidió.

## Limitaciones
- Sin cifras de vistas de YouTube ni ranking del nicho: el buscador no devolvió videos de YouTube en español con métricas, y la página de búsqueda de YouTube no se renderizó.
- Solo una transcripción leída, y de un video en inglés que no es del nicho exacto (documental de superdotados). Su utilidad es estructural.
- Verificación de hechos: 3 datos con Wikipedia (es y en). Datos adicionales no verificados se marcan como dudosos.
- Fuentes de búsqueda consultadas: Mootion y Foro3D (animación en general), Woxter TechNews, vidIQ (404), TokyVideo (Mentes Geeks sobre Ramanujan, no animado).

---

## Medición con yt-dlp (2026-12-17) — sustituye a las limitaciones de arriba sobre vistas
"x canal" = vistas del video / mediana de los últimos 30 videos del canal. Búsqueda en videos largos; Shorts no medidos.

| Video | Tema | Subido | Vistas | x canal |
|---|---|---|---|---|
| https://youtu.be/OLap68BMNBQ (Mentes Excepcionales) | Galois | 2026-03-27 | 1.134.826 | 208 |
| https://youtu.be/cptv9X6OpvE (Mitos y Mentes) | Ramanujan | 2025-11-17 | 712.456 | 4,3 |
| https://youtu.be/jRiY0jGVDn8 (Universe Inside You) | Ramanujan | 2020-08-16 | 1.012.016 | 21 |
| https://youtu.be/HH9IHB9FbOE (Derivando) | Ramanujan | 2016-05-17 | 749.522 | 4,5 |
| https://youtu.be/bYCDVwyuVt4 (TikTak Draw) | Ada Lovelace | 2018-01-14 | 968.721 | 16 |
| https://youtu.be/rDyUHQ3DAQU (Policarpo) | Dostoievski | 2024-02-13 | 940.689 | 23 |

Fórmula de gancho de los dos mejores recientes: fecha exacta + lugar o remitente + un don nadie en una situación límite. Sin saludo ni presentación.

## Candidato recomendado tras medir: Évariste Galois
- Señal: la más fuerte y reciente, pero es un solo video.
- Gancho propuesto: "Tenía veinte años, un duelo al amanecer... y una sola noche para dejar escritas sus matemáticas."
- Datos (https://es.wikipedia.org/wiki/%C3%89variste_Galois): nació el 25-10-1811 y murió el 31-05-1832; perdió un duelo a pistola el 30-05-1832; el 29 escribió a su amigo Auguste Chevalier; pasó ocho meses en prisión.
- Dudoso: la causa del duelo no está clara; que creara toda su teoría esa noche es leyenda (no usar).
- Voz sugerida: dramatico_intenso.

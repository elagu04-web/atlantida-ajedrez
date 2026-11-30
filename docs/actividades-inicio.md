# Actividades y acceso online en Inicio

Pedido de Agustín, 30/11/2026: acceso fácil al torneo online en curso, actividades con fotografías sin niños, horarios desplegables y mapa de Épico.

`AccesoTorneoOnline` aparece debajo de la bienvenida. Consulta `torneos_online_portada`, disponible también para visitantes, y renueva cada minuto mientras la página está visible. Prioriza torneos en curso, después inscripciones abiertas; no anuncia como activos los finalizados o cancelados. Si falla la consulta, conserva un acceso genérico a la sala sin mostrar un estado anterior como vigente. La sala mantiene su autenticación y permisos.

La migración `20261130140837_torneos_online_portada_publica.sql` agrega una proyección pública limitada a tres convocatorias: ID del torneo, nombre, estado, ritmo, ronda actual y total, días de coordinación y cantidad de inscriptos. No publica organizador, cuentas, jugadores, chats, cruces ni jugadas. Envoltorio público SECURITY INVOKER y consulta privada SECURITY DEFINER con search_path vacío y permisos explícitos. Prueba PGlite `tests/torneos-online-portada.test.cjs`: invitados y cuentas, campos exactos, orden, límite, rondas actualizadas, eventos cerrados y acceso directo a tablas denegado.

`ActividadesClub` reemplaza la invitación compacta estática y la tarjeta aislada del jueves. Tiene cinco selectores con fotos, flechas de navegación y un desplegable nativo con todos los horarios. No rota automáticamente. Martes 18:30 torneo; jueves 18:30 estudio; sábados 18:30 ajedrez libre; martes y miércoles después de las 17:00 clases para niños y adolescentes; torneos online coordinados entre rivales. Las fotos existentes elegidas muestran Ale/Fonchi, adultos estudiando, Cristian y un primer plano de piezas. No hay fotografías de niños.

`lib/actividadesClub.ts` centraliza horarios, imágenes, vínculos y ubicación. Mapa de Google incrustado con carga diferida y enlace independiente a Maps. Dirección contrastada con [Turismo de Canelones](https://turismo.canelones.gub.uy/visita-canelones/que-hacer/restaurantes/epico-mercado-gastronomico-centro-comercial-0): Ciudad de Montevideo entre calles 1 y 11, Atlántida. Se comprobó que Google resuelve el centro comercial Épico, coordenadas -34.774135,-55.762091.

Revisión visual local en escritorio y 390 px: navegación de actividades, clases, desplegable con cinco horarios, mapa y enlace a Copa Revancha ronda 3. Sin desborde horizontal. El acceso lleva a la sala correcta y solicita sesión cuando corresponde. Se respetan las preferencias de movimiento reducido.

## Distribución compacta

Tras el comentario de Agustín sobre los espacios vacíos, se sustituyó la cuadrícula con el desafío ocupando varias filas por dos columnas independientes. La principal agrupa torneos, actividades y noticias; la lateral reúne el desafío (sólo con sesión), el reto del caballo y una invitación compacta al álbum. La altura del desafío ya no reparte espacio entre los bloques de la otra columna. Para visitantes la columna lateral acompaña el desplazamiento; en móvil todo vuelve al flujo de una columna.

Separación general reducida de 40/56 px a 24/32 px. Separación comprobada entre torneos y actividades: 30 px. Actividades adaptadas al ancho real de su columna con consultas de contenedor; controles de noticias simplificados a flechas y contador en Inicio. Se mantienen las noticias completas y las cinco actividades. Revisión local en 1280 y 390 px sin desborde ni errores de consola.

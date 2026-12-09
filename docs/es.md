# LinkNLink

Hubs LinkNLink: temperatura, humedad, movimiento y mando IR/RF, controlados en local.

## Instalación

En Gladys, abra **Integraciones** y luego la tienda de integraciones externas. Busque **LinkNLink**, pulse **Instalar** y espere a que arranque el contenedor.

## Configuración

Asigne una IP fija a cada hub en su router. En la pestaña **Configuración**, introduzca las direcciones IP de los hubs (separadas por comas) y el intervalo de actualización, guarde y pulse **Probar la conexión**. Inicie una búsqueda de dispositivos en Gladys para añadir los hubs.

## Uso

Cada hub se convierte en un dispositivo con temperatura, humedad y (si el hub tiene detector) movimiento. La integración funciona solo en su red local: no se necesita cuenta en la nube.

## Escenas y paneles

**Disparadores**: _Movimiento detectado_ y _Hub sin conexión_ (una vez por cambio, filtrables por hub).

**Acciones**: _Aprender un código IR/RF_ (apunte un mando al hub, el código se devuelve en hexadecimal), _Enviar un código IR/RF_ (hex o base64) y _Actualizar los sensores_.

**Widget**: _Hubs LinkNLink_ muestra temperatura, humedad y conexión de cada hub, con un botón de actualización.

## Límites

Las tramas de comunicación se implementan según la descripción pública de esta familia de hubs y aún no se han validado en todos los modelos: informe de cualquier problema con las líneas del registro.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-linknlink/issues).

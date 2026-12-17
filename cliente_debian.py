"""Cliente HTTP mínimo para el backend de la oficina virtual en Debian."""
import os

import httpx

URL_POR_DEFECTO = "http://localhost:8000"


class ErrorCliente(RuntimeError):
    """Error de red o de la API con un mensaje legible."""


class ClienteDebian:
    def __init__(self, base_url=None, timeout=20.0):
        self.base_url = (base_url or os.getenv("DEBIAN_URL", URL_POR_DEFECTO)).rstrip("/")
        self._cliente = httpx.Client(base_url=self.base_url, timeout=timeout, trust_env=False)

    def cerrar(self):
        self._cliente.close()

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.cerrar()

    def _solicitar(self, metodo, ruta, **kwargs):
        try:
            return self._cliente.request(metodo, ruta, **kwargs)
        except httpx.HTTPError as exc:
            raise ErrorCliente(f"Sin conexión con {self.base_url} ({metodo} {ruta}): {exc}") from exc

    @staticmethod
    def _json(respuesta):
        if respuesta.status_code >= 400:
            try:
                detalle = respuesta.json().get("detail", respuesta.text)
            except ValueError:
                detalle = respuesta.text
            raise ErrorCliente(
                f"{respuesta.request.method} {respuesta.request.url.path} -> "
                f"HTTP {respuesta.status_code}: {detalle}"
            )
        try:
            return respuesta.json()
        except ValueError as exc:
            raise ErrorCliente(f"Respuesta no JSON de {respuesta.request.url.path}") from exc

    def listar_proyectos(self, estado=None):
        """Lista los proyectos (resumen ligero, sin guion_json), filtrados por estado si se indica."""
        datos = self._json(self._solicitar("GET", "/api/estado"))
        proyectos = datos.get("proyectos", [])
        if estado is not None:
            proyectos = [p for p in proyectos if p.get("estado") == estado]
        return proyectos

    def obtener_proyecto(self, pid):
        """Devuelve el proyecto completo, incluido guion_json."""
        respuesta = self._solicitar("GET", f"/api/proyectos/{pid}")
        # shortcut: el backend actual no tiene GET /api/proyectos/{id} (405);
        # PATCH {} devuelve la fila completa sin escribir nada. Quitar al agregar el GET.
        if respuesta.status_code == 405:
            respuesta = self._solicitar("PATCH", f"/api/proyectos/{pid}", json={})
        return self._json(respuesta)

    def actualizar_proyecto(self, pid, estado=None, logs=None, guion_json=None, tarea_actual=None):
        """Actualiza campos del proyecto vía PATCH y devuelve la fila resultante."""
        cambios = {
            k: v
            for k, v in (
                ("estado", estado),
                ("logs", logs),
                ("guion_json", guion_json),
                ("tarea_actual", tarea_actual),
            )
            if v is not None
        }
        return self._json(self._solicitar("PATCH", f"/api/proyectos/{pid}", json=cambios))

import { apiRequest } from "./api";
import { prepararImagenParaSubir } from "../utils/imageUpload";

export const itemsService = {
  /** Backend: GET /getitems */
  getItems({ incluyeInactivos } = {}) {
    return apiRequest("/getitems", { params: { incluyeInactivos: incluyeInactivos ? 1 : undefined } });
  },

  /** Backend: GET /getitem/:id */
  getItemPorId(id, { incluyeInactivos } = {}) {
    return apiRequest(`/getitem/${id}`, { params: { incluyeInactivos: incluyeInactivos ? 1 : undefined } });
  },

  /** Backend: GET /getitems/categoria/:idCategoria */
  getItemsPorCategoria(idCategoria, { incluyeInactivos } = {}) {
    return apiRequest(`/getitems/categoria/${idCategoria}`, {
      params: { incluyeInactivos: incluyeInactivos ? 1 : undefined },
    });
  },

  /** Backend: GET /getitems/marca/:marca */
  getItemsPorMarca(marca, { incluyeInactivos } = {}) {
    return apiRequest(`/getitems/marca/${encodeURIComponent(marca)}`, {
      params: { incluyeInactivos: incluyeInactivos ? 1 : undefined },
    });
  },

  /** Backend: GET /getitems/clasificacion/:clasificacion */
  getItemsPorClasificacion(clasificacion, { incluyeInactivos } = {}) {
    return apiRequest(
      `/getitems/clasificacion/${encodeURIComponent(clasificacion)}`,
      { params: { incluyeInactivos: incluyeInactivos ? 1 : undefined } }
    );
  },

  /** Backend: GET /buscaritems?q=... */
  buscarItems(q, { incluyeInactivos } = {}) {
    return apiRequest("/buscaritems", {
      params: { q, incluyeInactivos: incluyeInactivos ? 1 : undefined },
    });
  },

  /** Backend: GET /pos/catalogo */
  getPosCatalogo({ q, idCategoria, incluyeItems, incluyeServicios, soloConStock, limit } = {}) {
    return apiRequest("/pos/catalogo", {
      params: {
        q,
        idCategoria,
        incluyeItems: incluyeItems === undefined ? undefined : (incluyeItems ? 1 : 0),
        incluyeServicios: incluyeServicios === undefined ? undefined : (incluyeServicios ? 1 : 0),
        soloConStock: soloConStock ? 1 : undefined,
        limit,
      },
    });
  },

  /** Backend: GET /items/verificar-nombre?nombre=...&excludeId=... */
  verificarNombre(nombre, { excludeId } = {}) {
    return apiRequest("/items/verificar-nombre", {
      params: { nombre, excludeId: excludeId || undefined },
    });
  },

  /** Backend: POST /postitem */
  crearItem(payload) {
    return apiRequest("/postitem", { method: "POST", body: payload });
  },

  /** Backend: PUT /putitem/:id */
  actualizarItem(id, payload) {
    return apiRequest(`/putitem/${id}`, { method: "PUT", body: payload });
  },

  /** Backend: DELETE /deleteitem/:id */
  eliminarItem(id) {
    return apiRequest(`/deleteitem/${id}`, { method: "DELETE" });
  },

  /** Backend: PUT /putitemimagen/:id (multipart/form-data) */
  async subirImagen(id, file) {
    const form = new FormData();
    form.append("imagen", await prepararImagenParaSubir(file));
    return apiRequest(`/putitemimagen/${id}`, { method: "PUT", body: form });
  },

  /** Backend: PUT /putitemimagenurl/:id (application/json) */
  subirImagenDesdeUrl(id, url) {
    return apiRequest(`/putitemimagenurl/${id}`, { method: "PUT", body: { url } });
  },

  /** Backend: DELETE /deleteitemimagen/:id */
  eliminarImagen(id) {
    return apiRequest(`/deleteitemimagen/${id}`, { method: "DELETE" });
  },

  /** Backend: GET /itemporcodigo/:codigo */
  getItemPorCodigo(codigo) {
    return apiRequest(`/itemporcodigo/${encodeURIComponent(String(codigo || "").trim())}`);
  },

  /** Backend: POST /generarcodigosbarras */
  generarCodigosBarras(payload) {
    return apiRequest("/generarcodigosbarras", { method: "POST", body: payload });
  },

  /** Backend: GET /itemcomponentes/:id */
  getComponentes(id) {
    return apiRequest(`/itemcomponentes/${encodeURIComponent(id)}`);
  },

  /** Backend: PUT /itemcomponentes/:id */
  guardarComponentes(id, componentes) {
    return apiRequest(`/itemcomponentes/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: { componentes },
    });
  },

  /** Backend: GET /itemcompatibilidad/:id */
  getCompatibilidad(id) {
    return apiRequest(`/itemcompatibilidad/${encodeURIComponent(id)}`);
  },

  /** Backend: PUT /itemcompatibilidad/:id */
  guardarCompatibilidad(id, compatibilidades) {
    return apiRequest(`/itemcompatibilidad/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: { compatibilidades },
    });
  },

  /** Backend: GET /vehiculos/marcas */
  getMarcasVehiculos() {
    return apiRequest("/vehiculos/marcas");
  },

  /** Backend: GET /vehiculos/modelos?marca=... */
  getModelosVehiculos(marca) {
    return apiRequest("/vehiculos/modelos", {
      params: { marca: marca || undefined },
    });
  },
};

import { useCallback, useEffect, useRef, useState } from "react";
import { comprasService } from "../../../services/compras.service";
import { MAX_CANTIDAD_COMPRA, obtenerMapaPendientesLocales } from "../utils/compras";

const INTERVALO_RECARGA_MS = 60_000;
const DEBOUNCE_CANTIDAD_MS = 500;
const DURACION_AVISO_MS = 8_000;
const DURACION_RESALTADO_MS = 2_000;

export function useCompras() {
  const [compras, setCompras] = useState([]);
  const [haCargado, setHaCargado] = useState(false);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [errorAccion, setErrorAccion] = useState("");
  const [ocupadosIds, setOcupadosIds] = useState(() => new Set());
  const [cantidadesLocales, setCantidadesLocales] = useState(() => ({}));
  const [resaltadoId, setResaltadoId] = useState(null);
  const [aviso, setAviso] = useState(null);

  const montadoRef = useRef(true);
  const haCargadoRef = useRef(false);
  const abortRef = useRef(null);
  const comprasRef = useRef([]);
  const colaAltasRef = useRef(Promise.resolve());
  const pendientesAltasRef = useRef(0);
  const necesitaRecargaTrasColaRef = useRef(false);
  const textosEnColaRef = useRef(new Set());
  const timerAvisoRef = useRef(null);
  const timerResaltadoRef = useRef(null);
  // Map<idCompra, { valorObjetivo, valorConfirmado, timerId, promesaEnCurso }>
  const pendientesCantidadRef = useRef(new Map());

  const limpiarTimerAviso = useCallback(() => {
    if (timerAvisoRef.current) {
      window.clearTimeout(timerAvisoRef.current);
      timerAvisoRef.current = null;
    }
  }, []);

  const limpiarTimerResaltado = useCallback(() => {
    if (timerResaltadoRef.current) {
      window.clearTimeout(timerResaltadoRef.current);
      timerResaltadoRef.current = null;
    }
  }, []);

  const mostrarAviso = useCallback(
    (nuevoAviso) => {
      limpiarTimerAviso();
      setAviso(nuevoAviso);
      timerAvisoRef.current = window.setTimeout(() => {
        if (montadoRef.current) {
          setAviso(null);
        }
      }, DURACION_AVISO_MS);
    },
    [limpiarTimerAviso]
  );

  const cerrarAviso = useCallback(() => {
    limpiarTimerAviso();
    setAviso(null);
  }, [limpiarTimerAviso]);

  const resaltarCompra = useCallback(
    (idCompra) => {
      if (!idCompra) return;
      limpiarTimerResaltado();
      setResaltadoId(idCompra);
      timerResaltadoRef.current = window.setTimeout(() => {
        if (montadoRef.current) {
          setResaltadoId(null);
        }
      }, DURACION_RESALTADO_MS);
    },
    [limpiarTimerResaltado]
  );

  const marcarOcupado = useCallback((id, activo) => {
    setOcupadosIds((prev) => {
      const next = new Set(prev);
      if (activo) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const cargar = useCallback(async ({ silencioso = false } = {}) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    if (!silencioso && !haCargadoRef.current) {
      setCargandoInicial(true);
    }

    try {
      const data = await comprasService.listar({ signal: controller.signal });
      if (controller.signal.aborted || abortRef.current !== controller || !montadoRef.current) {
        return;
      }
      const lista = Array.isArray(data?.compras) ? data.compras : [];
      comprasRef.current = lista;
      setCompras(lista);
      haCargadoRef.current = true;
      setHaCargado(true);
      setErrorCarga("");
    } catch (err) {
      if (
        err?.name === "AbortError" ||
        controller.signal.aborted ||
        abortRef.current !== controller ||
        !montadoRef.current
      ) {
        return;
      }
      setErrorCarga(err?.message || "No se pudo cargar la lista de compras.");
    } finally {
      if (!controller.signal.aborted && abortRef.current === controller && montadoRef.current) {
        setCargandoInicial(false);
      }
    }
  }, []);

  const recargar = useCallback(
    (opciones) => {
      const silencioso =
        opciones && typeof opciones.silencioso === "boolean"
          ? opciones.silencioso
          : haCargadoRef.current;
      return cargar({ silencioso });
    },
    [cargar]
  );

  const manejarErrorConflicto = useCallback(
    (err) => {
      if (err?.status === 409 || err?.status === 404) {
        setErrorAccion(err.message || "El registro cambió en otro equipo.");
        recargar({ silencioso: true });
        return true;
      }
      return false;
    },
    [recargar]
  );

  const limpiarCantidadLocal = useCallback((idCompra) => {
    setCantidadesLocales((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, idCompra)) return prev;
      const next = { ...prev };
      delete next[idCompra];
      return next;
    });
  }, []);

  const actualizarRegistroEnLista = useCallback((actualizado) => {
    if (!actualizado?.IdCompra) return;
    const siguiente = comprasRef.current.map((c) =>
      c.IdCompra === actualizado.IdCompra ? actualizado : c
    );
    comprasRef.current = siguiente;
    setCompras(siguiente);
  }, []);

  const ejecutarGuardadoCantidad = useCallback(
    async (idCompra) => {
      const entrada = pendientesCantidadRef.current.get(idCompra);
      if (!entrada) return { ok: true };

      if (entrada.timerId !== null) {
        window.clearTimeout(entrada.timerId);
        entrada.timerId = null;
      }

      if (entrada.promesaEnCurso) {
        const resultadoEnCurso = await entrada.promesaEnCurso;
        if (!resultadoEnCurso?.ok) {
          return resultadoEnCurso || { ok: false };
        }
        const despues = pendientesCantidadRef.current.get(idCompra);
        if (!despues || despues.valorObjetivo === despues.valorConfirmado) {
          if (despues) {
            pendientesCantidadRef.current.delete(idCompra);
            if (montadoRef.current) limpiarCantidadLocal(idCompra);
          }
          return resultadoEnCurso;
        }
        return ejecutarGuardadoCantidad(idCompra);
      }

      const valorEnviar = entrada.valorObjetivo;
      if (valorEnviar === entrada.valorConfirmado) {
        pendientesCantidadRef.current.delete(idCompra);
        if (montadoRef.current) limpiarCantidadLocal(idCompra);
        return { ok: true };
      }

      const promesa = (async () => {
        try {
          const actualizado = await comprasService.actualizar(idCompra, {
            cantidad: valorEnviar,
          });
          const actual = pendientesCantidadRef.current.get(idCompra);
          if (montadoRef.current) {
            actualizarRegistroEnLista(actualizado);
          }
          const siguePendienteOtroCambio = Boolean(
            actual && actual.valorObjetivo !== valorEnviar
          );
          if (actual) {
            actual.valorConfirmado = actualizado.Cantidad;
            if (!siguePendienteOtroCambio) {
              pendientesCantidadRef.current.delete(idCompra);
              if (montadoRef.current) limpiarCantidadLocal(idCompra);
            }
          }
          if (montadoRef.current) {
            if (!siguePendienteOtroCambio) {
              recargar({ silencioso: true });
            } else if (abortRef.current) {
              abortRef.current.abort();
              abortRef.current = null;
            }
          }
          return { ok: true, compra: actualizado };
        } catch (err) {
          const actualFallido = pendientesCantidadRef.current.get(idCompra);
          if (actualFallido && actualFallido.timerId !== null) {
            window.clearTimeout(actualFallido.timerId);
            actualFallido.timerId = null;
          }
          pendientesCantidadRef.current.delete(idCompra);
          if (montadoRef.current) {
            limpiarCantidadLocal(idCompra);
            if (!manejarErrorConflicto(err)) {
              setErrorAccion(err?.message || "No se pudo guardar la cantidad.");
            }
          }
          return { ok: false, error: err };
        } finally {
          const restante = pendientesCantidadRef.current.get(idCompra);
          if (restante && restante.promesaEnCurso === promesa) {
            restante.promesaEnCurso = null;
          }
        }
      })();

      entrada.promesaEnCurso = promesa;
      return await promesa;
    },
    [actualizarRegistroEnLista, limpiarCantidadLocal, manejarErrorConflicto, recargar]
  );

  const flushCantidad = useCallback(
    async (idCompra) => {
      const entrada = pendientesCantidadRef.current.get(idCompra);
      if (!entrada) return { ok: true };
      if (entrada.timerId !== null) {
        window.clearTimeout(entrada.timerId);
        entrada.timerId = null;
      }
      return ejecutarGuardadoCantidad(idCompra);
    },
    [ejecutarGuardadoCantidad]
  );

  const flushTodasCantidadesAlSalir = useCallback(() => {
    for (const [idCompra, entrada] of pendientesCantidadRef.current.entries()) {
      if (entrada.timerId !== null) {
        window.clearTimeout(entrada.timerId);
        entrada.timerId = null;
      }
      if (!entrada.promesaEnCurso && entrada.valorObjetivo !== entrada.valorConfirmado) {
        const valor = entrada.valorObjetivo;
        entrada.valorConfirmado = valor;
        comprasService.actualizar(idCompra, { cantidad: valor }).catch(() => {});
      }
    }
    pendientesCantidadRef.current.clear();
  }, []);

  const cambiarCantidad = useCallback(
    (compra, nuevaCantidadRaw) => {
      const idCompra = compra?.IdCompra;
      if (!idCompra) return;
      const clamped = Math.max(1, Math.min(MAX_CANTIDAD_COMPRA, Math.trunc(Number(nuevaCantidadRaw))));
      if (!Number.isFinite(clamped)) return;

      setErrorAccion("");
      setCantidadesLocales((prev) => ({ ...prev, [idCompra]: clamped }));

      let entrada = pendientesCantidadRef.current.get(idCompra);
      if (!entrada) {
        entrada = {
          valorObjetivo: clamped,
          valorConfirmado: Number(compra.Cantidad) || 1,
          timerId: null,
          promesaEnCurso: null,
        };
        pendientesCantidadRef.current.set(idCompra, entrada);
      } else {
        entrada.valorObjetivo = clamped;
      }

      if (entrada.timerId !== null) {
        window.clearTimeout(entrada.timerId);
      }

      entrada.timerId = window.setTimeout(() => {
        const actual = pendientesCantidadRef.current.get(idCompra);
        if (actual) {
          actual.timerId = null;
        }
        ejecutarGuardadoCantidad(idCompra);
      }, DEBOUNCE_CANTIDAD_MS);
    },
    [ejecutarGuardadoCantidad]
  );

  useEffect(() => {
    montadoRef.current = true;
    cargar({ silencioso: false });

    const intervalo = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        cargar({ silencioso: true });
      }
    }, INTERVALO_RECARGA_MS);

    const alCambiarVisibilidad = () => {
      if (document.visibilityState === "visible") {
        cargar({ silencioso: true });
      }
    };

    const alSalirPagina = () => {
      flushTodasCantidadesAlSalir();
    };

    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    window.addEventListener("pagehide", alSalirPagina);

    return () => {
      montadoRef.current = false;
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
      window.removeEventListener("pagehide", alSalirPagina);
      limpiarTimerAviso();
      limpiarTimerResaltado();
      flushTodasCantidadesAlSalir();
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
    };
  }, [cargar, limpiarTimerAviso, limpiarTimerResaltado, flushTodasCantidadesAlSalir]);

  const anotarCompra = useCallback(
    (payload, nombreReferencia) => {
      const esTexto = payload?.idItem == null;
      const claveTexto = esTexto
        ? String(payload?.descripcion ?? "").trim().toLowerCase()
        : null;

      if (claveTexto && textosEnColaRef.current.has(claveTexto)) {
        return Promise.resolve({ ok: false, duplicadoEnCurso: true });
      }
      if (claveTexto) {
        textosEnColaRef.current.add(claveTexto);
      }

      const filaEstabaVacia = pendientesAltasRef.current === 0;
      if (filaEstabaVacia && montadoRef.current) {
        setErrorAccion("");
      }

      pendientesAltasRef.current += 1;

      const tarea = colaAltasRef.current.then(async () => {
        try {
          if (!esTexto) {
            const mapaActual = obtenerMapaPendientesLocales(comprasRef.current);
            const existente = mapaActual.get(Number(payload.idItem));
            if (existente) {
              if (montadoRef.current) {
                resaltarCompra(existente.IdCompra);
              }
              return {
                ok: false,
                duplicado: true,
                idCompraExistente: existente.IdCompra,
                error: "Esa pieza ya está en la lista.",
              };
            }
          }

          const creado = await comprasService.crear(payload);
          if (!montadoRef.current) return { ok: true, compra: creado };

          const siguiente = [
            creado,
            ...comprasRef.current.filter((c) => c.IdCompra !== creado.IdCompra),
          ];
          comprasRef.current = siguiente;
          setCompras(siguiente);
          resaltarCompra(creado.IdCompra);
          mostrarAviso({
            tipo: "anotado",
            idCompra: creado.IdCompra,
            compra: creado,
            texto: `Se anotó ${creado.Nombre}`,
          });
          necesitaRecargaTrasColaRef.current = true;
          return { ok: true, compra: creado };
        } catch (err) {
          if (!montadoRef.current) return { ok: false, error: err?.message };
          if (err?.status === 409) {
            const idExistente = err?.data?.IdCompra ?? null;
            if (idExistente) {
              resaltarCompra(idExistente);
            }
            necesitaRecargaTrasColaRef.current = true;
            return {
              ok: false,
              duplicado: true,
              idCompraExistente: idExistente,
              error: err.message || "Esa pieza ya está en la lista.",
            };
          }
          const etiquetaNombre = String(
            nombreReferencia ?? payload?.descripcion ?? ""
          ).trim();
          const motivo = err?.message || "No se pudo anotar en la lista.";
          const mensaje = etiquetaNombre
            ? `No se anotó ${etiquetaNombre}: ${motivo}`
            : motivo;
          setErrorAccion(mensaje);
          return { ok: false, error: mensaje };
        } finally {
          if (claveTexto) {
            textosEnColaRef.current.delete(claveTexto);
          }
          pendientesAltasRef.current = Math.max(0, pendientesAltasRef.current - 1);
          if (
            pendientesAltasRef.current === 0 &&
            necesitaRecargaTrasColaRef.current &&
            montadoRef.current
          ) {
            necesitaRecargaTrasColaRef.current = false;
            recargar({ silencioso: true });
          }
        }
      });

      colaAltasRef.current = tarea.then(
        () => undefined,
        () => undefined
      );

      return tarea;
    },
    [mostrarAviso, recargar, resaltarCompra]
  );

  const editarDetalles = useCallback(
    async (idCompra, cambios) => {
      setErrorAccion("");
      const entrada = pendientesCantidadRef.current.get(idCompra);
      if (entrada) {
        if (entrada.timerId !== null) {
          window.clearTimeout(entrada.timerId);
          entrada.timerId = null;
        }
        pendientesCantidadRef.current.delete(idCompra);
        limpiarCantidadLocal(idCompra);
      }

      marcarOcupado(idCompra, true);
      try {
        const actualizado = await comprasService.actualizar(idCompra, cambios);
        if (!montadoRef.current) return actualizado;
        actualizarRegistroEnLista(actualizado);
        recargar({ silencioso: true });
        return actualizado;
      } catch (err) {
        if (montadoRef.current) {
          manejarErrorConflicto(err);
        }
        throw err;
      } finally {
        if (montadoRef.current) marcarOcupado(idCompra, false);
      }
    },
    [actualizarRegistroEnLista, limpiarCantidadLocal, manejarErrorConflicto, marcarOcupado, recargar]
  );

  const marcarComprado = useCallback(
    async (compra) => {
      const idCompra = compra.IdCompra;
      setErrorAccion("");
      marcarOcupado(idCompra, true);
      try {
        const resFlush = await flushCantidad(idCompra);
        if (!resFlush.ok) return null;

        const actualizado = await comprasService.cambiarEstado(idCompra, "COMPRADO");
        if (!montadoRef.current) return actualizado;

        actualizarRegistroEnLista(actualizado);
        mostrarAviso({
          tipo: "deshacer",
          idCompra,
          texto: `Comprado: ${actualizado.Nombre}`,
        });
        await recargar({ silencioso: true });
        return actualizado;
      } catch (err) {
        if (!montadoRef.current) return null;
        if (!manejarErrorConflicto(err)) {
          setErrorAccion(err?.message || "No se pudo marcar como comprado.");
        }
        return null;
      } finally {
        if (montadoRef.current) marcarOcupado(idCompra, false);
      }
    },
    [actualizarRegistroEnLista, flushCantidad, manejarErrorConflicto, marcarOcupado, mostrarAviso, recargar]
  );

  const regresarAPendiente = useCallback(
    async (idCompra) => {
      setErrorAccion("");
      marcarOcupado(idCompra, true);
      try {
        const actualizado = await comprasService.cambiarEstado(idCompra, "PENDIENTE");
        if (!montadoRef.current) return actualizado;

        const siguiente = [
          actualizado,
          ...comprasRef.current.filter((c) => c.IdCompra !== actualizado.IdCompra),
        ];
        comprasRef.current = siguiente;
        setCompras(siguiente);
        setAviso((actual) => {
          if (actual?.idCompra === idCompra) {
            limpiarTimerAviso();
            return null;
          }
          return actual;
        });
        await recargar({ silencioso: true });
        return actualizado;
      } catch (err) {
        if (!montadoRef.current) return null;
        if (!manejarErrorConflicto(err)) {
          setErrorAccion(err?.message || "No se pudo regresar a la lista.");
        }
        return null;
      } finally {
        if (montadoRef.current) marcarOcupado(idCompra, false);
      }
    },
    [limpiarTimerAviso, manejarErrorConflicto, marcarOcupado, recargar]
  );

  const quitarCompra = useCallback(
    async (compra) => {
      const idCompra = compra.IdCompra;
      setErrorAccion("");
      marcarOcupado(idCompra, true);
      try {
        const resFlush = await flushCantidad(idCompra);
        if (!resFlush.ok) return null;

        const actualizado = await comprasService.cambiarEstado(idCompra, "CANCELADO");
        if (!montadoRef.current) return actualizado;

        const siguiente = comprasRef.current.filter((c) => c.IdCompra !== idCompra);
        comprasRef.current = siguiente;
        setCompras(siguiente);
        mostrarAviso({
          tipo: "deshacer",
          idCompra,
          texto: `Se quitó ${compra.Nombre}`,
        });
        await recargar({ silencioso: true });
        return actualizado;
      } catch (err) {
        if (!montadoRef.current) return null;
        if (!manejarErrorConflicto(err)) {
          setErrorAccion(err?.message || "No se pudo quitar de la lista.");
        }
        return null;
      } finally {
        if (montadoRef.current) marcarOcupado(idCompra, false);
      }
    },
    [flushCantidad, manejarErrorConflicto, marcarOcupado, mostrarAviso, recargar]
  );

  const deshacerAviso = useCallback(async () => {
    if (aviso?.tipo !== "deshacer" || !aviso?.idCompra) return;
    await regresarAPendiente(aviso.idCompra);
  }, [aviso, regresarAPendiente]);

  const mostrarAvisoInformativo = useCallback(
    (texto) => {
      mostrarAviso({ tipo: "info", idCompra: null, texto });
    },
    [mostrarAviso]
  );

  const marcarRecibido = useCallback(
    async (compra) => {
      const idCompra = compra.IdCompra;
      setErrorAccion("");
      marcarOcupado(idCompra, true);
      try {
        const actualizado = await comprasService.cambiarEstado(idCompra, "RECIBIDO");
        if (!montadoRef.current) return actualizado;

        const siguiente = comprasRef.current.filter((c) => c.IdCompra !== idCompra);
        comprasRef.current = siguiente;
        setCompras(siguiente);
        const nombre = actualizado?.Nombre || compra.Nombre;
        const cliente = actualizado?.Cliente || compra.Cliente;
        mostrarAviso({
          tipo: "info",
          idCompra: null,
          texto: cliente
            ? `Llegó ${nombre}. Se anotó avisarle a ${cliente}.`
            : `Llegó ${nombre}`,
        });
        await recargar({ silencioso: true });
        return actualizado;
      } catch (err) {
        if (!montadoRef.current) return null;
        const mensaje =
          err?.message ||
          (err?.status === 409 || err?.status === 404
            ? "El registro cambió en otro equipo."
            : "No se pudo marcar como recibido.");
        if (!manejarErrorConflicto(err)) {
          setErrorAccion(mensaje);
        }
        mostrarAvisoInformativo(mensaje);
        return null;
      } finally {
        if (montadoRef.current) marcarOcupado(idCompra, false);
      }
    },
    [manejarErrorConflicto, marcarOcupado, mostrarAviso, mostrarAvisoInformativo, recargar]
  );

  return {
    compras,
    haCargado,
    cargandoInicial,
    errorCarga,
    errorAccion,
    setErrorAccion,
    limpiarErrorAccion: () => setErrorAccion(""),
    ocupadosIds,
    cantidadesLocales,
    resaltadoId,
    resaltarCompra,
    aviso,
    cerrarAviso,
    mostrarAvisoInformativo,
    deshacerAviso,
    recargar,
    anotarCompra,
    cambiarCantidad,
    flushCantidad,
    editarDetalles,
    marcarComprado,
    marcarRecibido,
    regresarAPendiente,
    quitarCompra,
  };
}

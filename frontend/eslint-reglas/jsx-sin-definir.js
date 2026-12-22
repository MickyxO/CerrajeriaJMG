/**
 * Regla local de ESLint: detecta elementos JSX cuyo componente no está
 * importado ni definido en ningún ámbito (variable, import, parámetro o global).
 */

function obtenerIdentificadorRaiz(nodoNombre) {
  if (nodoNombre.type === 'JSXIdentifier') {
    // Ignorar etiquetas HTML/SVG en minúscula y elementos personalizados con guion
    if (/^[a-z]/.test(nodoNombre.name) || nodoNombre.name.includes('-')) {
      return null
    }
    return nodoNombre
  }

  if (nodoNombre.type === 'JSXMemberExpression') {
    let actual = nodoNombre.object
    while (actual.type === 'JSXMemberExpression') {
      actual = actual.object
    }
    if (actual.type === 'JSXIdentifier') {
      // En <foo.Bar>, el objeto raíz siempre debe existir (incluso en minúscula)
      if (actual.name === 'this') {
        return null
      }
      return actual
    }
    return null
  }

  // Ignorar JSXNamespacedName (por ejemplo <svg:path>) y cualquier otro nodo
  return null
}

function estaDefinidoEnAmbito(ambitoInicial, nombre) {
  let ambito = ambitoInicial
  while (ambito) {
    if (ambito.set.has(nombre)) {
      return true
    }
    ambito = ambito.upper
  }
  return false
}

const jsxSinDefinir = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Reporta elementos JSX cuyo identificador no está importado ni definido en ningún ámbito.',
    },
    schema: [],
    messages: {
      noDefinido:
        "'{{nombre}}' se usa como componente pero no está importado ni definido.",
    },
  },
  create(context) {
    const codigoFuente = context.sourceCode

    return {
      JSXOpeningElement(nodo) {
        const identificador = obtenerIdentificadorRaiz(nodo.name)
        if (!identificador) {
          return
        }

        const ambito = codigoFuente.getScope(nodo)
        if (!estaDefinidoEnAmbito(ambito, identificador.name)) {
          context.report({
            node: identificador,
            messageId: 'noDefinido',
            data: { nombre: identificador.name },
          })
        }
      },
    }
  },
}

export default jsxSinDefinir

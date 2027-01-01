const errorSchema = {
  type: 'object',
  required: ['error'],
  properties: { error: { type: 'string' } },
}

function jsonError(description: string) {
  return { description, content: { 'application/json': { schema: errorSchema } } }
}

const errors = {
  400: jsonError('JSON, datos de entrada o credenciales de conexión inválidos.'),
  403: jsonError('El servidor local rechaza el host, origen, método o tipo de contenido.'),
  404: jsonError('Identificador inválido o recurso solicitado desconocido.'),
  405: {
    ...jsonError('Este recurso solo admite GET y HEAD.'),
    headers: { Allow: { schema: { type: 'string', const: 'GET, HEAD' } } },
  },
  413: jsonError('El cuerpo de la petición supera los 2.000.000 bytes.'),
  500: jsonError('Error interno del servidor.'),
}

const common = { 403: errors[403], 500: errors[500] }
const read = { 200: { description: 'Resultado' }, ...common }
const readById = { ...read, 404: errors[404] }
const inputErrors = { 400: errors[400], 413: errors[413] }
const designId = [{ name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-zA-Z0-9_-]{1,64}$' } }]
const jobId = [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }]
const readOnly = {
  get: { parameters: designId, responses: readById },
  post: { summary: 'Método no permitido', parameters: designId, responses: { ...common, 405: errors[405] } },
}

function jsonBody(schema: object) {
  return { required: true, content: { 'application/json': { schema } } }
}

function enqueue(conflict: string) {
  return {
    post: {
      parameters: designId,
      requestBody: jsonBody({
        type: 'object',
        required: ['revision'],
        properties: { revision: { type: 'integer', minimum: 1 }, confirm: { type: 'boolean' } },
      }),
      responses: {
        202: { description: 'Trabajo en cola' }, ...common, ...inputErrors,
        404: errors[404], 409: jsonError(conflict),
      },
    },
  }
}

const simpleRead = { get: { responses: read } }
const artifactResponses = {
  ...common, 404: { description: 'UUID inválido, artefacto ausente o formato incompatible. Respuesta sin cuerpo.' },
}

export const openapi = {
  openapi: '3.1.0',
  info: {
    title: 'HomePanel', version: '3.0.0',
    description: 'Las acciones de diseño disponibles son validate, build y publish. Un POST a una acción desconocida devuelve 404.',
  },
  paths: {
    '/api/health': simpleRead,
    '/api/components': simpleRead,
    '/api/ha/connection': simpleRead,
    '/api/ha/connect': {
      post: { requestBody: jsonBody({ type: 'object' }), responses: { ...read, ...inputErrors } },
    },
    '/api/ha/inventory': simpleRead,
    '/api/ha/router': simpleRead,
    '/api/panels': simpleRead,
    '/api/designs': simpleRead,
    '/api/designs/{id}': {
      get: { parameters: designId, responses: readById },
      put: { parameters: designId, requestBody: jsonBody({ type: 'object' }), responses: { ...readById, ...inputErrors } },
    },
    '/api/designs/{id}/screen': readOnly,
    '/api/designs/{id}/revisions': readOnly,
    '/api/designs/{id}/validate': enqueue('Falta la configuración de ESPHome.'),
    '/api/designs/{id}/build': enqueue('Falta la configuración de ESPHome.'),
    '/api/designs/{id}/publish': enqueue('Falta la configuración de ESPHome o la confirmación de instalación OTA.'),
    '/api/jobs/{id}': { get: { parameters: jobId, responses: readById } },
    '/api/jobs/{id}/events': {
      get: {
        parameters: [...jobId, { name: 'Last-Event-ID', in: 'header', schema: { type: 'string' } }],
        responses: {
          ...readById,
          200: { description: 'Eventos del trabajo', content: { 'text/event-stream': { schema: { type: 'string' } } } },
        },
      },
    },
    '/api/artifacts/{id}': {
      get: {
        parameters: jobId,
        responses: {
          ...artifactResponses,
          200: { description: 'Firmware', content: { 'application/octet-stream': {} } },
        },
      },
    },
    '/api/artifacts/{id}/manifest.json': { get: { parameters: jobId, responses: { ...read, ...artifactResponses } } },
  },
}

const routes = {
  health: ['get'],
  components: ['get'],
  'ha/connection': ['get'],
  'ha/connect': ['post'],
  'ha/inventory': ['get'],
  'ha/router': ['get'],
  panels: ['get'],
  designs: ['get'],
  'designs/{id}': ['get', 'put'],
  'designs/{id}/screen': ['get'],
  'designs/{id}/revisions': ['get'],
  'designs/{id}/validate': ['post'],
  'designs/{id}/build': ['post'],
  'designs/{id}/publish': ['post'],
  'jobs/{id}': ['get'],
  'jobs/{id}/events': ['get'],
  'artifacts/{id}': ['get'],
  'artifacts/{id}/manifest.json': ['get'],
}
export const openapi = {
  openapi: '3.1.0',
  info: { title: 'HomePanel Studio', version: '3.0.0' },
  paths: Object.fromEntries(
    Object.entries(routes).map(([path, methods]) => [
      '/api/' + path,
      Object.fromEntries(
        methods.map((method) => {
          const job = method === 'post' && path.startsWith('designs/')
          return [
            method,
            {
              parameters: path.includes('{id}')
                ? [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }]
                : [],
              responses: { [job ? 202 : 200]: { description: job ? 'Trabajo en cola' : 'Resultado' } },
              requestBody:
                method === 'get'
                  ? undefined
                  : {
                      required: true,
                      content: {
                        'application/json': {
                          schema: job
                            ? {
                                type: 'object',
                                required: ['revision'],
                                properties: {
                                  revision: { type: 'integer' },
                                  confirm: { type: 'boolean' },
                                },
                              }
                            : { type: 'object' },
                        },
                      },
                    },
            },
          ]
        }),
      ),
    ]),
  ),
}

// Same version check as the `oas3` format in @stoplight/spectral-formats.
export function isOas3Document(document: unknown): boolean {
  return (
    typeof document === 'object' &&
    document !== null &&
    'openapi' in document &&
    Number.parseInt(String(document.openapi)) === 3
  );
}

// OpenAPI 3.x objects that can hold a literal example, mapping a field name to the object type of its value.
// Each leading `*` stands for one map or array level, and `''` marks a literal example value.
const OBJECTS: Record<string, Record<string, string>> = {
  document: { paths: '*pathItem', webhooks: '*pathItem', components: 'components' },
  components: {
    schemas: '*schema',
    responses: '*response',
    parameters: '*parameter',
    examples: '*example',
    requestBodies: '*requestBody',
    headers: '*parameter',
    callbacks: '**pathItem',
    pathItems: '*pathItem',
  },
  pathItem: {
    parameters: '*parameter',
    get: 'operation',
    put: 'operation',
    post: 'operation',
    delete: 'operation',
    options: 'operation',
    head: 'operation',
    patch: 'operation',
    trace: 'operation',
  },
  operation: { parameters: '*parameter', requestBody: 'requestBody', responses: '*response', callbacks: '**pathItem' },
  requestBody: { content: '*mediaType' },
  response: { headers: '*parameter', content: '*mediaType' },
  // Parameter and Header Objects
  parameter: { schema: 'schema', example: '', examples: '*example', content: '*mediaType' },
  mediaType: { schema: 'schema', example: '', examples: '*example', encoding: '*encoding' },
  encoding: { headers: '*parameter' },
  example: { value: '' },
  schema: {
    example: '',
    properties: '*schema',
    patternProperties: '*schema',
    additionalProperties: 'schema',
    items: 'schema',
    prefixItems: '*schema',
    allOf: '*schema',
    anyOf: '*schema',
    oneOf: '*schema',
    not: 'schema',
  },
};

// Tells whether a JSON pointer into an OpenAPI 3.x document points into an `example` or `examples.<name>.value`,
// where a `$ref` is part of the literal value and not a reference.
export function isInExampleValue(jsonPointer: string): boolean {
  // keywords never contain `~` or `/`, so the segments need no decoding
  const path = jsonPointer.split('/').slice(1);
  let type = 'document';
  for (let i = 0; i < path.length; i++) {
    const fields = OBJECTS[type];
    if (!Object.prototype.hasOwnProperty.call(fields, path[i])) return false;
    let next = fields[path[i]];
    if (next === '') return true;
    while (next.startsWith('*')) {
      next = next.slice(1);
      i++;
    }

    type = next;
  }

  return false;
}

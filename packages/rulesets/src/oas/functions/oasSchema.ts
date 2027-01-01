import type { SchemaObject, ErrorObject } from 'ajv';
import traverse from 'json-schema-traverse';
import { schema as schemaFn, SchemaOptions } from '@stoplight/spectral-functions';
import { createRulesetFunction } from '@stoplight/spectral-core';
import { oas2, oas3_1, oas3_2, extractDraftVersion, oas3_0 } from '@stoplight/spectral-formats';
import { isPlainObject, pointerToPath } from '@stoplight/json';

export type Options = {
  schema: Record<string, unknown>;
};

function rewriteNullable(schema: SchemaObject, errors: ErrorObject[]): void {
  for (const error of errors) {
    if (error.keyword !== 'type') continue;
    const value = getSchemaProperty(schema, error.schemaPath);
    if (isPlainObject(value) && value.nullable === true) {
      error.message += ',null';
    }
  }
}

export default createRulesetFunction<unknown, Options>(
  {
    input: null,
    options: {
      type: 'object',
      properties: {
        schema: {
          type: 'object',
        },
      },
      additionalProperties: false,
    },
  },
  function oasSchema(targetVal, opts, context) {
    const formats = context.document.formats;

    let { schema } = opts;

    let dialect: SchemaOptions['dialect'] = 'draft4';
    let prepareResults: SchemaOptions['prepareResults'];

    if (!formats) {
      dialect = 'auto';
    } else if (formats.has(oas3_2) || formats.has(oas3_1)) {
      if (isPlainObject(context.document.data) && typeof context.document.data.jsonSchemaDialect === 'string') {
        dialect =
          (extractDraftVersion(context.document.data.jsonSchemaDialect) as SchemaOptions['dialect']) ?? 'draft2020-12';
      } else {
        dialect = 'draft2020-12';
      }
    } else if (formats.has(oas3_0)) {
      schema = dropUntypedNullable(schema);
      prepareResults = rewriteNullable.bind(null, schema);
    } else if (formats.has(oas2)) {
      const clonedSchema = JSON.parse(JSON.stringify(schema)) as typeof schema;
      traverse(clonedSchema, visitOAS2);
      schema = clonedSchema;
      prepareResults = rewriteNullable.bind(null, clonedSchema);
    }

    return schemaFn(
      targetVal,
      {
        ...opts,
        schema,
        prepareResults,
        dialect,
      },
      context,
    );
  },
);

const visitOAS2: traverse.Callback = schema => {
  if (schema['x-nullable'] === true) {
    // "nullable" without "type" makes Ajv throw, see dropUntypedNullable
    if (schema.type !== void 0) schema.nullable = true;
    delete schema['x-nullable'];
  }
};

const preparedSchemas = new WeakMap<SchemaObject, SchemaObject>();

// OAS 3.0 allows "nullable" without "type" (it has no effect then), but Ajv refuses to compile such a schema.
// The copy is reused, because compiled schemas are cached by the identity of the schema object.
function dropUntypedNullable(schema: SchemaObject): SchemaObject {
  let preparedSchema = preparedSchemas.get(schema);

  if (preparedSchema === void 0) {
    preparedSchema = JSON.parse(JSON.stringify(schema)) as SchemaObject;
    traverse(preparedSchema, fragment => {
      if (fragment.type === void 0) delete fragment.nullable;
    });
    preparedSchemas.set(schema, preparedSchema);
  }

  return preparedSchema;
}

function getSchemaProperty(schema: SchemaObject, schemaPath: string): unknown {
  const path = pointerToPath(schemaPath);
  let value: unknown = schema;

  for (const fragment of path.slice(0, -1)) {
    if (!isPlainObject(value)) {
      return;
    }

    value = value[fragment];
  }

  return value;
}

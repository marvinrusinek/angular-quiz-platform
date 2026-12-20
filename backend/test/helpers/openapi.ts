import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import { parse } from 'yaml';

export const NODE_SPEC_PATH = join(__dirname, '..', '..', '..', 'docs', 'api', 'node-openapi.yaml');
export const SPRING_SPEC_PATH = join(__dirname, '..', '..', '..', 'docs', 'api', 'spring-openapi.json');

export type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const loadNodeSpec = (): Json => parse(readFileSync(NODE_SPEC_PATH, 'utf8')) as Json;
export const loadSpringSpec = (): Json => JSON.parse(readFileSync(SPRING_SPEC_PATH, 'utf8')) as Json;

/** An Ajv (JSON Schema 2020-12, the OpenAPI 3.1 dialect) that can validate a body against `#/components/schemas/<Name>` of a spec. */
export function schemaValidator(spec: Json): (schemaName: string, body: unknown) => string[] {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  ajv.addSchema(spec, 'spec');
  return (schemaName, body) => {
    const validate = ajv.getSchema(`spec#/components/schemas/${schemaName}`);
    if (!validate) throw new Error(`no schema ${schemaName}`);
    return validate(body) ? [] : (validate.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message}`);
  };
}

/** Every `$ref`-free walk over a spec value, calling `visit(key, value, path)` for each object property. */
export function walk(value: unknown, visit: (key: string, v: unknown, path: string) => void, path = ''): void {
  if (Array.isArray(value)) value.forEach((v, i) => walk(v, visit, `${path}[${i}]`));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      visit(k, v, `${path}/${k}`);
      walk(v, visit, `${path}/${k}`);
    }
  }
}

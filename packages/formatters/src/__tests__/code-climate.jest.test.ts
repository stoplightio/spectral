import { DiagnosticSeverity } from '@stoplight/types';
import type { IRuleResult } from '@stoplight/spectral-core';
import { codeClimate } from '../code-climate';

const cwd = process.cwd();
const results: IRuleResult[] = [
  {
    code: 'operation-description',
    message: 'paths./pets.get.description is not truthy',
    path: ['paths', '/pets', 'get', 'description'],
    severity: 1,
    source: `${cwd}/__tests__/fixtures/petstore.oas2.yaml`,
    range: {
      start: {
        line: 60,
        character: 8,
      },
      end: {
        line: 71,
        character: 60,
      },
    },
  },
  {
    code: 'operation-tags',
    message: 'paths./pets.get.tags is not truthy',
    path: ['paths', '/pets', 'get', 'tags'],
    severity: 1,
    source: `${cwd}/__tests__/fixtures/petstore.oas2.yaml`,
    range: {
      start: {
        line: 60,
        character: 8,
      },
      end: {
        line: 71,
        character: 60,
      },
    },
  },
];

describe('Code climate formatter', () => {
  test('should include ranges', () => {
    expect(JSON.parse(codeClimate(results, { failSeverity: DiagnosticSeverity.Error }))).toEqual([
      expect.objectContaining({
        location: {
          path: '__tests__/fixtures/petstore.oas2.yaml',
          positions: {
            begin: {
              line: 61,
              column: 8,
            },
            end: {
              line: 72,
              column: 60,
            },
          },
        },
      }),
      expect.objectContaining({
        location: {
          path: '__tests__/fixtures/petstore.oas2.yaml',
          positions: {
            begin: {
              line: 61,
              column: 8,
            },
            end: {
              line: 72,
              column: 60,
            },
          },
        },
      }),
    ]);
  });

  test('should include description', () => {
    expect(JSON.parse(codeClimate(results, { failSeverity: DiagnosticSeverity.Error }))).toEqual([
      expect.objectContaining({
        description: 'paths./pets.get.description is not truthy',
      }),
      expect.objectContaining({
        description: 'paths./pets.get.tags is not truthy',
      }),
    ]);
  });

  test('should give each issue of the same rule and path its own fingerprint', () => {
    const issues = [results[0], { ...results[0], message: 'a second problem' }];
    const output = JSON.parse(codeClimate(issues, { failSeverity: DiagnosticSeverity.Error })) as {
      fingerprint: string;
    }[];
    const base = '__tests__/fixtures/petstore.oas2.yaml:paths./pets.get.description:operation-description';
    expect(output.map(issue => issue.fingerprint)).toEqual([base, `${base}:a second problem`]);
  });
});

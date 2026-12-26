import { DiagnosticSeverity } from '@stoplight/types';
import type { IRuleResult } from '@stoplight/spectral-core';
import { FormatterContext } from '../types';
import { githubActions } from '../github-actions';

const cwd = process.cwd();
const results: IRuleResult[] = [
  {
    code: 'operation-description',
    message: 'paths./pets.get.description is not truthy\nMessage can have\nmultiple lines',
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
  {
    code: 'operation-summary',
    message: 'paths./pets.get.summary is too long',
    path: ['paths', '/pets', 'get', 'summary'],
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

const context = {
  ruleset: {
    rules: {
      'operation-description': {
        documentationUrl: '', // nothing
        owner: {
          definition: {
            documentationUrl: '', // nothing
          },
        },
      },
      'operation-tags': {
        documentationUrl: '', //nothing
        owner: {
          definition: {
            documentationUrl: 'https://ruleset-documentation-url.com',
          },
        },
      },
      'operation-summary': {
        documentationUrl: 'https://rule-documentation-url.com',
        owner: {
          definition: {
            documentationUrl: 'https://ruleset-documentation-url.com',
          },
        },
      },
    },
  },
} as unknown as FormatterContext;

describe('GitHub Actions formatter', () => {
  test('should be formatted correctly', () => {
    expect(githubActions(results, { failSeverity: DiagnosticSeverity.Error }, context).split('\n')).toEqual([
      '::warning title=operation-description,file=__tests__/fixtures/petstore.oas2.yaml,col=9,endColumn=61,line=61,endLine=72::paths./pets.get.description is not truthy%0AMessage can have%0Amultiple lines%0APath: paths./pets.get.description',
      '::warning title=operation-tags,file=__tests__/fixtures/petstore.oas2.yaml,col=9,endColumn=61,line=61,endLine=72::paths./pets.get.tags is not truthy%0APath: paths./pets.get.tags%0ADocumentation: https://ruleset-documentation-url.com#operation-tags',
      '::warning title=operation-summary,file=__tests__/fixtures/petstore.oas2.yaml,col=9,endColumn=61,line=61,endLine=72::paths./pets.get.summary is too long%0APath: paths./pets.get.summary%0ADocumentation: https://rule-documentation-url.com',
    ]);
  });

  test('should omit the path when the result concerns the whole document', () => {
    expect(githubActions([{ ...results[1], path: [] }], { failSeverity: DiagnosticSeverity.Error })).toEqual(
      '::warning title=operation-tags,file=__tests__/fixtures/petstore.oas2.yaml,col=9,endColumn=61,line=61,endLine=72::paths./pets.get.tags is not truthy',
    );
  });

  test('should escape special characters in the path', () => {
    expect(
      githubActions([{ ...results[1], path: ['paths', '/50%0A\r\noff', 'get'] }], {
        failSeverity: DiagnosticSeverity.Error,
      }),
    ).toEqual(
      "::warning title=operation-tags,file=__tests__/fixtures/petstore.oas2.yaml,col=9,endColumn=61,line=61,endLine=72::paths./pets.get.tags is not truthy%0APath: paths['/50%250A%0D%0Aoff'].get",
    );
  });
});

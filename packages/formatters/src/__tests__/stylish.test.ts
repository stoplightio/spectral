import { DiagnosticSeverity } from '@stoplight/types';
import chalk from 'chalk';
import { stylish } from '../stylish';

import oas3SchemaErrors from './__fixtures__/oas3-schema-errors.json';
import mixedErrors from './__fixtures__/mixed-errors.json';

describe('Stylish formatter', () => {
  test('should prefer message for oas-schema errors', () => {
    const result = stylish(oas3SchemaErrors, { failSeverity: DiagnosticSeverity.Error });
    expect(result).toContain('oas3-schema  should NOT have additional properties: type');
    expect(result).toContain('oas3-schema  should match exactly one schema in oneOf');
    expect(result).toContain("oas3-schema  should have required property '$ref'");
  });

  test('should display proper severity level', () => {
    const result = stylish(mixedErrors, { failSeverity: DiagnosticSeverity.Error });
    expect(result).toContain(`
  3:10         ${chalk.white(
    'hint',
  )}  info-contact            Info object should contain \`contact\` object.                             info
  3:10      ${chalk.yellow(
    'warning',
  )}  info-description        OpenAPI object info \`description\` must be present and non-empty string.  info
  5:14        ${chalk.red(
    'error',
  )}  info-matches-stoplight  Info must contain Stoplight                                              info.title
 17:13  ${chalk.blue(
   'information',
 )}  operation-description   Operation \`description\` must be present and non-empty string.            paths./pets.get
 64:14  ${chalk.blue(
   'information',
 )}  operation-description   Operation \`description\` must be present and non-empty string.            paths./pets.post
 86:13  ${chalk.blue(
   'information',
 )}  operation-description   Operation \`description\` must be present and non-empty string.            paths./pets/{petId}.get`);
  });

  test.each([
    ['numbers', '0 1 2 3 4 5'],
    ['max-items-10', '20 items found'],
  ])('given %s rule, should print numbers separated by whitespace as they are', (code, message) => {
    const result = stylish(
      [
        {
          source: 'document.yaml',
          code,
          message,
          path: ['info'],
          severity: DiagnosticSeverity.Error,
          range: { start: { line: 1, character: 5 }, end: { line: 1, character: 10 } },
        },
      ],
      { failSeverity: DiagnosticSeverity.Error },
    );

    expect(result).toContain(` 2:6  ${chalk.red('error')}  ${code}  ${message}  info`);
  });
});

import { relative } from '@stoplight/path';
import { printPath, PrintStyle } from '@stoplight/spectral-runtime';
import { DiagnosticSeverity, Dictionary } from '@stoplight/types';
import { Formatter, FormatterContext } from './types';
import { getRuleDocumentationUrl } from './utils/getDocumentationUrl';

const OUTPUT_TYPES: Dictionary<string, DiagnosticSeverity> = {
  [DiagnosticSeverity.Error]: 'error',
  [DiagnosticSeverity.Warning]: 'warning',
  [DiagnosticSeverity.Information]: 'notice',
  [DiagnosticSeverity.Hint]: 'notice',
};

type OutputParams = {
  title?: string;
  file: string;
  col?: number;
  endColumn?: number;
  line?: number;
  endLine?: number;
};

// see: https://github.com/actions/toolkit/blob/main/packages/core/src/command.ts
function escapeData(value: string): string {
  return value.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

export const githubActions: Formatter = (results, _options, ctx?: FormatterContext) => {
  return results
    .map(result => {
      // GitHub Actions requires relative path for annotations, determining from working directory here
      const file = relative(process.cwd(), result.source ?? '');
      const params: OutputParams = {
        title: result.code.toString(),
        file,
        col: result.range.start.character + 1,
        endColumn: result.range.end.character + 1,
        line: result.range.start.line + 1,
        endLine: result.range.end.line + 1,
      };

      const paramsString = Object.entries(params)
        .map(p => p.join('='))
        .join(',');

      // As annotated messages must be one-line due to GitHub's limitation, replacing all LF to %0A here.
      // see: https://github.com/actions/toolkit/issues/193
      // FIXME: Use replaceAll instead after removing Node.js 14 support.
      const message = result.message.replace(/\n/g, '%0A');

      const path = escapeData(printPath(result.path, PrintStyle.Dot));
      const pathMessage = path.length > 0 ? `%0APath: ${path}` : '';

      // Resolve the documentation URL from rule or ruleset,
      // and omit the documentation message entirely if
      // no documentation URL was found
      const documentationUrl = getRuleDocumentationUrl(result.code, ctx);
      const documentationUrlMessage = documentationUrl ? `%0ADocumentation: ${documentationUrl}` : '';

      return `::${OUTPUT_TYPES[result.severity]} ${paramsString}::${message}${pathMessage}${documentationUrlMessage}`;
    })
    .join('\n');
};

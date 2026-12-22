/**
 * Copyright JS Foundation and other contributors, https://js.foundation
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 *
 * @fileoverview jUnit Reporter
 * @author Jamund Ferguson
 */

import { extname } from '@stoplight/path';
import { escapeRegExp } from 'lodash';
import { printPath, PrintStyle } from '@stoplight/spectral-runtime';
import { Formatter } from './types';
import { groupBySource, xmlEscape } from './utils';

/**
 * Prepares the given text for inclusion in an XML CDATA section.
 */
function prepareForCdata(text: string): string {
  return text.replace(']]>', ']]]]><![CDATA[>');
}

export const junit: Formatter = (results, { failSeverity }) => {
  let output = '';

  output += '<?xml version="1.0" encoding="utf-8"?>\n';
  output += '<testsuites>\n';

  const groupedResults = groupBySource(results);

  for (const [source, validationResults] of Object.entries(groupedResults)) {
    const name = xmlEscape(source);
    const classname = xmlEscape(source.replace(new RegExp(`${escapeRegExp(extname(source))}$`), ''));

    if (validationResults.length > 0) {
      const filteredValidationResults = validationResults.filter(
        result => Number(result.severity) <= Number(failSeverity),
      );

      output += `<testsuite package="org.spectral" time="0" tests="${filteredValidationResults.length}" errors="0" failures="${filteredValidationResults.length}" name="${name}">\n`;

      for (const result of filteredValidationResults) {
        const path = printPath(result.path, PrintStyle.EscapedPointer);
        output += `<testcase time="0" name="org.spectral.${xmlEscape(String(result.code ?? 'unknown'))}${
          path.length > 0 ? `(${xmlEscape(path)})` : ''
        }" classname="${classname}">`;
        output += `<failure message="${xmlEscape(result.message)}">`;
        output += '<![CDATA[';
        output += `line ${result.range.start.line + 1}, col ${result.range.start.character + 1}, `;
        output += `${prepareForCdata(result.message)} (${result.code}) `;
        output += `at path ${prepareForCdata(path)}`;
        if (result.documentationUrl) {
          output += `, ${result.documentationUrl}`;
        }
        output += ']]>';
        output += `</failure>`;
        output += '</testcase>\n';
      }

      output += '</testsuite>\n';
    } else {
      output += `<testsuite package="org.spectral" time="0" tests="1" errors="0" name="${name}">\n`;
      output += `<testcase time="0" name="${name}" classname="${classname}" />\n`;
      output += '</testsuite>\n';
    }
  }

  output += '</testsuites>\n';

  return output;
};

import { createResolveHttp, resolveFile } from '@stoplight/json-ref-readers';
import { Resolver } from '@stoplight/json-ref-resolver';
import type { IGraphNodeData, IResolveOpts, IResolveResult } from '@stoplight/json-ref-resolver/types';
import type { Agent } from 'http';
import { DEFAULT_REQUEST_OPTIONS } from '@stoplight/spectral-runtime';
import { DepGraph } from 'dependency-graph';
import { isInExampleValue, isOas3Document } from './oas3Examples';

export interface IHttpAndFileResolverOptions {
  agent?: Agent;
}

export * from './types';

// Does not follow $refs inside literal example values of an OpenAPI 3.x root document.
class HttpAndFileResolver extends Resolver {
  public resolve(source: unknown, opts: IResolveOpts = {}): Promise<IResolveResult> {
    if (opts.transformRef !== void 0 || !isOas3Document(source)) {
      return super.resolve(source, opts);
    }

    // Runners of remote documents get this hook too and are cached, so it only applies to the root document
    // (crawled first) and only during this call.
    let rootUri: unknown;
    let done = false;
    const result = super.resolve(source, {
      ...opts,
      transformRef({ ref, uri, jsonPointer }) {
        rootUri ??= uri;
        if (done || uri !== rootUri || jsonPointer === void 0) return ref;
        return isInExampleValue(jsonPointer) ? void 0 : ref;
      },
    });

    const stop = (): void => {
      done = true;
    };
    void result.then(stop, stop);
    return result;
  }
}

export const httpAndFileResolver = createHttpAndFileResolver();

export { Resolver };

export const ResolverDepGraph: { new (): DepGraph<IGraphNodeData> } = DepGraph;

// resolves files, http and https $refs, and internal $refs
export function createHttpAndFileResolver(opts?: IHttpAndFileResolverOptions): Resolver {
  const resolveHttp = createResolveHttp({ ...DEFAULT_REQUEST_OPTIONS, ...opts });

  return new HttpAndFileResolver({
    resolvers: {
      https: { resolve: resolveHttp },
      http: { resolve: resolveHttp },
      file: { resolve: resolveFile },
    },
  });
}

import { randomUUID } from "node:crypto";
import { pinoHttp } from "pino-http";
import { logger } from "../config/logger.js";

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

export function resolveRequestId(
  header: string | string[] | undefined,
): string {
  const candidate = Array.isArray(header) ? header[0] : header;

  if (candidate && REQUEST_ID_PATTERN.test(candidate)) {
    return candidate;
  }

  return randomUUID();
}

export const httpLogger = pinoHttp({
  logger,
  genReqId(request, response) {
    const requestId = resolveRequestId(request.headers["x-request-id"]);
    response.setHeader("X-Request-Id", requestId);
    return requestId;
  },
  serializers: {
    req(request) {
      return {
        id: request.id,
        method: request.method,
        path: request.url?.split("?")[0],
      };
    },
    res(response) {
      return {
        statusCode: response.statusCode,
      };
    },
  },
});

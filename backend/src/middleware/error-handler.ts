import type { ErrorRequestHandler, RequestHandler } from "express";
import { logger } from "../config/logger.js";
import { ApiError } from "../errors/api-error.js";

type SafeErrorResponse = {
  status: number;
  code: string;
  message: string;
};

function readErrorType(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  const candidate = error as Record<string, unknown>;
  return typeof candidate.type === "string" ? candidate.type : undefined;
}

function readErrorStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  const candidate = error as Record<string, unknown>;

  if (typeof candidate.status === "number") {
    return candidate.status;
  }

  if (typeof candidate.statusCode === "number") {
    return candidate.statusCode;
  }

  return undefined;
}

function toSafeErrorResponse(error: unknown): SafeErrorResponse | null {
  const type = readErrorType(error);

  switch (type) {
    case "entity.too.large":
      return {
        status: 413,
        code: "PAYLOAD_TOO_LARGE",
        message: "The request payload is too large.",
      };
    case "entity.parse.failed":
      return {
        status: 400,
        code: "INVALID_JSON",
        message: "The request body could not be parsed as JSON.",
      };
    case "encoding.unsupported":
      return {
        status: 415,
        code: "UNSUPPORTED_ENCODING",
        message: "The request encoding is not supported.",
      };
    case "request.aborted":
      return {
        status: 400,
        code: "REQUEST_ABORTED",
        message: "The request was aborted before it could be processed.",
      };
    default:
      break;
  }

  if (readErrorStatus(error) === 400) {
    return {
      status: 400,
      code: "INVALID_REQUEST",
      message: "The request could not be processed.",
    };
  }

  return null;
}

export const notFoundHandler: RequestHandler = (request, response) => {
  response.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested resource was not found.",
      requestId: request.id,
    },
  });
};

export const errorHandler: ErrorRequestHandler = (
  error,
  request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const requestId = request.id;

  if (error instanceof ApiError) {
    response.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        requestId,
      },
    });
    return;
  }

  const safeError = toSafeErrorResponse(error);

  if (safeError) {
    response.status(safeError.status).json({
      error: {
        code: safeError.code,
        message: safeError.message,
        requestId,
      },
    });
    return;
  }

  logger.error({ err: error, requestId }, "Unhandled request error");

  response.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred.",
      requestId,
    },
  });
};

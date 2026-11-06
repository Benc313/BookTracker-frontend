export type AppErrorKind =
  | "premium"
  | "rate-limited"
  | "not-found"
  | "validation"
  | "unavailable"
  | "network"
  | "unknown";

export interface FieldIssue {
  field: string;
  message: string;
}

export interface AppError {
  kind: AppErrorKind;
  status?: number;
  message: string;
  /** Only set for premium (403 with `feature`). */
  feature?: string;
  fields?: FieldIssue[];
}

interface ValidationDetail {
  loc?: Array<string | number>;
  msg?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function detailMessage(body: unknown): string | undefined {
  if (isRecord(body) && typeof body.detail === "string") {
    return body.detail;
  }
  return undefined;
}

function validationFields(body: unknown): FieldIssue[] {
  if (!isRecord(body) || !Array.isArray(body.detail)) {
    return [];
  }

  return (body.detail as ValidationDetail[]).map((issue) => {
    const loc = Array.isArray(issue.loc) ? issue.loc : [];
    const path = loc.filter((part) => part !== "body").join(".");
    return {
      field: path || "request",
      message: issue.msg ?? "Invalid value",
    };
  });
}

/**
 * Maps an API status + error body into the single error shape the UI renders.
 * 403 with `feature` becomes an upgrade state, 429 slow-down, 404 unavailable,
 * 422 per-field messages, 503/network a retry message.
 */
export function mapApiError(status: number | undefined, body?: unknown): AppError {
  if (status === undefined) {
    return {
      kind: "network",
      message: "Can't reach the server. Check your connection and try again.",
    };
  }

  if (status === 403) {
    const feature =
      isRecord(body) && typeof body.feature === "string"
        ? body.feature
        : undefined;
    if (feature) {
      return {
        kind: "premium",
        status,
        feature,
        message: `“${feature}” is part of myshelf premium.`,
      };
    }
    return {
      kind: "unknown",
      status,
      message: detailMessage(body) ?? "You don't have access to that.",
    };
  }

  if (status === 429) {
    return {
      kind: "rate-limited",
      status,
      message: "You're going a little fast. Please slow down and try again.",
    };
  }

  if (status === 404) {
    return {
      kind: "not-found",
      status,
      message: detailMessage(body) ?? "That isn't available.",
    };
  }

  if (status === 422) {
    const fields = validationFields(body);
    return {
      kind: "validation",
      status,
      fields,
      message:
        fields.length > 0
          ? fields.map((issue) => `${issue.field}: ${issue.message}`).join("; ")
          : "Some details weren't valid. Please check the form.",
    };
  }

  if (status === 503) {
    return {
      kind: "unavailable",
      status,
      message: "The server is taking a break. Please try again in a moment.",
    };
  }

  return {
    kind: "unknown",
    status,
    message: detailMessage(body) ?? "Something went wrong. Please try again.",
  };
}

/** Error wrapper thrown from query functions so React Query can hold it. */
export class ApiRequestError extends Error {
  readonly appError: AppError;

  constructor(appError: AppError) {
    super(appError.message);
    this.name = "ApiRequestError";
    this.appError = appError;
  }
}

export function throwApiError(status: number, body: unknown): never {
  throw new ApiRequestError(mapApiError(status, body));
}

export function toAppError(error: unknown): AppError {
  if (error instanceof ApiRequestError) {
    return error.appError;
  }
  if (error instanceof Error) {
    return { kind: "network", message: error.message };
  }
  return { kind: "unknown", message: "Something went wrong. Please try again." };
}

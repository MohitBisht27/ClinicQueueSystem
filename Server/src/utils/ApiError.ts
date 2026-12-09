class ApiError extends Error {
  readonly statusCode: number;
  readonly data: null = null;
  readonly success: false = false;
  readonly errors: string[];

  constructor(
    statusCode: number,
    message = "Something went Wrong",
    errors: string[] = [],
    stack = "",
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export { ApiError };

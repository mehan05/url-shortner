export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.name = 'AppError';
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const Errors = {
  invalidUrl: (message = 'The provided URL must be a valid http or https URL') =>
    new AppError(400, 'INVALID_URL', message),
  invalidAlias: (
    message = "Custom alias must be 3-32 characters of letters, digits, '-' or '_'"
  ) => new AppError(400, 'INVALID_ALIAS', message),
  reservedAlias: (message = 'The requested custom alias is reserved') =>
    new AppError(400, 'RESERVED_ALIAS', message),
  invalidExpiry: (message = 'Expiration timestamp must be in the future') =>
    new AppError(400, 'INVALID_EXPIRY', message),
  invalidShortCode: (message = 'Invalid short code format') =>
    new AppError(400, 'INVALID_SHORT_CODE', message),
  aliasAlreadyExists: (message = 'The requested custom alias is already in use') =>
    new AppError(409, 'ALIAS_ALREADY_EXISTS', message),
  urlNotFound: (message = 'Short URL not found') =>
    new AppError(404, 'URL_NOT_FOUND', message),
  urlExpired: (message = 'Short URL has expired') =>
    new AppError(410, 'URL_EXPIRED', message),
};

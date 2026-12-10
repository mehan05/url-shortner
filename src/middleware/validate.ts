import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodTypeAny } from 'zod';
import { Errors, ValidationIssue } from '../domain/errors';

export interface RequestValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

function formatIssues(error: ZodError, source: string): ValidationIssue[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : source,
    message: issue.message,
  }));
}

export function validateRequest(schemas: RequestValidationSchemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const issues: ValidationIssue[] = [];

    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        issues.push(...formatIssues(parsed.error, 'params'));
      } else {
        res.locals.params = parsed.data;
      }
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        issues.push(...formatIssues(parsed.error, 'query'));
      } else {
        res.locals.query = parsed.data;
      }
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body ?? {});
      if (!parsed.success) {
        issues.push(...formatIssues(parsed.error, 'body'));
      } else {
        req.body = parsed.data;
      }
    }

    if (issues.length > 0) {
      next(Errors.validationError(issues[0].message, issues));
      return;
    }

    next();
  };
}

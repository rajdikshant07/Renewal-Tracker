import { AppError } from '../utils/AppError.js';

function formatZodIssues(issues) {
  const fields = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : 'body';
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      return next(new AppError(400, 'Validation failed', formatZodIssues(result.error.issues)));
    }
    req.body = result.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.query ?? {});
    if (!result.success) {
      return next(
        new AppError(400, 'Invalid query parameters', formatZodIssues(result.error.issues))
      );
    }
    req.validatedQuery = result.data;
    return next();
  };
}

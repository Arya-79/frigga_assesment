import { AppError } from '../utils/AppError.js';

function parse(schema, value) {
  const result = schema.safeParse(value ?? {});
  if (result.success) return result.data;

  const fields = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] ?? 'form';
    fields[key] ??= issue.message;
  }
  throw new AppError(400, 'Please fix the highlighted fields', fields);
}

// zod drops keys that the schema does not list, so a client cannot set
// protected fields such as owner, status or history.
export const validateBody = (schema) => (req, _res, next) => {
  req.body = parse(schema, req.body);
  next();
};

// req.query is read-only in Express 5, so the parsed query goes on res.locals.
export const validateQuery = (schema) => (req, res, next) => {
  res.locals.query = parse(schema, req.query);
  next();
};

import { AppError } from '../utils/AppError.js';

export const notFound = () => {
  throw new AppError(404, 'Route not found');
};

// The single place where errors become responses. Express 5 forwards rejected
// promises here, so controllers do not need their own try/catch.
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message, fields: err.fields });
  }
  if (err.name === 'VersionError') {
    return res.status(409).json({ message: 'This application was changed elsewhere. Reload and try again.' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'That email is already registered' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request is too large' });
  }
  console.error(err);
  return res.status(500).json({ message: 'Something went wrong on our side' });
}

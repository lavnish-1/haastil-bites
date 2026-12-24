// Runs when no route matched the request.
export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Every error in the app ends up here, so all errors have the same JSON shape.
// Express recognises an error handler by its four parameters, so `next` must stay.
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;

  if (status >= 500) {
    console.error(err);
  }

  // Never send internal details of a server error to the user.
  const message = status >= 500 ? 'Something went wrong. Please try again.' : err.message;
  res.status(status).json({ message });
}

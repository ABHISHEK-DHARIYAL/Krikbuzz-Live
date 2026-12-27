// Turns any thrown error into a clean JSON { error } response.
// Registered last on the Express app, after all routes.

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err); // too late to send JSON

  let status = err.status || err.statusCode || 500;
  let message = err.message;

  // Translate common database errors
  if (err.name === "ValidationError" || err.name === "CastError") {
    status = 400;
    message = "Invalid input";
  } else if (err.code === 11000) {
    status = 409;
    message = "Already exists";
  } else if (err.type === "entity.parse.failed") {
    message = "Invalid JSON body";
  }

  // Log server faults, but never leak their details to the client
  if (status >= 500) {
    console.error("[error]", err);
    message = "Internal server error";
  }

  res.status(status).json({ error: message });
}

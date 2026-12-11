// TODO: write one error handler for the whole API.
// See Part 3 (Response format).

const errorHandler = (err, req, res, next) => {
  console.error(err);

  let status = err.status || err.statusCode || 500;

  
  if (err.name === 'CastError') {
    status = 400;
  }

  
  if (err.name === 'ValidationError') {
    status = 400;
  }

  res.status(status).json({
    success: false,
    error: err.message || 'Internal Server Error',
  });
};

export default errorHandler;

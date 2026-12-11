// Small helpers shared by the controllers

// An error with an HTTP status, handled by middleware/errorHandler.js
export const httpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Keep only the listed fields from the request body
export const pick = (source = {}, fields) =>
  Object.fromEntries(fields.filter((field) => source[field] !== undefined).map((field) => [field, source[field]]));

// "-rating" -> { rating: -1 }, "price" -> { price: 1 }
export const parseSort = (sort, allowedFields, fallback) => {
  if (!sort) return fallback;

  const field = sort.replace(/^-/, '');
  if (!allowedFields.includes(field)) {
    throw httpError(400, `Cannot sort by "${field}". Use one of: ${allowedFields.join(', ')}`);
  }

  return { [field]: sort.startsWith('-') ? -1 : 1 };
};

export const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
};

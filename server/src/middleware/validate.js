import AppError from '../utils/AppError.js';

export default (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const first = result.error.issues[0];
    return next(new AppError(400, `${first.path.join('.') || 'input'}: ${first.message}`));
  }
  req.body = result.data;
  next();
};

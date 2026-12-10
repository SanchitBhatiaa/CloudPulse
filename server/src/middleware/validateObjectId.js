import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

/**
 * Validates that a route parameter is a valid MongoDB ObjectId.
 * @param {string} [paramName='id']
 */
export default function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new ApiError(400, `Invalid identifier format for '${paramName}'`));
    }
    return next();
  };
}

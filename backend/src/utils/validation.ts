import { ValidationError } from '../errors/AppError.js';

/**
 * Parses and validates a positive integer route parameter.
 */
export function parsePositiveId(rawId: string, resourceName = 'resource'): number {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError(`Invalid ${resourceName} ID`);
  }
  return id;
}

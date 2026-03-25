/**
 * Soft Delete Utilities
 * Helper functions for handling soft-deleted records across the application
 */

/**
 * Get the WHERE clause to exclude soft-deleted users
 * @returns Prisma where condition: { deletedAt: null }
 */
export const getActiveSoftDeleteFilter = () => ({
  deletedAt: null,
});

/**
 * Get the WHERE clause to include only soft-deleted users
 * @returns Prisma where condition: { deletedAt: { not: null } }
 */
export const getDeletedSoftDeleteFilter = () => ({
  deletedAt: { not: null },
});

/**
 * Merge a soft delete filter with existing where conditions
 * @param existingWhere - Existing Prisma where conditions
 * @param includeDeleted - Whether to include deleted records (default: false)
 * @returns Merged where conditions
 */
export const mergeSoftDeleteFilter = (
  existingWhere: any = {},
  includeDeleted: boolean = false,
): any => {
  if (includeDeleted) {
    return existingWhere;
  }

  return {
    ...existingWhere,
    deletedAt: null,
  };
};

/**
 * Check if a record is soft-deleted
 * @param record - Record with deletedAt field
 * @returns true if record is deleted, false otherwise
 */
export const isSoftDeleted = (record: { deletedAt: Date | null }): boolean => {
  return record.deletedAt !== null;
};

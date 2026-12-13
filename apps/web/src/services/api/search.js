export const createSearchCriterion = (filterKey, operation, value) => ({
  filterKey,
  operation,
  value,
});

export const buildSearchDTO = ({
  page = 0,
  size = 10,
  criteria = [],
  sortBy,
  sortMode,
} = {}) => {
  const pagination = {
    pageNumber: page,
    recordsPerPage: size,
    status: "ON",
  };

  if (sortBy) {
    pagination.sortBy = sortBy;
  }
  if (sortMode) {
    pagination.sortMode = sortMode;
  }

  return {
    pagination,
    searchCriteriaList: criteria.filter(Boolean),
  };
};

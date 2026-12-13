export const noop = () => {};

export const clamp = (value, min, max) => {
  return Math.min(Math.max(value, min), max);
};

export const createArray = (count, factory) => {
  return Array.from({ length: count }, (_, index) => factory(index));
};
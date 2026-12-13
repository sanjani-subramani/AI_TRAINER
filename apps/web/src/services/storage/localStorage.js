export const storage = {
  get(key, fallbackValue = null) {
    const value = window.localStorage.getItem(key);
    if (value == null) {
      return fallbackValue;
    }

    try {
      return JSON.parse(value);
    }
    catch {
      return value;
    }
  },
  set(key, value) {
    const normalizedValue = typeof value === "string" ? value : JSON.stringify(value);
    window.localStorage.setItem(key, normalizedValue);
  },
  remove(key) {
    window.localStorage.removeItem(key);
  },
};
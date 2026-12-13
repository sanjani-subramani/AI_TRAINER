let backHandler = null;

export const pageBreadcrumbBackHandler = {
  set(handler) {
    backHandler = typeof handler === "function" ? handler : null;
  },
  clear() {
    backHandler = null;
  },
  run(fallback) {
    if (typeof backHandler === "function") {
      backHandler();
      return;
    }
    if (typeof fallback === "function") {
      fallback();
    }
  },
};

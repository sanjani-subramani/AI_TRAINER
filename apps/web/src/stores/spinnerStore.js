let activeCount = 0;
const listeners = new Set();

const emit = () => {
  listeners.forEach((listener) => listener());
};

export const spinnerStore = {
  getSnapshot() {
    return activeCount > 0;
  },
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  show() {
    activeCount += 1;
    emit();
  },
  hide() {
    activeCount = Math.max(0, activeCount - 1);
    emit();
  },
};

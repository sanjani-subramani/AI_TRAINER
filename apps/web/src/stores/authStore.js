const authState = {
  isAuthenticated: false,
  token: null,
};

export const authStore = {
  getState() {
    return authState;
  },
  setAuthenticated(token) {
    authState.isAuthenticated = true;
    authState.token = token;
  },
  clear() {
    authState.isAuthenticated = false;
    authState.token = null;
  },
};
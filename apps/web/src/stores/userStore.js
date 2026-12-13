const userState = {
  profile: null,
  permissions: [],
};

export const userStore = {
  getState() {
    return userState;
  },
  setProfile(profile) {
    userState.profile = profile;
  },
  setPermissions(permissions) {
    userState.permissions = Array.isArray(permissions) ? permissions : [];
  },
  clear() {
    userState.profile = null;
    userState.permissions = [];
  },
};
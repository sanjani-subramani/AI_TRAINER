import { storage } from "../services/storage/localStorage";
import { companyService } from "../services/company/companyService";
import { fileService } from "../services/file/fileService";
import defaultCompanyLogo from "../assets/images/logo.svg";

const COMPANY_PROFILE_KEY = "company_profile_data";

const getDefaultState = () => ({
  companyName: "Kodachadri chits pvt ltd",
  companyLogoSrc: defaultCompanyLogo,
});

const LEGACY_PLACEHOLDER_LOGO = "https://upload.wikimedia.org/wikipedia/commons/3/36/Logo-placeholder.png";

const loadInitialState = () => {
  const stored = storage.get(COMPANY_PROFILE_KEY, getDefaultState());
  // Older sessions cached a remote placeholder that no longer resolves.
  if (!stored?.companyLogoSrc || stored.companyLogoSrc === LEGACY_PLACEHOLDER_LOGO) {
    return { ...stored, companyLogoSrc: defaultCompanyLogo };
  }
  return stored;
};

let companyState = loadInitialState();
const listeners = new Set();

const emit = () => {
  listeners.forEach((listener) => listener());
};

export { defaultCompanyLogo };

export const companyStore = {
  getState() {
    return companyState;
  },
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  setCompanyDetails(name, logoSrc) {
    companyState = {
      ...companyState,
      companyName: name || getDefaultState().companyName,
      companyLogoSrc: logoSrc || getDefaultState().companyLogoSrc,
    };
    storage.set(COMPANY_PROFILE_KEY, companyState);
    emit();
  },
  async fetchCompanyDetails() {
    try {
      const config = await companyService.getCompanyConfig();
      if (config) {
        let logoSrc = null;
        if (config.companyLogoPath) {
          logoSrc = await fileService.getSignedUrl(config.companyLogoPath);
        }
        this.setCompanyDetails(config.companyName, logoSrc);
      }
    } catch (err) {
      console.error("Failed to load company details", err);
    }
  }
};

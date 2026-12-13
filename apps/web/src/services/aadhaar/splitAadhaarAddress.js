/**
 * Indian states and union territories for regex matching.
 */
const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Dadra and Nagar Haveli",
  "Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
  "Pondicherry",
];

const STATE_ABBREVIATIONS = {
  MP: "Madhya Pradesh",
  UP: "Uttar Pradesh",
  AP: "Andhra Pradesh",
  TN: "Tamil Nadu",
  KA: "Karnataka",
  MH: "Maharashtra",
  WB: "West Bengal",
  DL: "Delhi",
  HR: "Haryana",
  PB: "Punjab",
  GJ: "Gujarat",
  RJ: "Rajasthan",
  KL: "Kerala",
  TS: "Telangana",
  OR: "Odisha",
  JH: "Jharkhand",
  UK: "Uttarakhand",
  CG: "Chhattisgarh",
  HP: "Himachal Pradesh",
  AS: "Assam",
  BR: "Bihar",
  GA: "Goa",
};

/**
 * Checks if a string segment is a Door/House/Flat/Plot number.
 */
const isDoorNoSegment = (segment) => {
  const s = segment.trim();
  if (!s) return false;

  // Prefixed forms: "H.No. 12", "Door No 4-51", "Flat 302", "Plot No. 45", "D.No 5", etc.
  if (
    /^(?:(?:Res\.?\s*)?(?:Door|House|H|D|Flat|F|Plot|P|Site|Shop|Quarter|Qtr|Room|Bldg|Building)\s*(?:No\.?|Number|#)?|#|No\.?)\s*[:\-]?\s*[A-Za-z0-9\-\/\.\s]+$/i.test(
      s
    )
  ) {
    return true;
  }

  // Pure numeric or alphanumeric code formats: "12", "12-34", "12/34", "4-51/A", "402", "#12"
  if (/^#?\d+[A-Za-z]?(?:[\-\/]\d+[A-Za-z]?)*(?:[\-\/][A-Za-z0-9]+)?$/.test(s)) {
    return true;
  }

  return false;
};

/**
 * Checks if a string segment is a Landmark.
 */
const isLandmarkSegment = (segment) => {
  const s = segment.trim();
  if (!s) return false;

  return /^(?:Near|Opp\.?|Opposite|Behind|Beside|Adjacent\s*(?:to)?|Adj\.?|Next\s*to|In\s*front\s*of|Above|Below|Backside\s*(?:of)?)\b/i.test(
    s
  );
};

/**
 * Splits an Indian Aadhaar address string into discrete fields matching the entry form:
 * - doorNo (Res.Door No.)
 * - landmark (Land mark)
 * - address (Street)
 * - pincode (Pin code)
 * - district (District)
 * - state (State)
 * - country (Country)
 *
 * @param {string} rawAddress - Raw address string from Aadhaar OCR.
 * @param {string} knownPincode - Known pincode string if already extracted.
 * @returns {object} Split address object.
 */
export const splitAadhaarAddress = (rawAddress, knownPincode = "") => {
  if (!rawAddress || typeof rawAddress !== "string") {
    return {
      doorNo: "",
      landmark: "",
      address: "",
      pincode: knownPincode ? String(knownPincode).trim() : "",
      city: "",
      district: "",
      state: "",
      country: "India",
    };
  }

  let text = rawAddress.trim();

  // 1. Extract 6-digit pincode if present
  let pincode = knownPincode ? String(knownPincode).trim() : "";
  const pincodeMatch = text.match(/\b([1-9][0-9]{5})\b/);
  if (pincodeMatch) {
    if (!pincode) {
      pincode = pincodeMatch[1];
    }
    // Remove pincode and preceding hyphen/comma/spaces
    text = text.replace(/[\s,\-]+([1-9][0-9]{5})\b/, "").trim();
  }

  // 2. Remove C/O, S/O, W/O, D/O prefixes and relationship person name at start of address
  text = text
    .replace(
      /^(?:[CSDWcsdw]\/[Oo]|Care\s*of|Son\s*of|Wife\s*of|Daughter\s*of|Father|Husband)\s*[:\-]?\s*[^,\n;]+[,\n;]?\s*/i,
      ""
    )
    .trim();

  // 3. Remove trailing "India" if present
  text = text.replace(/[\s,\-]+India\b/i, "").trim();

  // 4. Split remaining text into comma / newline / semicolon separated segments
  let segments = text
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let state = "";
  let district = "";
  let doorNo = "";
  let landmark = "";

  // 5. Extract state (from end segments or within last segments)
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i];
    let matchedState = "";

    // Check full state names
    for (const st of INDIAN_STATES) {
      const regex = new RegExp(`\\b${st}\\b`, "i");
      if (regex.test(seg)) {
        matchedState = st;
        const remainingInSeg = seg.replace(regex, "").replace(/[\s,\-]+$/, "").trim();
        if (remainingInSeg) {
          segments[i] = remainingInSeg;
        } else {
          segments.splice(i, 1);
        }
        break;
      }
    }

    // Check state abbreviation if full name not found
    if (!matchedState) {
      for (const [abbr, fullState] of Object.entries(STATE_ABBREVIATIONS)) {
        const regex = new RegExp(`\\b${abbr}\\b`, "i");
        if (regex.test(seg)) {
          matchedState = fullState;
          const remainingInSeg = seg.replace(regex, "").replace(/[\s,\-]+$/, "").trim();
          if (remainingInSeg) {
            segments[i] = remainingInSeg;
          } else {
            segments.splice(i, 1);
          }
          break;
        }
      }
    }

    if (matchedState) {
      state = matchedState;
      break;
    }
  }

  // Clean empty segments
  segments = segments.map((s) => s.trim()).filter(Boolean);

  // 6. Extract district:
  // If there are at least 2 segments remaining, the last segment before state is typically district/city
  if (segments.length >= 2) {
    const lastSeg = segments[segments.length - 1];
    const isDoor = isDoorNoSegment(lastSeg);
    const isLm = isLandmarkSegment(lastSeg);
    if (!isDoor && !isLm) {
      district = lastSeg;
      segments.pop();
    }
  }

  // 7. Find Door Number & Landmark in remaining segments
  const remainingStreetSegments = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (!doorNo && isDoorNoSegment(seg)) {
      doorNo = seg;
    } else if (!landmark && isLandmarkSegment(seg)) {
      landmark = seg;
    } else {
      remainingStreetSegments.push(seg);
    }
  }

  // 8. The Street field takes the remaining area/street/locality
  const address = remainingStreetSegments.join(", ").trim();

  return {
    doorNo,
    landmark,
    address, // Street
    pincode,
    city: "",
    district,
    state,
    country: "India",
  };
};

export default splitAadhaarAddress;

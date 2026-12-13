import { splitAadhaarAddress } from "./splitAadhaarAddress";

export { splitAadhaarAddress };

const readMetadataField = (metadata, ...keys) => {
  for (const key of keys) {
    if (metadata?.[key] != null && metadata[key] !== "") {
      return metadata[key];
    }
  }
  return "";
};

const extractRelationPrefix = (address) => {
  if (!address) {
    return "";
  }
  const match = String(address).trim().match(/^([A-Za-z]\/[A-Za-z])\b/i);
  return match ? match[1].toUpperCase() : "";
};

const parseDob = (dateOfBirth, yearOfBirth) => {
  if (dateOfBirth) {
    return String(dateOfBirth).trim();
  }
  if (yearOfBirth) {
    return `01/01/${String(yearOfBirth).trim()}`;
  }
  return "";
};

const getAgeFromDob = (dob) => {
  if (!dob) {
    return "";
  }

  const parts = String(dob).split("/");
  const date =
    parts.length === 3
      ? new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]))
      : new Date(dob);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  const monthDelta = today.getMonth() - date.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && today.getDate() < date.getDate())) {
    age -= 1;
  }
  return String(age);
};

const formatGender = (gender) => {
  const value = String(gender || "").trim().toLowerCase();
  if (value === "male") {
    return "Male";
  }
  if (value === "female") {
    return "Female";
  }
  return gender ? String(gender) : "";
};

export const mapAadhaarMetadataToForm = (metadata) => {
  const source =
    metadata?.data && typeof metadata.data === "object" && !metadata.aadhaar_number && !metadata.aadhaarNumber
      ? metadata.data
      : metadata || {};

  const gender = formatGender(readMetadataField(source, "gender"));
  const dateOfBirth = parseDob(
    readMetadataField(source, "date_of_birth", "dateOfBirth"),
    readMetadataField(source, "year_of_birth", "yearOfBirth"),
  );
  const relationshipType = String(
    readMetadataField(source, "relationship_type", "relationshipType"),
  )
    .trim()
    .toUpperCase();
  const relationPrefix = (() => {
    const raw = (
      relationshipType || extractRelationPrefix(readMetadataField(source, "address"))
    )
      .trim()
      .toUpperCase();
    const prefixMap = { "S/O": "S/o", "D/O": "D/o", "W/O": "W/o", "C/O": "C/o" };
    return prefixMap[raw] || "";
  })();

  const rawAddress = String(readMetadataField(source, "address"));
  const rawPincode = String(readMetadataField(source, "pincode"));
  const split = splitAadhaarAddress(rawAddress, rawPincode);

  return {
    aadhaarNumber: String(readMetadataField(source, "aadhaar_number", "aadhaarNumber")).replace(/\s+/g, ""),
    name: String(readMetadataField(source, "name")).toUpperCase(),
    title: "",
    gender: gender || "",
    dateOfBirth,
    age: getAgeFromDob(dateOfBirth),
    relationPrefix: "",
    relationName: String(readMetadataField(source, "relation_name", "relationName")).toUpperCase(),
    doorNo: String(readMetadataField(source, "door_no", "doorNo")) || split.doorNo || "",
    landmark: String(readMetadataField(source, "landmark")) || split.landmark || "",
    address: split.address || rawAddress,
    pincode: String(readMetadataField(source, "pincode")) || split.pincode || "",
    city: String(readMetadataField(source, "city")) || split.city || "",
    district: String(readMetadataField(source, "district")) || split.district || "",
    state: String(readMetadataField(source, "state")) || split.state || "",
    country: "India",
  };
};

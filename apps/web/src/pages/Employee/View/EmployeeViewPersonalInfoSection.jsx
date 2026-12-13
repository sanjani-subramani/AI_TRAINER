import { useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ArticleIcon from "@mui/icons-material/Article";
import CloseIcon from "@mui/icons-material/Close";
import ImageIcon from "@mui/icons-material/Image";
import DescriptionIcon from "@mui/icons-material/Description";
import { formatCurrency } from "../../../utils/formatters";

const isImageFileUrl = (url) => /\.(png|jpe?g|webp|gif|svg|bmp)(\?|#|$)/i.test(String(url || ""));

const KycIconTile = ({ label, url, ariaLabel, onOpen }) => {
  if (!url) {
    return null;
  }
  const Icon = isImageFileUrl(url) ? ImageIcon : DescriptionIcon;
  return (
    <Stack spacing={0.75} alignItems="center">
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Box
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            onOpen();
          }
        }}
        aria-label={ariaLabel}
        sx={{
          width: 44,
          height: 44,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 1,
          border: "1px solid",
          borderColor: "divider",
          bgcolor: "grey.100",
          cursor: "pointer",
          "&:hover": { bgcolor: "grey.200" },
        }}
      >
        <Icon color="action" />
      </Box>
    </Stack>
  );
};
import { AddOtherDocumentModal, DOCUMENT_TYPE_OPTIONS } from "../PersonalInfo/AddOtherDocumentModal";
import {
  EMPLOYEE_EDIT_DENIED_TOOLTIP,
  EmployeeViewDetailItem,
  EmployeeViewEditIconButton,
  EmployeeViewSectionCard,
} from "./EmployeeViewSectionCard";
import { SectionEditModal } from "./SectionEditModal";
import { hasPermission } from "../../../utils/permissionUtils";

const ADDABLE_ADDRESS_TYPES = [
  { value: "Temporary", label: "Temporary" },
  { value: "Office", label: "Office" },
  { value: "Communication", label: "Communication" },
];

const documentTypeLabel = (docType) =>
  DOCUMENT_TYPE_OPTIONS.find((option) => option.value === docType)?.label || docType;

const addressTypeLabel = (type) => {
  const match = ADDABLE_ADDRESS_TYPES.find((option) => option.value === type);
  if (match) {
    return match.label;
  }
  const normalized = String(type ?? "").toLowerCase();
  return normalized ? normalized.charAt(0).toUpperCase() + normalized.slice(1) : "";
};

const PERSONAL_FIELDS = [
  { label: "Mobile number", key: "phoneNumber" },
  { label: "Aadhaar number", key: "aadhaarNumber" },
  { label: "Name", key: "displayName" },
  { label: "Relation", key: "relation" },
  { label: "Gender", key: "gender" },
  { label: "Date of Birth", key: "dateOfBirth" },
  { label: "Created branch", key: "baseBranch" },
  { label: "PAN number", key: "panNumber" },
  { label: "Occupation", key: "occupation" },
  { label: "Annual income", key: "annualIncome" },
  { label: "Email ID", key: "email" },
  { label: "Alternate phone number", key: "altPhoneNumber" },
];

const ADDRESS_FIELDS = [
  { label: "Res. Door No.", key: "doorNo" },
  { label: "Street", key: "address" },
  { label: "Landmark", key: "landmark" },
  { label: "City", key: "city" },
  { label: "Pin code", key: "pincode" },
  { label: "District", key: "district" },
  { label: "State", key: "state" },
  { label: "Country", key: "country" },
];

const ADDRESS_EDIT_FIELDS = [
  { key: "doorNo", label: "Door No.", required: true },
  { key: "address", label: "Street", sm: 12, required: true },
  { key: "landmark", label: "Landmark", required: true },
  { key: "city", label: "City", required: true },
  { key: "pincode", label: "Pin code", numeric: true, required: true },
  { key: "district", label: "District", required: true },
  { key: "state", label: "State", required: true },
  { key: "country", label: "Country", required: true },
];

const EMPLOYMENT_FIELDS = [
  { label: "Type of employment", key: "employmentType" },
  { label: "Company / Department", key: "companyOrDepartment" },
  { label: "Designation", key: "designation" },
  { label: "CTC", key: "ctc" },
  { label: "Net salary", key: "netSalary" },
];

const EMPLOYMENT_EDIT_FIELDS = [
  {
    key: "employmentType",
    label: "Type of employment",
    type: "select",
    options: [
      { value: "Private", label: "Private" },
      { value: "Government", label: "Government" },
      { value: "Other", label: "Other" },
    ],
  },
  { key: "companyOrDepartment", label: "Company / Department" },
  { key: "designation", label: "Designation" },
  { key: "ctc", label: "CTC", numeric: true },
  { key: "netSalary", label: "Net salary", numeric: true },
];

const BUSINESS_FIELDS = [
  { label: "Firm Name", key: "firm" },
  { label: "Nature of business", key: "nature" },
  { label: "Annual turnover", key: "turnOver" },
  { label: "GST number", key: "gstNumber" },
  { label: "Document type", key: "documentType" },
];

const BUSINESS_EDIT_FIELDS = [
  { key: "firm", label: "Firm Name" },
  { key: "nature", label: "Nature of business" },
  { key: "turnOver", label: "Annual turnover", numeric: true },
  { key: "gstNumber", label: "GST number" },
];

const OTHER_OCCUPATION_FIELDS = [
  { label: "Occupation", key: "occupation" },
  { label: "Nature of occupation", key: "nature" },
  { label: "Annual turnover", key: "turnOver" },
  { label: "Document type", key: "documentType" },
];

const OTHER_OCCUPATION_EDIT_FIELDS = [
  { key: "occupation", label: "Occupation" },
  { key: "nature", label: "Nature of occupation" },
  { key: "turnOver", label: "Annual turnover", numeric: true },
];

const PERSONAL_INFO_EDIT_FIELDS = [
  {
    key: "salutation",
    label: "Title",
    type: "select",
    options: [
      { value: "Mr", label: "Mr" },
      { value: "Ms", label: "Ms" },
      { value: "Mrs", label: "Mrs" },
      { value: "Miss", label: "Miss" },
    ],
  },
  { key: "name", label: "Name" },
  {
    key: "gender",
    label: "Gender",
    type: "select",
    options: [
      { value: "Male", label: "Male" },
      { value: "Female", label: "Female" },
    ],
  },
  {
    key: "relationPrefix",
    label: "Relation",
    type: "select",
    options: [
      { value: "S/o", label: "S/o" },
      { value: "D/o", label: "D/o" },
      { value: "W/o", label: "W/o" },
      { value: "C/o", label: "C/o" },
    ],
  },
  { key: "relationName", label: "Relation Name" },
  { key: "dob", label: "Date of Birth", type: "date" },
  { key: "aadhaarNumber", label: "Aadhaar number", numeric: true, exactLength: 12 },
  { key: "panNumber", label: "PAN number" },
  {
    key: "occupationType",
    label: "Occupation",
    type: "select",
    options: [
      { value: "Employee", label: "Employee" },
      { value: "Business", label: "Business" },
      { value: "Other", label: "Other" },
    ],
  },
  { key: "annualIncome", label: "Annual income", numeric: true },
  { key: "email", label: "Email ID" },
  { key: "altPhoneNumber", label: "Alternate phone number", numeric: true },
  { key: "baseBranch", label: "Created branch" },
];

const maskAadhaar = (value) => {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (digits.length < 12) {
    return digits;
  }
  return `${"*".repeat(8)}${digits.slice(8, 12)}`;
};

const maskPan = (value) => {
  const pan = String(value ?? "").trim();
  if (pan.length < 10) {
    return pan;
  }
  return `${"*".repeat(6)}${pan.slice(6, 10)}`;
};

const formatPhoneNumber = (value) => {
  const digits = String(value ?? "").replace(/\D/g, "").slice(-10);
  return digits ? `+91 ${digits}` : "";
};

const formatDisplayName = (personalInfo) => {
  const name = String(personalInfo?.name ?? "").trim();
  if (!name) {
    return "";
  }
  const salutation = String(personalInfo?.salutation ?? "").replace(/\.$/, "").trim();
  const upperName = name.toUpperCase();
  return salutation ? `${salutation}. ${upperName}` : upperName;
};

const formatIncome = (value) => {
  if (value === undefined || value === null || value === "") {
    return "";
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) ? formatCurrency(numeric) : String(value);
};

const formatFieldValue = (field, personalInfo) => {
  if (field.key === "phoneNumber") {
    return formatPhoneNumber(personalInfo?.phoneNumber);
  }
  if (field.key === "aadhaarNumber") {
    return maskAadhaar(personalInfo?.aadhaarNumber);
  }
  if (field.key === "displayName") {
    return formatDisplayName(personalInfo);
  }
  if (field.key === "relation") {
    return personalInfo?.relationName;
  }
  if (field.key === "panNumber") {
    return maskPan(personalInfo?.panNumber);
  }
  if (field.key === "annualIncome") {
    return formatIncome(personalInfo?.annualIncome);
  }
  if (field.key === "altPhoneNumber") {
    return formatPhoneNumber(personalInfo?.altPhoneNumber);
  }
  return personalInfo?.[field.key];
};

const buildPersonalInfoMutator = (values) => (individual) => {
  individual.salutation = values.salutation;
  individual.name = values.name;
  individual.gender = values.gender;
  individual.relation = values.relationPrefix;
  individual.relationName = values.relationName;
  individual.dob = values.dob || individual.dob;
  individual.baseBranch = values.baseBranch;
  individual.email = values.email;
  individual.altPhoneNumber = values.altPhoneNumber ? [values.altPhoneNumber] : [];
  individual.occupation = individual.occupation || {};
  individual.occupation.type = values.occupationType;
  individual.occupation.annualIncome = values.annualIncome ? Number(values.annualIncome) : 0;

  individual.document = Array.isArray(individual.document) ? individual.document : [];
  if (values.aadhaarNumber) {
    const aadhaarIndex = individual.document.findIndex((doc) =>
      ["AADHAR", "AADHAAR"].includes(String(doc.type || "").toUpperCase())
    );
    if (aadhaarIndex >= 0) {
      individual.document[aadhaarIndex] = { ...individual.document[aadhaarIndex], number: values.aadhaarNumber };
    } else {
      individual.document.push({ type: "AADHAR", number: values.aadhaarNumber, location: "" });
    }
  }
  const panIndex = individual.document.findIndex((doc) => doc.type === "PAN");
  if (values.panNumber) {
    if (panIndex >= 0) {
      individual.document[panIndex] = { ...individual.document[panIndex], number: values.panNumber };
    } else {
      individual.document.push({ type: "PAN", number: values.panNumber, location: "" });
    }
  }
  return individual;
};

const buildAddressMutator = (addressType, values) => (individual) => {
  individual.address = Array.isArray(individual.address) ? individual.address : [];
  const index = individual.address.findIndex((entry) => entry.type === addressType);
  const updated = {
    type: addressType,
    doorNo: values.doorNo,
    address: values.address,
    landmark: values.landmark,
    city: values.city,
    pincode: values.pincode,
    district: values.district,
    state: values.state,
    country: values.country,
  };
  if (index >= 0) {
    individual.address[index] = updated;
  } else {
    individual.address.push(updated);
  }
  return individual;
};

const buildEmploymentMutator = (occupationType, values) => (individual) => {
  individual.occupation = individual.occupation || {};
  if (occupationType === "Business") {
    individual.occupation.businessDetails = {
      ...(individual.occupation.businessDetails || {}),
      firm: values.firm,
      nature: values.nature,
      turnOver: values.turnOver ? Number(values.turnOver) : 0,
      gstNumber: values.gstNumber,
    };
  } else if (occupationType === "Other") {
    individual.occupation.otherDetails = {
      ...(individual.occupation.otherDetails || {}),
      occupation: values.occupation,
      nature: values.nature,
      turnOver: values.turnOver ? Number(values.turnOver) : 0,
    };
  } else {
    individual.occupation.employeeDetails = {
      ...(individual.occupation.employeeDetails || {}),
      type: values.employmentType,
      compOrDept: values.companyOrDepartment,
      designation: values.designation,
      ctc: values.ctc ? Number(values.ctc) : 0,
      netSalary: values.netSalary ? Number(values.netSalary) : 0,
    };
  }
  return individual;
};

export const EmployeeViewPersonalInfoSection = ({
  personalInfo,
  isLoading = false,
  error = "",
  onSaveSection,
}) => {
  const [activeEditor, setActiveEditor] = useState(null);
  const [isAddDocumentOpen, setIsAddDocumentOpen] = useState(false);
  const [documentError, setDocumentError] = useState("");
  const [previewDoc, setPreviewDoc] = useState(null);

  const personalFields = PERSONAL_FIELDS.map((field) => ({
    ...field,
    value: formatFieldValue(field, personalInfo),
  })).filter((field) => field.value);

  const addressDetails = personalInfo?.addressDetails;
  const addressFields = addressDetails
    ? ADDRESS_FIELDS.map((field) => ({
        ...field,
        value: addressDetails[field.key] ? String(addressDetails[field.key]) : "",
      })).filter((field) => field.value)
    : personalInfo?.address
    ? [{ label: "Address", key: "fullAddress", value: personalInfo.address }]
    : [];

  const additionalAddressBlocks = (personalInfo?.additionalAddresses || []).map((addr) => ({
    type: addr.type,
    raw: addr,
    fields: ADDRESS_FIELDS.map((field) => ({
      ...field,
      value: addr[field.key] ? String(addr[field.key]) : "",
    })).filter((field) => field.value),
  })).filter((block) => block.fields.length > 0);

  const primaryAddressType = addressDetails?.type || "Permanent";
  const existingAddressTypes = [primaryAddressType, ...additionalAddressBlocks.map((block) => block.type)];
  const addableAddressTypes = ADDABLE_ADDRESS_TYPES.filter(
    (option) => !existingAddressTypes.includes(option.value),
  );
  const addressTypeBeingEdited = activeEditor?.startsWith("address:")
    ? activeEditor.slice("address:".length)
    : null;
  const editingAddressBlock =
    addressTypeBeingEdited === primaryAddressType
      ? addressDetails
      : additionalAddressBlocks.find((block) => block.type === addressTypeBeingEdited)?.raw;

  const occupationType = personalInfo?.occupationType;
  const employmentSectionTitle =
    occupationType === "Other"
      ? "Other occupation Details"
      : occupationType === "Business"
      ? "Business Details"
      : "Employment details";
  const employmentSource =
    occupationType === "Business"
      ? personalInfo?.businessDetails
      : occupationType === "Other"
      ? personalInfo?.otherOccupationDetails
      : personalInfo?.employmentDetails;
  const employmentFieldConfig =
    occupationType === "Business" ? BUSINESS_FIELDS : occupationType === "Other" ? OTHER_OCCUPATION_FIELDS : EMPLOYMENT_FIELDS;
  const employmentEditFieldConfig =
    occupationType === "Business" ? BUSINESS_EDIT_FIELDS : occupationType === "Other" ? OTHER_OCCUPATION_EDIT_FIELDS : EMPLOYMENT_EDIT_FIELDS;
  const employmentFields = employmentSource
    ? employmentFieldConfig.map((field) => {
        const rawValue = employmentSource[field.key];
        const formatted =
          field.key === "ctc" || field.key === "netSalary" || field.key === "turnOver"
            ? formatIncome(rawValue)
            : rawValue
            ? String(rawValue)
            : "";
        return { ...field, value: formatted };
      }).filter((field) => field.value)
    : [];

  // Edit controls are shown whenever the section supports editing, but only enabled with employee-edit.
  const isEditable = typeof onSaveSection === "function";
  const canEdit = isEditable && hasPermission("employee-edit");

  const handleSave = async (mutator) => {
    await onSaveSection(mutator);
  };

  const handleAddKycDocument = async (docType, file) => {
    setDocumentError("");
    try {
      const memberId = personalInfo?.memberId;
      if (!memberId) {
        throw new Error("Member is not loaded yet.");
      }
      const { fileService } = await import("../../../services/file/fileService");
      const uploadResult = await fileService.uploadFile(memberId, `kyc_${docType.toLowerCase()}`, file);
      const fileUrl = uploadResult?.fileUrl || "";
      await onSaveSection((individual) => {
        individual.document = Array.isArray(individual.document) ? individual.document : [];
        individual.document.push({ type: docType, number: "NA", location: fileUrl });
        return individual;
      });
    } catch (uploadError) {
      setDocumentError(uploadError?.message || "Failed to upload document.");
    } finally {
      setIsAddDocumentOpen(false);
    }
  };

  if (error) {
    return (
      <EmployeeViewSectionCard title="Personal information">
        <Typography variant="body2" color="error">
          {error}
        </Typography>
      </EmployeeViewSectionCard>
    );
  }

  if (isLoading && !personalInfo) {
    return (
      <EmployeeViewSectionCard title="Personal information">
        <Typography variant="body2" color="text.secondary">
          Loading personal information...
        </Typography>
      </EmployeeViewSectionCard>
    );
  }

  if (
    personalFields.length === 0 &&
    addressFields.length === 0 &&
    additionalAddressBlocks.length === 0 &&
    employmentFields.length === 0
  ) {
    return (
      <EmployeeViewSectionCard title="Personal information">
        <Typography variant="body2" color="text.secondary">
          No personal information available.
        </Typography>
      </EmployeeViewSectionCard>
    );
  }

  return (
    <Stack spacing={2.75}>
      {personalFields.length > 0 ? (
        <EmployeeViewSectionCard
          title="Personal information"
          action={
            isEditable ? (
              <EmployeeViewEditIconButton
                disabled={!canEdit}
                aria-label="Edit personal information"
                onClick={() => setActiveEditor("personal")}
              />
            ) : null
          }
        >
          <Grid container rowSpacing={2} columnSpacing={2}>
            {personalFields.map((field) => (
              <Grid item xs={12} sm={6} md={3} key={field.key}>
                <EmployeeViewDetailItem
                  label={field.key === "relation" ? personalInfo?.relationPrefix || "Relation" : field.label}
                  value={field.value}
                />
              </Grid>
            ))}
          </Grid>
        </EmployeeViewSectionCard>
      ) : null}

      {addressFields.length > 0 ? (
        <EmployeeViewSectionCard
          title="Address details"
          action={
            isEditable ? (
              <Stack direction="row" spacing={1.5} alignItems="center">
                {addableAddressTypes.length > 0 ? (
                  <Tooltip title={!canEdit ? EMPLOYEE_EDIT_DENIED_TOOLTIP : ""}>
                    <span>
                      <Select
                        displayEmpty
                        disabled={!canEdit}
                        value=""
                        onChange={(event) => {
                          const type = event.target.value;
                          if (type) {
                            setActiveEditor(`address:${type}`);
                          }
                        }}
                        renderValue={() => "Add Address"}
                        inputProps={{ "aria-label": "Add Address" }}
                        sx={{
                          height: 26,
                          fontSize: 12,
                          fontWeight: 600,
                          textTransform: "none",
                          color: "#072e77",
                          border: "1px solid #072e77",
                          borderRadius: "5px",
                          "&:hover": { backgroundColor: "rgba(7, 46, 119, 0.04)" },
                          "& .MuiOutlinedInput-notchedOutline": { border: "none" },
                          "& .MuiSelect-select": { py: 0, px: 1.5, display: "flex", alignItems: "center" },
                          "& .MuiSelect-icon": { color: "#072e77" },
                          "&.Mui-disabled": { color: "#B0B0B0", borderColor: "#B0B0B0" },
                          "&.Mui-disabled .MuiSelect-icon": { color: "#B0B0B0" },
                        }}
                      >
                        {addableAddressTypes.map((option) => (
                          <MenuItem key={option.value} value={option.value}>
                            {option.label}
                          </MenuItem>
                        ))}
                      </Select>
                    </span>
                  </Tooltip>
                ) : null}
                <EmployeeViewEditIconButton
                  disabled={!canEdit}
                  aria-label="Edit address details"
                  onClick={() => setActiveEditor(`address:${primaryAddressType}`)}
                />
              </Stack>
            ) : null
          }
        >
          <Grid container rowSpacing={2} columnSpacing={2}>
            {addressFields.map((field) => (
              <Grid
                item
                xs={12}
                sm={field.key === "fullAddress" ? 12 : 6}
                md={field.key === "fullAddress" ? 12 : 3}
                key={field.key}
              >
                <EmployeeViewDetailItem label={field.label} value={field.value} />
              </Grid>
            ))}
          </Grid>
        </EmployeeViewSectionCard>
      ) : null}

      {additionalAddressBlocks.map((block) => (
        <EmployeeViewSectionCard
          key={block.type}
          title={`${addressTypeLabel(block.type)} address details`}
          action={
            isEditable ? (
              <EmployeeViewEditIconButton
                disabled={!canEdit}
                aria-label={`Edit ${block.type} address`}
                onClick={() => setActiveEditor(`address:${block.type}`)}
              />
            ) : null
          }
        >
          <Grid container rowSpacing={2} columnSpacing={2}>
            {block.fields.map((field) => (
              <Grid item xs={12} sm={6} md={3} key={field.key}>
                <EmployeeViewDetailItem label={field.label} value={field.value} />
              </Grid>
            ))}
          </Grid>
        </EmployeeViewSectionCard>
      ))}

      {employmentFields.length > 0 ? (
        <EmployeeViewSectionCard
          title={employmentSectionTitle}
          action={
            isEditable ? (
              <EmployeeViewEditIconButton
                disabled={!canEdit}
                aria-label={`Edit ${employmentSectionTitle}`}
                onClick={() => setActiveEditor("employment")}
              />
            ) : null
          }
        >
          <Grid container rowSpacing={2} columnSpacing={2}>
            {employmentFields.map((field) => (
              <Grid item xs={12} sm={6} md={3} key={field.key}>
                <EmployeeViewDetailItem label={field.label} value={field.value} />
              </Grid>
            ))}
          </Grid>
        </EmployeeViewSectionCard>
      ) : null}

      {(personalInfo?.profilePhotoUrl ||
        personalInfo?.signatureUrl ||
        personalInfo?.aadhaarFileUrl ||
        personalInfo?.panFileUrl ||
        (personalInfo?.otherDocuments || []).length > 0 ||
        isEditable) ? (
        <EmployeeViewSectionCard
          title="KYC information"
          action={
            isEditable ? (
              <Tooltip title={!canEdit ? EMPLOYEE_EDIT_DENIED_TOOLTIP : ""}>
                <span>
                  <Button
                    variant="outlined"
                    size="small"
                    disabled={!canEdit}
                    endIcon={<AddIcon fontSize="small" />}
                    onClick={() => setIsAddDocumentOpen(true)}
                    sx={{
                      textTransform: "none",
                      fontSize: 12,
                      fontWeight: 600,
                      height: 26,
                      borderRadius: "5px",
                      color: "#072e77",
                      borderColor: "#072e77",
                      "&:hover": { borderColor: "#072e77", backgroundColor: "rgba(7, 46, 119, 0.04)" },
                    }}
                  >
                    Add documents
                  </Button>
                </span>
              </Tooltip>
            ) : null
          }
        >
          {documentError ? (
            <Typography variant="body2" color="error" sx={{ mb: 2 }}>
              {documentError}
            </Typography>
          ) : null}
          <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
            <KycIconTile
              label="Profile Photo"
              url={personalInfo?.profilePhotoUrl}
              ariaLabel="View profile photo"
              onOpen={() => setPreviewDoc({ title: "Profile Photo", url: personalInfo.profilePhotoUrl })}
            />
            <KycIconTile
              label="Signature"
              url={personalInfo?.signatureUrl}
              ariaLabel="View signature"
              onOpen={() => setPreviewDoc({ title: "Signature", url: personalInfo.signatureUrl })}
            />
            <KycIconTile
              label="Aadhaar"
              url={personalInfo?.aadhaarFileUrl}
              ariaLabel="View Aadhaar document"
              onOpen={() => setPreviewDoc({ title: "Aadhaar", url: personalInfo.aadhaarFileUrl })}
            />
            <KycIconTile
              label="PAN"
              url={personalInfo?.panFileUrl}
              ariaLabel="View PAN document"
              onOpen={() => setPreviewDoc({ title: "PAN", url: personalInfo.panFileUrl })}
            />
            {(personalInfo?.otherDocuments || []).map((doc) => {
              const docUrl = doc.resolvedUrl || doc.location;
              return docUrl ? (
                <KycIconTile
                  key={doc.type}
                  label={documentTypeLabel(doc.type)}
                  url={docUrl}
                  ariaLabel={`View ${documentTypeLabel(doc.type)} document`}
                  onOpen={() => setPreviewDoc({ title: documentTypeLabel(doc.type), url: docUrl })}
                />
              ) : (
                <Stack spacing={0.5} key={doc.type}>
                  <Typography variant="caption" color="text.secondary">
                    {documentTypeLabel(doc.type)}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#222B45", fontWeight: 600 }}>
                    -
                  </Typography>
                </Stack>
              );
            })}
          </Stack>
        </EmployeeViewSectionCard>
      ) : null}

      {canEdit ? (
        <>
          <SectionEditModal
            open={activeEditor === "personal"}
            title="Edit personal information"
            fields={PERSONAL_INFO_EDIT_FIELDS}
            initialValues={{
              salutation: personalInfo?.salutation,
              name: personalInfo?.name,
              gender: personalInfo?.gender,
              relationPrefix: personalInfo?.relationPrefix,
              relationName: personalInfo?.relationName,
              dob: personalInfo?.dob,
              aadhaarNumber: personalInfo?.aadhaarNumber,
              panNumber: personalInfo?.panNumber,
              occupationType: personalInfo?.occupationType,
              annualIncome: personalInfo?.annualIncome,
              email: personalInfo?.email,
              altPhoneNumber: personalInfo?.altPhoneNumber,
              baseBranch: personalInfo?.baseBranch,
            }}
            onClose={() => setActiveEditor(null)}
            onSave={(values) => handleSave(buildPersonalInfoMutator(values))}
          />

          <SectionEditModal
            open={Boolean(addressTypeBeingEdited)}
            title={
              editingAddressBlock
                ? `Edit ${addressTypeLabel(addressTypeBeingEdited)} address`
                : `Add ${addressTypeLabel(addressTypeBeingEdited)} address`
            }
            fields={ADDRESS_EDIT_FIELDS}
            initialValues={editingAddressBlock || {}}
            onClose={() => setActiveEditor(null)}
            onSave={(values) => handleSave(buildAddressMutator(addressTypeBeingEdited, values))}
          />

          <SectionEditModal
            open={activeEditor === "employment"}
            title={`Edit ${employmentSectionTitle}`}
            fields={employmentEditFieldConfig}
            initialValues={employmentSource || {}}
            onClose={() => setActiveEditor(null)}
            onSave={(values) => handleSave(buildEmploymentMutator(occupationType, values))}
          />

          <AddOtherDocumentModal
            open={isAddDocumentOpen}
            usedTypes={(personalInfo?.otherDocuments || []).map((doc) => doc.type)}
            onClose={() => setIsAddDocumentOpen(false)}
            onSave={handleAddKycDocument}
          />
        </>
      ) : null}

      <Dialog
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: "12px", overflow: "hidden" } }}
      >
        <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <ArticleIcon color="primary" />
            <Typography variant="subtitle1" fontWeight={600}>
              {previewDoc?.title || "Document Preview"}
            </Typography>
          </Stack>
          <IconButton size="small" onClick={() => setPreviewDoc(null)} aria-label="Close preview">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent
          dividers
          sx={{
            p: previewDoc?.url && !isImageFileUrl(previewDoc.url) ? 0 : 2,
            minHeight: 260,
            bgcolor: "grey.50",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {previewDoc?.url ? (
            isImageFileUrl(previewDoc.url) ? (
              <Box
                component="img"
                src={previewDoc.url}
                alt={previewDoc.title}
                sx={{ maxWidth: "100%", maxHeight: "65vh", objectFit: "contain", borderRadius: "6px" }}
              />
            ) : (
              <Box
                component="iframe"
                src={previewDoc.url}
                title={previewDoc.title}
                sx={{ width: "100%", height: "65vh", minHeight: 400, border: "none", display: "block" }}
              />
            )
          ) : null}
        </DialogContent>
      </Dialog>
    </Stack>
  );
};

export default EmployeeViewPersonalInfoSection;

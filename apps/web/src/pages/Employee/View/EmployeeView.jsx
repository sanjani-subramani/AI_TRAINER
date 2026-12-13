import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Alert, Backdrop, Box, Stack, Typography } from "@mui/material";
import { pageBreadcrumbBackHandler } from "../../../components/shared/PageBreadcrumb/pageBreadcrumbBackHandler";
import { ToastMessage } from "../../../components/shared/ToastMessage";
import { campaignService } from "../../../services/campaign/campaignService";
import { employeeService } from "../../../services/employee/employeeService";
import { mapMemberDetailToPersonalInfo, memberService, toTenDigitPhone } from "../../../services/member/memberService";
import { ROUTES } from "../../../utils/constants";
import EmployeeViewDetailsSection from "./EmployeeViewDetailsSection";
import EmployeeViewHeaderSection from "./EmployeeViewHeaderSection";
import EmployeeViewLeadsSection from "./EmployeeViewLeadsSection";
import EmployeeViewPersonalInfoSection from "./EmployeeViewPersonalInfoSection";
import EmployeeViewTabsSection, {
  DEFAULT_EMPLOYEE_VIEW_TAB,
} from "./EmployeeViewTabsSection";

const LEAD_PAGE_SIZE = 10;
const SUCCESS_TOAST = {
  title: "Saved Successfully",
  body: "Your changes have been saved successfully",
};

export const EmployeeView = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const fromPath = location.state?.from || ROUTES.employeeList;
  const employeeFromState = location.state?.employee;
  const [employee, setEmployee] = useState(employeeFromState || null);
  const [leads, setLeads] = useState([]);
  const [leadTotal, setLeadTotal] = useState(0);
  const [leadPage, setLeadPage] = useState(0);
  const [isLoadingEmployee, setIsLoadingEmployee] = useState(!employeeFromState);
  const [isLoadingLeads, setIsLoadingLeads] = useState(true);
  const [isLoadingPersonalInfo, setIsLoadingPersonalInfo] = useState(false);
  const [employeeError, setEmployeeError] = useState("");
  const [leadError, setLeadError] = useState("");
  const [personalInfoError, setPersonalInfoError] = useState("");
  const [personalInfo, setPersonalInfo] = useState(null);
  const [rawMemberDetail, setRawMemberDetail] = useState(null);
  const [resolvedDocUrls, setResolvedDocUrls] = useState({
    profilePhotoUrl: "",
    signatureUrl: "",
    aadhaarFileUrl: "",
    panFileUrl: "",
    otherDocuments: [],
  });
  const [activeTab, setActiveTab] = useState(DEFAULT_EMPLOYEE_VIEW_TAB);
  const [successToast, setSuccessToast] = useState(null);
  const leadsRequestIdRef = useRef(0);

  useEffect(() => {
    if (!successToast) {
      return undefined;
    }
    const timer = setTimeout(() => setSuccessToast(null), 5000);
    return () => clearTimeout(timer);
  }, [successToast]);

  const handleBack = useCallback(() => {
    navigate(fromPath);
  }, [fromPath, navigate]);

  useEffect(() => {
    pageBreadcrumbBackHandler.set(handleBack);
    return () => pageBreadcrumbBackHandler.clear();
  }, [handleBack]);

  const loadEmployee = useCallback(
    async ({ showLoading = true } = {}) => {
      if (!id) {
        setIsLoadingEmployee(false);
        setEmployeeError("Employee not found.");
        return;
      }

      if (showLoading && !employeeFromState) {
        setIsLoadingEmployee(true);
      }
      setEmployeeError("");

      try {
        const result = await employeeService.getEmployeeById(id);
        if (result) {
          setEmployee(result);
        } else if (!employeeFromState) {
          setEmployeeError("Employee not found.");
        }
      } catch (error) {
        if (!employeeFromState) {
          setEmployeeError(error?.message || "Failed to load employee details.");
        }
      } finally {
        if (showLoading) {
          setIsLoadingEmployee(false);
        }
      }
    },
    [id, employeeFromState],
  );

  useEffect(() => {
    loadEmployee();
  }, [loadEmployee]);

  useEffect(() => {
    if (!id) {
      setLeads([]);
      setLeadTotal(0);
      setIsLoadingLeads(false);
      return undefined;
    }

    const requestId = leadsRequestIdRef.current + 1;
    leadsRequestIdRef.current = requestId;
    let isMounted = true;

    const loadLeads = async () => {
      setIsLoadingLeads(true);
      setLeadError("");
      try {
        const result = await campaignService.getLeadsByEmployee(id, {
          page: leadPage,
          size: LEAD_PAGE_SIZE,
        });
        if (!isMounted || requestId !== leadsRequestIdRef.current) {
          return;
        }
        setLeads(result.rows ?? []);
        setLeadTotal(result.total ?? 0);
      } catch (error) {
        if (!isMounted || requestId !== leadsRequestIdRef.current) {
          return;
        }
        setLeads([]);
        setLeadTotal(0);
        setLeadError(error?.message || "Failed to load employee leads.");
      } finally {
        if (isMounted && requestId === leadsRequestIdRef.current) {
          setIsLoadingLeads(false);
        }
      }
    };

    loadLeads();
    return () => {
      isMounted = false;
    };
  }, [id, leadPage]);

  const loadPersonalInfo = useCallback(async (memberId, { showLoading = true } = {}) => {
    if (!memberId) {
      setPersonalInfo(null);
      setRawMemberDetail(null);
      setPersonalInfoError("");
      setIsLoadingPersonalInfo(false);
      return;
    }

    if (showLoading) {
      setIsLoadingPersonalInfo(true);
    }
    setPersonalInfoError("");
    try {
      const result = await memberService.getMemberFullDetails(memberId);
      setRawMemberDetail(result);
      const mapped = result && Object.keys(result).length > 0 ? mapMemberDetailToPersonalInfo(result) : null;
      setPersonalInfo(mapped);
      if (!mapped) {
        setPersonalInfoError("Personal information not found.");
      }
    } catch (error) {
      setPersonalInfo(null);
      setRawMemberDetail(null);
      setPersonalInfoError(error?.message || "Failed to load personal information.");
    } finally {
      if (showLoading) {
        setIsLoadingPersonalInfo(false);
      }
    }
  }, []);

  useEffect(() => {
    loadPersonalInfo(employee?.memberId);
  }, [employee?.memberId, loadPersonalInfo]);

  const handleSaveMemberSection = useCallback(
    async (mutateIndividual) => {
      const memberId = rawMemberDetail?.id || employee?.memberId;
      if (!memberId || !rawMemberDetail) {
        throw new Error("Member data is not loaded yet.");
      }

      const digits = toTenDigitPhone(rawMemberDetail.phoneNumber || employee?.phoneNumber);
      const currentIndividual = JSON.parse(JSON.stringify(rawMemberDetail.individualMemberAccount || {}));
      const nextIndividual = mutateIndividual(currentIndividual);

      await memberService.updateMember(memberId, {
        id: memberId,
        phoneNumber: digits,
        type: "Individual",
        memberAccount: rawMemberDetail.memberAccount || {
          phoneNumber: digits,
          isPrimary: true,
          accType: "INDIVIDUAL",
        },
        individualMemberAccount: nextIndividual,
      });

      await loadPersonalInfo(memberId, { showLoading: false });
      setSuccessToast(SUCCESS_TOAST);
    },
    [rawMemberDetail, employee?.memberId, employee?.phoneNumber, loadPersonalInfo],
  );

  const handleEmployeeStatusChanged = useCallback(async () => {
    await loadEmployee({ showLoading: false });
    setSuccessToast(SUCCESS_TOAST);
  }, [loadEmployee]);

  useEffect(() => {
    let isMounted = true;

    if (!personalInfo) {
      setResolvedDocUrls({ profilePhotoUrl: "", signatureUrl: "", aadhaarFileUrl: "", panFileUrl: "", otherDocuments: [] });
      return undefined;
    }

    const resolveUrls = async () => {
      const { fileService } = await import("../../../services/file/fileService");
      const resolve = (rawUrl) =>
        rawUrl ? fileService.getSignedUrl(rawUrl).then((url) => url || rawUrl).catch(() => rawUrl) : Promise.resolve("");

      const [photoUrl, signatureUrl, aadhaarFileUrl, panFileUrl, otherDocuments] = await Promise.all([
        resolve(personalInfo.profilePhotoUrl),
        resolve(personalInfo.signatureUrl),
        resolve(personalInfo.aadhaarFileUrl),
        resolve(personalInfo.panFileUrl),
        Promise.all(
          (personalInfo.otherDocuments || []).map(async (doc) => ({
            ...doc,
            resolvedUrl: await resolve(doc.location),
          })),
        ),
      ]);
      if (isMounted) {
        setResolvedDocUrls({
          profilePhotoUrl: photoUrl || "",
          signatureUrl: signatureUrl || "",
          aadhaarFileUrl: aadhaarFileUrl || "",
          panFileUrl: panFileUrl || "",
          otherDocuments,
        });
      }
    };

    resolveUrls();
    return () => {
      isMounted = false;
    };
  }, [personalInfo]);

  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        bgcolor: "grey.100",
        display: "flex",
        flexDirection: "column",
        px: { xs: 2, md: 3 },
        pb: 3,
        pt: 1,
        zoom: 1.15,
      }}
    >
      <Stack spacing={2.75}>
        {employeeError ? <Alert severity="error">{employeeError}</Alert> : null}
        {isLoadingEmployee && !employee ? (
          <Typography variant="body2" color="text.secondary">
            Loading employee details...
          </Typography>
        ) : null}
        {employee ? (
          <>
            <Box>
              <EmployeeViewHeaderSection
                employee={employee}
                personalInfo={personalInfo}
                leadCount={leadTotal}
                profilePhotoUrl={resolvedDocUrls.profilePhotoUrl}
                signatureUrl={resolvedDocUrls.signatureUrl}
                onSaveSection={handleSaveMemberSection}
              />
              <EmployeeViewTabsSection activeTab={activeTab} onTabChange={setActiveTab} />
            </Box>
            {activeTab === "personal-information" ? (
              <EmployeeViewPersonalInfoSection
                personalInfo={{
                  ...personalInfo,
                  profilePhotoUrl: resolvedDocUrls.profilePhotoUrl,
                  signatureUrl: resolvedDocUrls.signatureUrl,
                  aadhaarFileUrl: resolvedDocUrls.aadhaarFileUrl,
                  panFileUrl: resolvedDocUrls.panFileUrl,
                  otherDocuments: resolvedDocUrls.otherDocuments,
                }}
                isLoading={isLoadingPersonalInfo}
                error={personalInfoError}
                onSaveSection={handleSaveMemberSection}
              />
            ) : null}
            {activeTab === "employee-details" ? (
              <EmployeeViewDetailsSection
                employee={employee}
                employeeName={personalInfo?.name}
                employeePhoneNumber={personalInfo?.phoneNumber}
                onStatusChanged={handleEmployeeStatusChanged}
              />
            ) : null}
            {activeTab === "lead-list" ? (
              <EmployeeViewLeadsSection
                rows={leads}
                total={leadTotal}
                page={leadPage}
                pageSize={LEAD_PAGE_SIZE}
                isLoading={isLoadingLeads}
                error={leadError}
                onPageChange={setLeadPage}
              />
            ) : null}
          </>
        ) : null}
      </Stack>
      {successToast ? (
        <Backdrop open sx={{ zIndex: (theme) => theme.zIndex.modal }}>
          <ToastMessage messageTitle={successToast.title} messageBody={successToast.body} />
        </Backdrop>
      ) : null}
    </Box>
  );
};

export default EmployeeView;

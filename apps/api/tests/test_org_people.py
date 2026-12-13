"""Contract + rule tests: company, branches, departments, pincode, page config, files, employees, members."""
from __future__ import annotations

import uuid


def search(criteria=(), page=0, size=20, **pag):
    return {"pagination": {"pageNumber": page, "recordsPerPage": size, "status": "ON", **pag},
            "searchCriteriaList": [{"filterKey": k, "operation": o, "value": v} for k, o, v in criteria]}


# ------------------------------------------------------------------ company and org
def test_company_get_and_save(client, admin, fresh_sandbox):
    res = client.get("/api/v1/company-configs/get", headers=admin)
    body = res.json()
    assert res.status_code == 200 and body["success"] is True
    cfg = body["data"]
    assert cfg["companyName"] == "Practice Chits Pvt Ltd" and "lastModifiedOn" in cfg
    cfg["companyCity"] = "Hassan"
    cfg["seExpDate"] = "2027-03-31"
    saved = client.post("/api/v1/company-configs/save", json=cfg, headers=admin).json()["data"]
    assert saved["companyCity"] == "Hassan" and saved["seExpDate"] == "2027-03-31"


def test_org_hierarchy_tree(client, admin):
    tree = client.get("/api/v1/company-configs/org-hierarchy", headers=admin).json()
    assert isinstance(tree, list) and tree[0]["name"] == ""
    india = tree[0]["children"][0]
    assert india["name"] == "India"
    states = {s["name"] for s in india["children"]}
    assert {"Karnataka", "Tamil Nadu"} <= states
    dep_tree = client.get("/api/v1/departments/org-hierarchy", headers=admin).json()["data"]
    assert dep_tree[0]["name"] == "India"
    zones = client.get("/api/v1/departments/org-hierarchy/ZONE", headers=admin).json()["data"]
    assert zones == ["Zone 1", "Zone 2", "Zone 3", "Zone 4"]


def test_departments_list(client, admin):
    rows = client.get("/api/v1/departments/list", headers=admin).json()["data"]
    assert set(rows[0]) == {"id", "department", "subDepartment", "designation", "designationLevel"}
    assert any(r["designation"] == "Tele Caller" for r in rows)


def test_branch_create_update_duplicate_and_list(client, admin, fresh_sandbox):
    res = client.post("/api/v1/company-branch-configs/create", headers=admin,
                      json={"operationalName": "practice town", "companyBranchCity": "Practice Town",
                            "branchHierarchySubZone": "A2", "subZone": "A2", "zone": "Zone 2", "state": "Karnataka"})
    assert res.status_code == 201
    branch = res.json()["data"]
    assert branch["operationalName"] == "PRACTICE TOWN" and branch["companyBranchId"]
    assert branch["zone"] == "Zone 2"
    dup = client.post("/api/v1/company-branch-configs/create", headers=admin, json={"operationalName": "Practice Town"})
    assert dup.status_code == 409
    assert dup.json()["error"] == {"code": "BRANCH_ALREADY_EXISTS", "message": "Branch Practice Town Already Exist"}
    missing = client.post("/api/v1/company-branch-configs/create", headers=admin, json={})
    assert missing.status_code == 400 and missing.json()["message"] == "Operational name is required"
    upd = client.post(f"/api/v1/company-branch-configs/update/{branch['id']}", headers=admin,
                      json={**branch, "aroBranchName": "ARO-1"})
    assert upd.json()["data"]["aroBranchName"] == "ARO-1"
    got = client.get(f"/api/v1/company-branch-configs/get/{branch['id']}", headers=admin).json()["data"]
    assert got["aroBranchName"] == "ARO-1"
    page = client.post("/api/v1/company-branch-configs/list", headers=admin,
                       json=search([("operationalName", "CONTAINS", "practice t")])).json()["data"]
    assert page["totalNoOfData"] == 1
    assert set(page["data"][0]) == {"id", "operationalName", "companyBranchCity", "aroBranchName", "createdOn",
                                     "subZone", "zone", "state", "lastModifiedOn", "lastModifiedBy", "uid"}
    assert isinstance(page["data"][0]["createdOn"], int)
    deleted = client.delete(f"/api/v1/company-branch-configs/delete/{branch['id']}", headers=admin)
    assert deleted.status_code == 200
    assert client.get(f"/api/v1/company-branch-configs/get/{branch['id']}", headers=admin).status_code == 404


def test_branch_delete_refused_when_in_use(client, admin):
    rows = client.post("/api/v1/company-branch-configs/list", headers=admin,
                       json=search([("operationalName", "EQUAL", "MYSURU")])).json()["data"]["data"]
    res = client.delete(f"/api/v1/company-branch-configs/delete/{rows[0]['id']}", headers=admin)
    assert res.status_code == 400 and res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_zone_branch_list_scoped(client, admin, supervisor):
    all_rows = client.get("/api/v1/company-branch-configs/zone/branch/list", headers=admin).json()["data"]
    sup_rows = client.get("/api/v1/company-branch-configs/zone/branch/list", headers=supervisor)
    # Supervisor role has no branch permission for this API (Employee view only allows it).
    assert sup_rows.status_code == 200
    names = {r["branchName"] for r in sup_rows.json()["data"]}
    assert names == {"MYSURU", "MANDYA", "HASSAN"}  # Zone 1 supervision
    assert len(all_rows) == 14 and set(all_rows[0]) == {"branchId", "branchName", "zoneId", "zoneName"}


def test_pincode_lookup(client, admin):
    res = client.get("/api/v1/pincode/lookUp/570001", headers=admin)
    assert res.json()["city"] == "Mysuru" and res.json()["stateName"] == "Karnataka"
    assert client.get("/api/v1/pincode/lookUp/111111", headers=admin).status_code == 404


def test_page_resource_bundle_and_save_requires_admin(client, admin, trainee):
    res = client.get("/page/getResourceBundle", params={"pageName": "LoginPage", "serviceType": "ADMIN", "language": "EN"})
    assert res.status_code == 200 and "userPassword" in res.json()["resourceBundle"]
    assert client.get("/page/getResourceBundle", params={"pageName": "Nope", "serviceType": "ADMIN"}).status_code == 404
    dto = {"pageName": "PracticePage", "serviceType": "ADMIN", "language": "EN", "resourceBundle": {}}
    assert client.post("/page/saveResourceBundle", json=dto).status_code == 401
    assert client.post("/page/saveResourceBundle", json=dto, headers=trainee).status_code == 403
    assert client.post("/page/saveResourceBundle", json=dto, headers=admin).status_code == 200
    opts = client.get("/page/filter-options", params={"filterType": "ZONE"}, headers=admin).json()
    assert opts["success"] is True and "Zone 1" in opts["data"]


# ------------------------------------------------------------------ files
def test_file_upload_download_delete_owner_check(client, admin, trainee, supervisor):
    res = client.post("/api/v1/files/upload", params={"entityId": "77", "fileType": "logo"}, headers=admin,
                      files={"file": ("my logo.png", b"\x89PNG fake", "image/png")})
    assert res.status_code == 201
    data = res.json()["data"]
    assert data == {"fileName": "my_logo.png", "fileUrl": "logo/77/my_logo.png", "contentType": "image/png"}
    dl = client.get("/api/v1/files/download", params={"filePath": data["fileUrl"]}, headers=admin)
    assert dl.status_code == 200 and dl.content == b"\x89PNG fake"
    signed = client.get("/api/v1/files/signed-url", params={"filePath": data["fileUrl"]}, headers=admin).json()["data"]
    assert client.get(signed).content == b"\x89PNG fake"
    # Owner check: the same path is not readable from another sandbox.
    other = client.get("/api/v1/files/download", params={"filePath": data["fileUrl"]}, headers=trainee)
    assert other.status_code == 503
    bad = client.post("/api/v1/files/upload", params={"entityId": "1", "fileType": "x"}, headers=admin,
                      files={"file": ("a.exe", b"MZ", "application/x-msdownload")})
    assert bad.status_code == 415 and bad.json()["error"]["code"] == "FILE_TYPE_NOT_ALLOWED"
    assert client.delete("/api/v1/files/delete", params={"filePath": data["fileUrl"]}, headers=admin).status_code == 204


def test_ai_extract_is_simulated(client, admin):
    res = client.post("/api/v1/ai/extract-metadata/aadhaar", headers=admin,
                      files={"file": ("a.png", b"img", "image/png")})
    assert res.status_code == 200 and res.json()["data"]["simulated"] is True
    assert client.post("/api/v1/ai/extract-metadata/passport", headers=admin,
                       files={"file": ("a.png", b"img", "image/png")}).status_code == 400


# ------------------------------------------------------------------ employees
def test_employee_list_defaults_to_active_and_filters(client, admin):
    page = client.post("/api/v1/employees/list", headers=admin, json=search(size=100)).json()["data"]
    assert page["totalNoOfData"] == 45  # 47 employees, 1 resigned, 1 locked
    row = page["data"][0]
    for key in ("serialNumber", "employeeId", "employeeName", "phoneNumber", "branch", "route", "executionAtBranch",
                "status", "memberId", "emailId", "joiningDate"):
        assert key in row
    allp = client.post("/api/v1/employees/list", headers=admin,
                       json=search([("status", "EQUAL", "ALL")], size=100)).json()["data"]
    assert allp["totalNoOfData"] == 47
    pref = client.post("/api/v1/employees/list", headers=admin,
                       json=search([("employeeId", "CONTAINS", "KCAD")], size=100)).json()["data"]
    assert pref["totalNoOfData"] >= 3
    bad = client.post("/api/v1/employees/list", headers=admin, json=search([("employeeId", "LIKE", "x")]))
    assert bad.status_code == 400 and bad.json()["message"] == "Unknown Search Operation: LIKE"


def test_employee_get_top_id_email_exists_member(client, admin):
    page = client.post("/api/v1/employees/list", headers=admin,
                       json=search([("emailId", "EQUAL", "trainee1")])).json()["data"]
    emp_row = page["data"][0]
    dto = client.get(f"/api/v1/employees/get/{emp_row['id']}", headers=admin).json()["data"]
    assert dto["employeeId"] == emp_row["employeeId"] and dto["executions"][0]["branchName"] == "MYSURU"
    assert dto["joiningDate"].endswith("T00:00:00.000+00:00")
    assert {"resigned", "empStatusWithResigned", "birthdayCardPause"} <= set(dto)
    assert client.get("/api/v1/employees/getTopEmployeeId/KCEM", headers=admin).json() == {"employeeId": "KCEM0130"}
    assert client.get("/api/v1/employees/getTopEmployeeId/ZZZ", headers=admin).json() == {
        "message": "No employee found for the given prefix"}
    assert client.get("/api/v1/employees/exists/email", params={"emailId": "trainee1"}, headers=admin).json() is True
    assert client.get("/api/v1/employees/exists/email",
                      params={"emailId": "trainee1", "employeeId": emp_row["employeeId"]}, headers=admin).json() is False
    by_member = client.get(f"/api/v1/employees/member/{emp_row['memberId']}", headers=admin).json()
    assert isinstance(by_member, list) and by_member[0]["employeeId"] == emp_row["employeeId"]
    assert isinstance(by_member[0]["joiningDate"], int)


def test_employee_org_list(client, admin):
    top = client.get("/api/v1/employees/org_list/ALL/ALL", headers=admin).json()["data"]
    assert top == [{"details": {"id": "0", "nation": "India", "sub_department": "Zonal Office",
                                "supervision": "Practice Admin(KCEM0001)"}}]
    rows = client.get("/api/v1/employees/org_list/STATE/Karnataka", headers=admin).json()["data"]
    assert set(rows[0]["details"]) == {"id", "zone", "sub_department", "supervision"}
    assert any("Practice Supervisor" in r["details"]["supervision"] for r in rows)
    branch_rows = client.get("/api/v1/employees/org_list/BRANCH/MYSURU", headers=admin).json()["data"]
    assert any("Trainee One" in r["details"]["name"] for r in branch_rows)


def test_employee_create_rules(client, admin, fresh_sandbox):
    member = client.post("/api/v1/members/create", headers=admin, json={
        "phoneNumber": "9000777001", "memberAccount": {},
        "individualMemberAccount": {"name": "Practice Hire", "email": "practice.hire",
                                    "document": [{"type": "AADHAAR", "number": "990000777001"}]}})
    assert member.status_code == 201
    member_id = member.json()["id"]
    payload = {"employeeId": "KCEM0999", "emailId": "practice.hire", "memberId": member_id, "joiningDate": "2025-01-15",
               "department": "Operations", "subDepartment": "Tele Calling", "designation": "Tele Caller",
               "designationLevel": "L1", "rolesAndPermission": "CRM_DIALER",
               "executions": [{"department": "Operations", "subDepartment": "Tele Calling", "branchName": "HASSAN",
                               "hierarchyRouteCode": "HASSAN-R9"}]}
    res = client.post("/api/v1/employees/create", headers=admin, json=payload)
    assert res.status_code == 200, res.text
    dto = res.json()["data"]
    assert dto["employeeStatus"] == "ACTIVE" and dto["executions"][0]["branchId"]
    assert dto["joiningDate"] == "2025-01-15T00:00:00.000+00:00"
    # Route record auto-created.
    routes = client.get("/api/v1/departments/org-hierarchy/ROUTE", headers=admin).json()["data"]
    assert "HASSAN-R9" in routes
    dup = client.post("/api/v1/employees/create", headers=admin, json=payload)
    assert dup.status_code == 400 and dup.json()["message"] == "This Employee ID already exists"
    no_branch = client.post("/api/v1/employees/create", headers=admin,
                            json={**payload, "employeeId": "KCEM0998", "memberId": None,
                                  "executions": [{"branchName": "NOWHERE"}]})
    assert no_branch.status_code == 404 and no_branch.json()["message"] == "Branch not found for name: NOWHERE"
    blank = client.post("/api/v1/employees/create", headers=admin,
                        json={**payload, "employeeId": "KCEM0997", "memberId": None, "executions": [{"branchName": ""}]})
    assert blank.status_code == 400 and blank.json()["message"] == "Branch Name cannot be null in Employee Execution"
    # The member now carries the employee role.
    got = client.get(f"/api/v1/members/get/{member_id}", headers=admin).json()
    assert {"role": "E"} in got["roles"]


def test_employee_status_blocked_with_active_leads(client, admin, fresh_sandbox):
    page = client.post("/api/v1/employees/list", headers=admin,
                       json=search([("emailId", "EQUAL", "trainee2")])).json()["data"]
    emp_id = page["data"][0]["id"]
    res = client.post("/api/v1/employees/status", headers=admin,
                      json={"employeeId": emp_id, "employeeStatus": "resigned", "statusChangeReason": "Test"})
    assert res.status_code == 400
    assert res.json()["message"] == ("Cannot change status to RESIGNED because there are active leads assigned to "
                                     "this employee. Please reassign the leads first.")
    other = client.post("/api/v1/employees/list", headers=admin,
                        json=search([("designation", "EQUAL", "HR Executive")])).json()["data"]["data"][0]
    ok = client.post("/api/v1/employees/status", headers=admin,
                     json={"employeeId": other["id"], "employeeStatus": "locked"})
    assert ok.status_code == 200 and ok.json()["employeeStatus"] == "LOCKED"


# ------------------------------------------------------------------ members
def test_member_pre_create_validation(client, admin):
    ok = client.post("/api/v1/members/pre-create", headers=admin, json={"phoneNumber": "9000123456"})
    assert ok.status_code == 200 and uuid.UUID(ok.json()["memberId"]) and ok.json()["phoneNumber"] == "9000123456"
    bad = client.post("/api/v1/members/pre-create", headers=admin, json={"phoneNumber": "12"})
    assert bad.status_code == 400 and bad.json()["message"] == "Phone number must be exactly 10 digits"


def test_member_kyc_and_duplicates(client, admin, fresh_sandbox):
    base = {"phoneNumber": "9000888001", "memberAccount": {},
            "individualMemberAccount": {"name": "Kyc Person", "document": [{"type": "PAN", "number": "ZZAPZ1111Z"}]}}
    res = client.post("/api/v1/members/create", headers=admin, json=base)
    assert res.status_code == 201 and res.json()["kycStatus"] == "COMPLETE"
    assert res.json()["memberAccount"]["isPrimary"] is True
    none = client.post("/api/v1/members/create", headers=admin, json={
        "phoneNumber": "9000888002", "memberAccount": {},
        "individualMemberAccount": {"name": "No Kyc", "document": [{"type": "VOTER", "number": "X1"}]}})
    assert none.json()["kycStatus"] == "INCOMPLETE"
    dl = client.post("/api/v1/members/create", headers=admin, json={
        "phoneNumber": "9000888003", "memberAccount": {},
        "individualMemberAccount": {"name": "Driver", "document": [{"type": "DRIVINGLICENCE", "number": "DL-1"}]}})
    assert dl.json()["kycStatus"] == "COMPLETE"
    dup_pan = client.post("/api/v1/members/create", headers=admin, json={**base, "phoneNumber": "9000888004"})
    assert dup_pan.status_code == 409
    assert dup_pan.json()["error"] == {"code": "DUPLICATE_MEMBER", "message": "Member with PAN ZZAPZ1111Z already exists."}
    aad = {"phoneNumber": "9000888005", "memberAccount": {},
           "individualMemberAccount": {"name": "A", "document": [{"type": "AADHAAR", "number": "990000888005"}]}}
    first = client.post("/api/v1/members/create", headers=admin, json=aad).json()
    dup_aad = client.post("/api/v1/members/create", headers=admin, json={**aad, "phoneNumber": "9000888006"})
    assert dup_aad.json()["message"] == "Member with Aadhaar 990000888005 already exists."
    v = client.get(f"/api/v1/members/validate-aadhaar/9000888006/990000888005/{uuid.uuid4()}", headers=admin)
    assert v.status_code == 409 and v.json()["status"] == "CONFLICT"
    v2 = client.get(f"/api/v1/members/validate-aadhaar/9000888005/990000888005/{first['id']}", headers=admin)
    assert v2.status_code == 200 and v2.json()["message"] == "Aadhaar is valid"
    # Update keeps the id and does not run the duplicate checks.
    first["individualMemberAccount"]["name"] = "A Updated"
    upd = client.post("/api/v1/members/update", headers=admin, json=first)
    assert upd.status_code == 200 and upd.json()["individualMemberAccount"]["name"] == "A Updated"


def test_member_employee_phone_duplicate(client, admin):
    row = client.post("/api/v1/members/list", headers=admin,
                      json=search([("name", "EQUAL", "Trainee One")])).json()
    phone = row["data"][0]["phoneNumber"]
    res = client.post("/api/v1/members/create", headers=admin, json={
        "phoneNumber": phone, "memberAccount": {}, "type": "EMPLOYEE", "individualMemberAccount": {"name": "X"}})
    assert res.status_code == 409
    assert res.json()["message"] == "This phone number is already associated with an existing employee."


def test_member_list_and_get(client, admin):
    page = client.post("/api/v1/members/list", headers=admin, json=search(size=5))
    assert page.status_code == 200
    body = page.json()
    assert "success" not in body and body["totalNoOfData"] == 301  # 300 + the company member
    assert {"memberId", "phoneNumber", "name", "aadhaarNumber", "panNumber", "memberPosition"} <= set(body["data"][0])
    mid = next(r["memberId"] for r in body["data"] if r["name"] != "Practice Chits Pvt Ltd")
    got = client.get(f"/api/v1/members/get/{mid}", headers=admin)
    assert got.status_code == 200 and got.json()["id"] == mid
    missing = client.get("/api/v1/members/get/nope", headers=admin)
    assert missing.status_code == 404 and missing.json()["message"] == "Member does not exist"

"""Static seed data: org structure, departments, roles, pincodes, products.

ASSUMPTION A-111: the real department tree, branch list and role names are company data we do not have
(the real backend seeds none). These are realistic but invented values.
"""

COMPANY_NAME = "Practice Chits Pvt Ltd"
COMPANY_OPERATION_NAME = "PRACTICE HQ"

# state -> zone -> subzone -> [(branch code, city, pincode)]
ORG = {
    "Karnataka": {
        "Zone 1": {"A1": [("MYSURU", "Mysuru", 570001), ("MANDYA", "Mandya", 571401)],
                   "B1": [("HASSAN", "Hassan", 573201)]},
        "Zone 2": {"A2": [("TUMAKURU", "Tumakuru", 572101), ("SHIVAMOGGA", "Shivamogga", 577201)],
                   "B2": [("UDUPI", "Udupi", 576101)]},
    },
    "Tamil Nadu": {
        "Zone 3": {"A3": [("HOSUR", "Hosur", 635109), ("DHARMAPURI", "Dharmapuri", 636701)],
                   "B3": [("VELLORE", "Vellore", 632001)]},
        "Zone 4": {"A4": [("SALEM", "Salem", 636001), ("ERODE", "Erode", 638001)],
                   "B4": [("KARUR", "Karur", 639001)]},
    },
}

# Public pincode reference data (city, district, state).
PINCODES = [
    (570001, "Mysuru", "Mysuru", "Karnataka"), (570017, "Mysuru", "Mysuru", "Karnataka"),
    (571401, "Mandya", "Mandya", "Karnataka"), (573201, "Hassan", "Hassan", "Karnataka"),
    (572101, "Tumakuru", "Tumakuru", "Karnataka"), (577201, "Shivamogga", "Shivamogga", "Karnataka"),
    (576101, "Udupi", "Udupi", "Karnataka"), (560001, "Bengaluru", "Bengaluru Urban", "Karnataka"),
    (560076, "Bengaluru", "Bengaluru Urban", "Karnataka"), (635109, "Hosur", "Krishnagiri", "Tamil Nadu"),
    (636701, "Dharmapuri", "Dharmapuri", "Tamil Nadu"), (632001, "Vellore", "Vellore", "Tamil Nadu"),
    (636001, "Salem", "Salem", "Tamil Nadu"), (638001, "Erode", "Erode", "Tamil Nadu"),
    (639001, "Karur", "Karur", "Tamil Nadu"), (600001, "Chennai", "Chennai", "Tamil Nadu"),
]

# department -> sub-department -> [(designation, level)]
DEPARTMENTS = {
    "Operations": {
        "Sales": [("Relationship Executive", "L1"), ("Senior Relationship Executive", "L2"), ("Branch Manager", "L3")],
        "Tele Calling": [("Tele Caller", "L1"), ("Tele Calling Team Lead", "L2")],
        "Collections": [("Collection Executive", "L1"), ("Collection Officer", "L2")],
    },
    "Management": {
        "Cluster Office": [("Cluster Manager", "L4")],
        "Zonal Office": [("Zonal Manager", "L5")],
    },
    "Administration": {
        "HR": [("HR Executive", "L1"), ("HR Manager", "L3")],
        "Accounts": [("Accounts Executive", "L1"), ("Accounts Manager", "L3")],
        "IT": [("System Administrator", "L2")],
    },
}

SUPERVISOR_PERMISSIONS = [
    ("Operation", "Campaign", "view"), ("Operation", "Campaign", "add"), ("Operation", "Campaign", "edit"),
    ("Operation", "Campaign", "Upload Leads"), ("Operation", "Assign leads", "view"),
    ("Operation", "Assign leads", "edit"), ("Operation", "Execution", "view"), ("Operation", "Dashboard", "view"),
    ("HR", "Employee", "view"),
]
DIALER_PERMISSIONS = [
    ("Operation", "Execution", "view"), ("Operation", "Dashboard", "view"), ("Operation", "Campaign", "view"),
]

# ASSUMPTION A-110: lead products are free text in the real CRM; neutral names, no scheme values.
PRODUCTS = ["Chit Savings Plan", "Chit Investment Plan", "General Inquiry"]

CAMPAIGNS = [
    # name, category, priority, days ago
    ("Diwali Savings Drive", "Festival", "HIGH", 40),
    ("New Branch Walk-ins", "Walk-in", "MEDIUM", 25),
    ("Referral Callbacks", "Referral", "LOW", 10),
]

# Clone-only logins (passwords are set and printed by `python -m app.manage init`).
LOGINS = [
    # user, training role, CRM role, designation, display name
    ("admin", "admin", "Admin", ("Administration", "IT", "System Administrator", "L2"), "Practice Admin"),
    ("supervisor", "supervisor", "Supervisor", ("Operations", "Tele Calling", "Tele Calling Team Lead", "L2"),
     "Practice Supervisor"),
    ("trainee1", "trainee", "CRM_DIALER", ("Operations", "Tele Calling", "Tele Caller", "L1"), "Trainee One"),
    ("trainee2", "trainee", "CRM_DIALER", ("Operations", "Tele Calling", "Tele Caller", "L1"), "Trainee Two"),
    ("trainee3", "trainee", "CRM_DIALER", ("Operations", "Tele Calling", "Tele Caller", "L1"), "Trainee Three"),
    ("trainee4", "trainee", "CRM_DIALER", ("Operations", "Tele Calling", "Tele Caller", "L1"), "Trainee Four"),
    ("trainee5", "trainee", "CRM_DIALER", ("Operations", "Tele Calling", "Tele Caller", "L1"), "Trainee Five"),
]

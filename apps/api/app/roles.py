"""Login roles and what each one may do.

The real CRM has a "Roles & permission" screen. The clone mirrors its idea: each role gets
view / create / edit / delete rights per module.
# ASSUMPTION: the exact role names and rights in the real CRM are unknown; these are sensible defaults.
"""

MODULES = ["operation", "accounts", "hr", "audit", "legal", "crm", "settings", "trainer_admin", "trainer_supervise"]
ALL = {"view", "create", "edit", "delete"}
RO = {"view"}
RW = {"view", "create", "edit"}

ROLES: dict[str, dict] = {
    "admin": {"label": "Admin", "trainee": False, "perms": {m: ALL for m in MODULES}},
    "supervisor": {
        "label": "Supervisor",
        "trainee": False,
        "perms": {**{m: RW for m in MODULES if m != "trainer_admin"}, "crm": ALL, "trainer_supervise": ALL},
    },
    "telecaller": {
        "label": "Telecaller",
        "trainee": True,
        "perms": {"crm": RW, "operation": RO, "settings": RO},
    },
    "dsr": {"label": "DSR sales executive", "trainee": True, "perms": {"crm": RW, "operation": RW, "settings": RO}},
    "collection_agent": {
        "label": "Collection agent",
        "trainee": True,
        "perms": {"operation": RW, "crm": RO, "settings": RO},
    },
    "operations": {
        "label": "Operations staff",
        "trainee": True,
        "perms": {"operation": ALL, "audit": RO, "legal": RO, "crm": RO, "settings": RO},
    },
    "accounts": {
        "label": "Accounts staff",
        "trainee": True,
        "perms": {"accounts": ALL, "operation": RO, "hr": RO, "settings": RO},
    },
}


def can(role: str, module: str, action: str = "view") -> bool:
    return action in ROLES.get(role, {}).get("perms", {}).get(module, set())


def perms_for(role: str) -> dict[str, list[str]]:
    return {m: sorted(a) for m, a in ROLES.get(role, {}).get("perms", {}).items()}

"""Phases 4-6: chit operations, auction cycle, guarantor + payment, accounts. Runs as the 'trainee2' operations user
(and 'admin' where a screen needs accounts rights)."""
from datetime import date, timedelta

import pytest

GETS = [
    "/api/ops/schemes", "/api/ops/groups", "/api/ops/members", "/api/ops/receipts", "/api/ops/collection/duelist",
    "/api/ops/collection/settled", "/api/ops/agents", "/api/ops/payable", "/api/ops/agreements", "/api/ops/reports/enrollment",
    "/api/ops/reports/group-business", "/api/ops/stats", "/api/auctions?tab=1", "/api/auctions?tab=2", "/api/auctions?tab=3",
    "/api/guarantors", "/api/minute-forms", "/api/payment-vouchers?kind=SB", "/api/accounts/ledgers", "/api/accounts/vouchers",
    "/api/accounts/trial-balance", "/api/accounts/p-l", "/api/accounts/balance-sheet", "/api/accounts/day-book",
    "/api/accounts/cash-book", "/api/accounts/sales-register", "/api/accounts/gst-report", "/api/accounts/bank-reconciliation",
    "/api/accounts/summary", "/api/accounts/statement?ledger=Cash%20in%20hand", "/api/legal/dashboard", "/api/legal/suit-case-wise",
    "/api/legal/subscriber-wise", "/api/hr/report", "/api/records/vendor", "/api/records/holiday",
]


@pytest.fixture(scope="module")
def adm(api):
    a = api("admin")
    a.post("/api/sandbox/reset")
    return a


def _books_balance(a):
    tb = a.get("/api/accounts/trial-balance")
    bs = a.get("/api/accounts/balance-sheet")
    assert tb["balanced"] and round(tb["total_debit"], 2) == round(tb["total_credit"], 2)
    assert bs["balanced"]


@pytest.mark.parametrize("path", GETS)
def test_every_screen_endpoint_answers(adm, path):
    adm.get(path)


def test_scheme_group_member_receipt_settle(adm):
    adm.post("/api/ops/schemes", {"code": "2x20", "chit_value": 200000, "duration_months": 21, "members_count": 20}, expect=422)
    adm.post("/api/ops/schemes", {"code": "two", "chit_value": 200000, "duration_months": 20, "members_count": 20}, expect=422)
    s = adm.post("/api/ops/schemes", {"code": "2x20", "chit_value": 200000, "duration_months": 20, "members_count": 20})
    assert s["installment"] == 10000
    adm.post("/api/ops/groups", {"scheme_id": s["id"], "branch_code": "YPR", "start_date": str(date.today() - timedelta(days=3)), "auction_day": 10}, expect=422)
    g = adm.post("/api/ops/groups", {"scheme_id": s["id"], "branch_code": "YPR", "start_date": str(date.today() + timedelta(days=20)), "auction_day": 10})
    assert g["tickets"] == 20
    adm.post(f"/api/ops/groups/{g['id']}/commence", {"pso_number": "PSO/1"}, expect=422)  # tickets still vacant
    adm.post("/api/ops/members", {"name": "Bad Phone", "phone": "12345", "nominee_name": "N"}, expect=422)
    adm.post("/api/ops/members", {"name": "No Nominee", "phone": "9876500012"}, expect=422)
    mm = adm.post("/api/ops/members", {"name": "Test Member", "phone": "9876500011", "aadhaar": "123412341234", "pan": "ABCDE1234F",
                                       "nominee_name": "N", "pincode": "560001"})
    assert mm["aadhaar"] == "XXXX-XXXX-1234" and mm["kyc_status"] == "verified"
    no_kyc = adm.post("/api/ops/members", {"name": "No KYC", "phone": "9876500013", "nominee_name": "N"})
    adm.post(f"/api/ops/members/{no_kyc['id']}/enrol", {"group_id": g["id"]}, expect=422)
    en = adm.post(f"/api/ops/members/{mm['id']}/enrol", {"group_id": g["id"]})
    eid = en["enrollment_id"]
    adm.post("/api/ops/receipts", {"enrollment_id": eid, "amount": 10000, "mode": "upi"}, expect=422)  # reference needed
    adm.post("/api/ops/receipts", {"enrollment_id": eid, "amount": 250000, "mode": "cash"}, expect=422)  # cash limit
    adm.post("/api/ops/receipts", {"enrollment_id": eid, "amount": 5000, "mode": "cash", "receipt_date": str(date.today() + timedelta(days=2))}, expect=422)
    rc = adm.post("/api/ops/receipts", {"enrollment_id": eid, "amount": 10000, "mode": "upi", "reference": "UTR1"})
    assert rc["months_paid"] == [1]  # list of month numbers cleared
    c2 = adm.post("/api/ops/receipts", {"enrollment_id": eid, "amount": 3000, "mode": "cash"})
    adm.post(f"/api/ops/receipts/{c2['id']}/cancel", {"reason": " "}, expect=422)
    adm.post(f"/api/ops/receipts/{c2['id']}/cancel", {"reason": "Wrong ticket"})
    adm.post("/api/ops/collection/settle", {"receipt_ids": [rc["id"]]})
    adm.post(f"/api/ops/receipts/{rc['id']}/cancel", {"reason": "late"}, expect=422)  # settled receipts cannot be cancelled
    settled = adm.get(f"/api/ops/collection/settled?on={date.today()}")
    assert any(r.get("receipt_no") == rc["receipt_no"] for r in (settled if isinstance(settled, list) else settled.get("rows", [])))
    _books_balance(adm)


def test_auction_guarantor_payment_cycle(adm):
    a = adm.get("/api/auctions?tab=2")[0]
    adm.patch(f"/api/auctions/{a['id']}/min-bid", {"min_bid": a["max_bid"] + 1}, expect=422)
    adm.post(f"/api/auctions/{a['id']}/start")
    det = adm.get(f"/api/auctions/{a['id']}")
    e1, e2 = det["eligible"][0]["enrollment_id"], det["eligible"][1]["enrollment_id"]
    adm.post(f"/api/auctions/{a['id']}/bids", {"enrollment_id": e1, "amount": a["min_bid"] - 1}, expect=422)
    adm.post(f"/api/auctions/{a['id']}/bids", {"enrollment_id": e1, "amount": a["min_bid"] + 1000})
    adm.post(f"/api/auctions/{a['id']}/bids", {"enrollment_id": e2, "amount": a["min_bid"] + 500}, expect=422)  # must beat top bid
    top = adm.post(f"/api/auctions/{a['id']}/bids", {"enrollment_id": e2, "amount": a["min_bid"] + 5000})
    closed = adm.post(f"/api/auctions/{a['id']}/close")
    bid = a["min_bid"] + 5000
    commission = a["chit_value"] * a["commission_pct"] / 100
    assert closed["prize"] == pytest.approx(a["chit_value"] - bid)
    assert closed["dividend"] == pytest.approx((bid - commission) / a["members_count"], abs=0.01)
    assert top and closed["winner_enrollment_id"] == e2
    assert closed["gst"] == pytest.approx(commission * 0.18)  # ASSUMPTION: GST 18% on commission
    adm.post("/api/guarantors", {"enrollment_id": e2, "name": "G", "phone": "12", "surety_type": "personal"}, expect=422)
    gu = adm.post("/api/guarantors", {"enrollment_id": e2, "name": "Guar", "phone": "9123456780", "surety_type": "personal"})
    adm.post(f"/api/ops/payable/{e2}/generate", expect=422)  # no approved guarantor yet
    adm.post(f"/api/guarantors/{gu['id']}/secondary", {"approve": True}, expect=409)
    adm.post(f"/api/guarantors/{gu['id']}/approve", {"approve": True})
    adm.post(f"/api/guarantors/{gu['id']}/secondary", {"approve": True})
    pv = adm.post(f"/api/ops/payable/{e2}/generate")
    v = next(x for x in adm.get("/api/payment-vouchers?kind=SB&status=pending") if x["voucher_no"] == pv["voucher_no"])
    adm.post(f"/api/payment-vouchers/{v['id']}/pay", {"reference": "UTR9"}, expect=409)  # not approved
    adm.post(f"/api/payment-vouchers/{v['id']}/approve", {"approve": True})
    adm.post(f"/api/payment-vouchers/{v['id']}/pay", {"reference": "UTR9"})
    adm.post(f"/api/auctions/{a['id']}/cancel", {"reason": "test"}, expect=422)  # payable already released
    _books_balance(adm)


def test_accounts_vouchers_and_limits(adm):
    today = str(date.today())
    adm.post("/api/accounts/vouchers", {"kind": "expense", "voucher_date": today, "amount": 5000, "debit_ledger": "Office rent",
                                        "credit_ledger": "SBI current account", "gst_amount": 900, "tds_amount": 500})
    adm.post("/api/accounts/vouchers", {"kind": "petty", "voucher_date": today, "amount": 6000, "debit_ledger": "Travel and conveyance",
                                        "credit_ledger": "Petty cash"}, expect=422)
    adm.post("/api/accounts/vouchers", {"kind": "expense", "voucher_date": today, "amount": 15000, "debit_ledger": "Office rent",
                                        "credit_ledger": "Cash in hand"}, expect=422)
    jv = adm.post("/api/accounts/vouchers", {"kind": "general_receipt", "voucher_date": today, "amount": 1000, "debit_ledger": "Cash in hand",
                                             "credit_ledger": "Late fee / penalty", "gst_amount": 180, "post_now": False})
    adm.post("/api/accounts/vouchers/post", [jv["id"]])
    adm.delete(f"/api/accounts/vouchers/{jv['id']}", expect=422)  # posted vouchers cannot be deleted
    _books_balance(adm)


def test_records_and_legal(adm, api):
    v = adm.post("/api/records/vendor", {"name": "X Traders", "category": "Stationery", "phone": "9876543210"})
    assert v["vendor_code"].startswith("V-")
    adm.post("/api/records/company", {"name": "x"}, expect=405)
    adm.post("/api/sandbox/reset")
    rows = adm.get("/api/records/legal_prospect")
    rows = rows if isinstance(rows, list) else rows["items"]
    early = next(r for r in rows if r["stage"] in ("Notice sent", "Reply awaited"))
    assert all(r["court"] != "-" for r in adm.get("/api/legal/suit-case-wise"))
    adm.post(f"/api/legal/prospects/{early['id']}/stage", {"stage": "Suit filed"}, expect=422)  # court needed from Suit filed
    adm.post(f"/api/legal/prospects/{early['id']}/stage", {"stage": "Suit filed", "court": "City Civil Court"})
    adm.post(f"/api/legal/prospects/{early['id']}/stage", {"stage": "Notice sent"}, expect=422)  # cannot move back
    api("trainee1").get("/api/legal/dashboard", expect=403)

import json
from datetime import date
from decimal import Decimal as D
from types import SimpleNamespace
from match import norm_name, amount_fit, s1_reference, s2_amount_date, s4_partial_or_group
from propose import propose, decide

def inv(i, cust, amt, ccy="GBP", issued=date(2026, 7, 1)):
    return {"invoice_id": i, "customer": cust, "currency": ccy, "open": D(amt),
            "issue_date": issued, "due_date": date(2026, 7, 31)}

def line(amt, ref="", name="ACME INDUSTRIAL LIMITED", d=date(2026, 7, 20)):
    return {"bank_id": "B1", "date": d, "amount": D(amt), "counterparty": name, "reference": ref}

def test_names():
    assert norm_name("Société Belair SA") == norm_name("STE BELAIR SA") == "BELAIR"
    assert norm_name("Van Dijk Trading BV") == norm_name("VAN DIJK TRADING B.V.")

def test_amount_fit():
    assert amount_fit(D("985.00"), D("1000.00"), False) == "fee"
    assert amount_fit(D("1005.00"), D("1000.00"), False) is None      # overpaid is not a fee
    assert amount_fit(D("1006.00"), D("1000.00"), True) == "fx"

def test_reference_needs_amount_too():
    book = {"INV-10032": inv("INV-10032", "Acme Industrial Ltd", "500.00")}
    assert s1_reference(line("812.40", "INV-10032"), book) is None    # typo hits a real invoice

def test_stage2_exact_only():
    book = {"INV-1": inv("INV-1", "Acme Industrial Ltd", "1000.00")}
    assert s2_amount_date(line("985.00"), book) is None
    assert s2_amount_date(line("1000.00"), book) == (["INV-1"], "exact")

def test_two_subsets_fit_means_no_auto_match():
    book = {k: inv(k, "Acme Industrial Ltd", a) for k, a in [("A", "100.00"), ("B", "200.00"), ("C", "300.00")]}
    assert s4_partial_or_group(line("300.00"), book) is None          # C alone and A+B both fit
    assert s4_partial_or_group(line("500.00"), book) == (["B", "C"], "exact")

def test_unknown_key_is_no_proposal(tmp_path):
    reply = SimpleNamespace(type="tool_use", input={"candidate": "C99", "confidence": 0.9, "reason": "x"})
    client = SimpleNamespace(messages=SimpleNamespace(create=lambda **k: SimpleNamespace(content=[reply])))
    book = {"INV-1": inv("INV-1", "Acme Industrial Ltd", "1000.00")}
    item = propose(client, line("1000.00", "ACCT 12345678"), book)
    assert item["proposal"] == [] and item["bank_line"]["reference"] == "ACCT ****5678"
    log = tmp_path / "audit.jsonl"
    assert decide(item, "1", "test", str(log)) == ["INV-1"]
    assert json.loads(log.read_text())["final_invoice_ids"] == ["INV-1"]

import json
from datetime import date
from decimal import Decimal
from categorise import clean_merchant, apply_rules, categorise, recurring
from fake_client import FakeClient

def test_clean_merchant():
    assert clean_merchant("CARD PAYMENT TO TESCO STORES 3245 LONDON") == "TESCO STORES LONDON"
    assert clean_merchant("AMZN Mktp UK*2X4RT9") == "AMZN MKTP UK"
    assert clean_merchant("Zettle_*Harbour Fish") == "HARBOUR FISH"
    assert clean_merchant("STANDING ORDER TO J HARRIS RENT 40-11-22 31926647") == "J HARRIS RENT"

def test_merchant_map_beats_regex():
    rules = {"merchants": {"TESCO STORES LONDON": "Shopping"}, "patterns": [["^TESCO", "Groceries"]]}
    assert apply_rules({"merchant": "TESCO STORES LONDON"}, rules) == ("Shopping", "merchant_map")

def test_low_confidence_goes_to_review_and_merchants_sent_once():
    txs = [{"merchant": "MAPLE & CO", "amount": Decimal("-10"), "date": date(2025, 1, d)} for d in (1, 2, 3)]
    client = FakeClient()
    merchants, review = categorise(txs, {"merchants": {}, "patterns": []}, client)
    assert len(merchants) == 1 and len(client.calls) == 1
    assert [r["merchant"] for r in review] == ["MAPLE & CO"]
    assert all(t["source"] == "review" for t in txs)

def test_recurring_needs_same_amount_and_interval():
    txs = [{"merchant": "NETFLIX COM", "amount": Decimal("-10.99"), "date": date(2025, m, 7)} for m in range(1, 7)]
    txs += [{"merchant": "TESCO", "amount": Decimal("-10.99"), "date": date(2025, 1, d)} for d in (2, 9, 30)]
    assert recurring(txs) == [("NETFLIX COM", Decimal("10.99"), "monthly", 6)]

def test_money_in_always_goes_to_review():
    txs = [{"merchant": "M CHEN", "amount": Decimal("40"), "date": date(2025, 3, 14)}]
    client = FakeClient()
    client_guess = ("Transfers", 0.99)
    import fake_client
    fake_client.GUESSES["M CHEN"] = client_guess
    _, review = categorise(txs, {"merchants": {}, "patterns": []}, client)
    assert txs[0]["source"] == "review" and review[0]["model_guess"] == "Transfers"

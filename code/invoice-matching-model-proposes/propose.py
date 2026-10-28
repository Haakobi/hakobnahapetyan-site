import json, re
from datetime import datetime, timezone
from itertools import combinations
from match import name_score, refs_in, fit_group, amount_fit

MODEL, PROMPT_VERSION = "claude-haiku-5-5", "propose-v1"

def mask(text):
    return re.sub(r"\d{6,}", lambda m: "****" + m[0][-4:], text)   # account numbers keep last 4

def candidates(b, inv, k=5):
    """Evidence is computed here, in code. The model reads it; it does not invent it."""
    live = [i for i in inv.values() if i["open"] > 0 and i["issue_date"] <= b["date"]]
    refs = set(refs_in(b["reference"], inv))
    def score(i):
        return name_score(b["counterparty"], i["customer"]) + (1 if i["invoice_id"] in refs else 0)
    singles = [[i] for i in sorted(live, key=score, reverse=True)[:k]]
    top = singles[0][0]["customer"] if singles else None
    pool = sorted((i for i in live if i["customer"] == top), key=lambda i: i["issue_date"])[:12]
    groups = [list(c) for n in (2, 3, 4) for c in combinations(pool, n) if fit_group(b, c)][:3]
    out = []
    for n, group in enumerate(singles + groups, 1):
        total = sum(g["open"] for g in group)
        out.append({"key": f"C{n}", "invoice_ids": [g["invoice_id"] for g in group],
                    "customer": group[0]["customer"], "open_total": str(total),
                    "difference": str(total - b["amount"]),
                    "amount_fit": fit_group(b, group) or ("short" if b["amount"] < total else "over"),
                    "name_score": round(name_score(b["counterparty"], group[0]["customer"]), 2),
                    "reference_names_it": any(g["invoice_id"] in refs for g in group),
                    "days_since_issue": (b["date"] - max(g["issue_date"] for g in group)).days})
    return out

TOOL = {"name": "propose_match", "description": "Propose one candidate for this bank line, or none.",
        "input_schema": {"type": "object", "properties": {
            "candidate": {"type": "string", "description": "a candidate key such as C2, or NONE"},
            "confidence": {"type": "number", "minimum": 0, "maximum": 1},
            "reason": {"type": "string", "description": "one or two sentences citing the evidence"}},
            "required": ["candidate", "confidence", "reason"]}}

PROMPT = ("You help an accounts receivable clerk. You PROPOSE a match; a person decides and posts. "
          "Pick the candidate the evidence supports, or NONE if no candidate is a payment of that invoice "
          "(interest, tax refunds, loans and supplier refunds are NONE). "
          "Partial payments are allowed when the reference names the invoice.\n\n")

def propose(client, b, inv):
    cands = candidates(b, inv)
    line = {"date": b["date"].isoformat(), "amount": str(b["amount"]),
            "counterparty": b["counterparty"], "reference": mask(b["reference"])}
    resp = client.messages.create(
        model=MODEL, max_tokens=500, tools=[TOOL], tool_choice={"type": "tool", "name": "propose_match"},
        messages=[{"role": "user", "content": PROMPT + json.dumps({"bank_line": line, "candidates": cands})}])
    out = next(c for c in resp.content if c.type == "tool_use").input
    keys = {c["key"]: c for c in cands}
    pick = keys.get(out["candidate"])              # unknown key -> treated as no proposal
    return {"bank_line": {"bank_id": b["bank_id"], **line}, "candidates": cands,
            "proposal": pick["invoice_ids"] if pick else [], "confidence": out["confidence"],
            "reason": out["reason"], "model": MODEL, "prompt_version": PROMPT_VERSION}

def render(item):
    b = item["bank_line"]
    rows = [f'{b["date"]}  {b["amount"]:>10}  {b["counterparty"]}  "{b["reference"]}"', ""]
    for c in item["candidates"]:
        star = "->" if c["invoice_ids"] == item["proposal"] else "  "
        rows.append(f'{star} {c["key"]:3} {"+".join(c["invoice_ids"]):30} {c["customer"][:22]:22} '
                    f'open {c["open_total"]:>9}  diff {c["difference"]:>9}  {c["amount_fit"]:7} '
                    f'name {c["name_score"]:.2f}  ref {"yes" if c["reference_names_it"] else "no"}')
    prop = "+".join(item["proposal"]) or "no match"
    rows += ["", f'proposal: {prop}  ({item["confidence"]:.2f})  {item["reason"]}',
             "[a] accept   [r] reject   [1-9] pick another candidate"]
    return "\n".join(rows)

def decide(item, action, reviewer, log_path="audit.jsonl"):
    """The only way a proposal becomes a posting. One action per item, every decision logged."""
    if action == "a":
        final = item["proposal"]
    elif action == "r":
        final = []
    else:
        final = item["candidates"][int(action) - 1]["invoice_ids"]
    record = {**item, "action": action, "final_invoice_ids": final, "reviewer": reviewer,
              "decided_at": datetime.now(timezone.utc).isoformat()}
    with open(log_path, "a") as f:
        f.write(json.dumps(record) + "\n")
    return final

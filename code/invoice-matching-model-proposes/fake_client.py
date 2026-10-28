# fake_client.py: stands in for anthropic.Anthropic() so the run needs no key.
# Same response shape as a real tool_use reply. Its picks come from a fixed rule, NOT from a model.
import json
from types import SimpleNamespace

class FakeClient:
    def __init__(self):
        self.messages, self.calls = self, []

    def create(self, **kwargs):
        self.calls.append(kwargs)
        text = kwargs["messages"][0]["content"]
        cands = json.loads(text[text.index("{"):])["candidates"]
        named = [c for c in cands if c["reference_names_it"]]
        fits = [c for c in cands if c["amount_fit"] in ("exact", "fee", "fx") and c["name_score"] > 0.6]
        if named:
            pick, conf, why = named[0], 0.8, "Reference names this invoice; payer name differs."
        elif fits:
            pick, conf, why = fits[0], 0.6, "Amount fits and the payer name is close."
        else:
            pick, conf, why = {"key": "NONE"}, 0.7, "No candidate fits amount, name or reference."
        block = SimpleNamespace(type="tool_use", name="propose_match",
                                input={"candidate": pick["key"], "confidence": conf, "reason": why})
        return SimpleNamespace(content=[block], stop_reason="tool_use")

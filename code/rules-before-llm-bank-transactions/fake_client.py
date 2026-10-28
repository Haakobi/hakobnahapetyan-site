# fake_client.py: a stand-in for anthropic.Anthropic() so the pipeline runs without a key.
# It returns the same response shape as a real tool_use reply. Its answers are hard-coded, NOT model output.
import re
from types import SimpleNamespace

GUESSES = {
    "BOOTS": ("Health and fitness", 0.62),
    "BLUE DOOR COFFEE": ("Eating out", 0.91),
    "JSMITHCRAFTS": ("Shopping", 0.55),
    "THE GREEN LEAF": ("Eating out", 0.58),
    "MAPLE & CO": ("Shopping", 0.40),
    "HARBOUR FISH": ("Groceries", 0.84),
    "NORTHSIDE HARDWARE": ("Shopping", 0.88),
    "K NAILS STUDIO": ("Personal care", 0.86),
    "RIVERSIDE VETS": ("Pets", 0.95),
    "PUREGYM LTD": ("Health and fitness", 0.97),
    "EASYJET": ("Travel", 0.96),
    "CURRYS PC WORLD": ("Shopping", 0.93),
    "M CHEN": ("Transfers", 0.70),
}

class FakeClient:
    def __init__(self):
        self.messages = self
        self.calls = []

    def create(self, **kwargs):
        self.calls.append(kwargs)
        results = []
        for line in kwargs["messages"][0]["content"].splitlines():
            m = re.match(r'^(\d+)\. "(.*?)"', line)
            if m:
                category, conf = GUESSES.get(m[2], ("Other", 0.2))
                results.append({"id": int(m[1]), "category": category, "confidence": conf})
        block = SimpleNamespace(type="tool_use", name="classify", input={"results": results})
        return SimpleNamespace(content=[block], stop_reason="tool_use")

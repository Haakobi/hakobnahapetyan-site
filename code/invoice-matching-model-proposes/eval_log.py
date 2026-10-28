import json
from collections import Counter
log = [json.loads(l) for l in open("audit.jsonl")]
by = Counter((r["prompt_version"], r["action"] == "a") for r in log)
for (version, ok), n in sorted(by.items()):
    print(version, "accepted" if ok else "overridden", n)

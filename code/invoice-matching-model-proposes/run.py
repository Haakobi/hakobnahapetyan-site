import json, sys
from match import load, run_rules
from propose import propose, render

inv, bank = load()
matched, tail = run_rules(inv, bank)
if "--fake" in sys.argv:
    from fake_client import FakeClient
    client = FakeClient()
else:
    import anthropic
    client = anthropic.Anthropic()                 # reads ANTHROPIC_API_KEY
queue = [propose(client, b, inv) for b in tail]
with open("review_queue.jsonl", "w") as f:
    f.writelines(json.dumps(q) + "\n" for q in queue)
print(f"stage 5 model proposals  queued  {len(queue):3}   posted 0")
print("\n" + render(queue[0]))

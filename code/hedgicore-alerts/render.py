import re, sys
src = open("alert_desk.py").read()
def between(start, end):
    i = src.index(start); j = src.index(end, i) if end else len(src)
    return src[i:j].strip("\n")
body = src.split('"""', 2)[2]
parts = {
    "watch": between("import hashlib", "# ---------- receiving"),
    "verify": between("def verify", "def connect"),
    "receive": between("def connect", "# ---------- what happens"),
    "alert_text": between("def alert_text", "def recent_headlines"),
    "headlines": between("def recent_headlines", "JOURNAL_PROMPT ="),
    "journal": between("JOURNAL_PROMPT =", "def send_telegram"),
    "run": between("def send_telegram", None),
}
out = open("post.tmpl.md").read()
for k, v in parts.items():
    out = out.replace("{{%s}}" % k, v.rstrip())
assert "{{" not in out
# every code line in the post's python blocks must exist in the file that ran
for block in re.findall(r"```python\n(.*?)```", out, re.S):
    for line in block.splitlines():
        assert line in src.splitlines(), line
open(sys.argv[1], "w").write(out)
print("ok", len(out.split()), "words")

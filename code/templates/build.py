# Fills @@file:start-end@@ markers with exact lines from the code that was run.
import re, sys, pathlib
base = pathlib.Path(__file__).resolve().parent.parent
tpl, src_dir, out = sys.argv[1], base / sys.argv[2], sys.argv[3]
def sub(m):
    lines = (src_dir / m[1]).read_text().splitlines()
    a, b = int(m[2]), int(m[3])
    return "\n".join(lines[a - 1:b]).rstrip()
text = re.sub(r"@@([\w.]+):(\d+)-(\d+)@@", sub, open(tpl).read())
pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
open(out, "w").write(text)
print(out, len(text.split()), "words")

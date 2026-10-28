"""Expand @@include file a-b@@ markers with the exact lines of the file that ran."""
import pathlib, re, sys
tmpl, out = map(pathlib.Path, sys.argv[1:3])
def sub(m):
    lines = (tmpl.parent / m[1]).read_text().splitlines()
    return "\n".join(lines[int(m[2]) - 1:int(m[3])])
out.write_text(re.sub(r"@@include (\S+) (\d+)-(\d+)@@", sub, tmpl.read_text()))

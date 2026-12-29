"""Srodek widoku o tekscie zaczynajacym sie od podanego (bez stron WWW pod spodem)."""
import re, sys
x = open("u.xml", encoding="utf-8", errors="replace").read()
for n in re.findall(r"<node[^>]*>", x):
    m = re.search(r'text="([^"]*)"', n)
    if m and m.group(1).lower().startswith(sys.argv[1].lower()):
        a, b, c, d = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n).groups())
        print((a + c) // 2, (b + d) // 2)
        break
else:
    sys.exit("Nie ma na ekranie: " + sys.argv[1])

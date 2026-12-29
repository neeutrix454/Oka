"""Udaje, ze kilka zastanych ofert jest nowych, i dopisuje alert, dla ktorego nic nie ma."""
import copy, html, json, re
x = open("alerty.xml", encoding="utf-8").read()
m = re.search(r'(<string name="lista">)(.*?)(</string>)', x, re.S)
alerts = json.loads(html.unescape(m.group(2)))
a = alerts[0]
print("zastane:", len(a["seen"]), "gotowe:", a["ready"])
for site in a["sites"]:
    mine = [s for s in a["seen"] if s.startswith(site + ":")]
    if mine:
        a["seen"].remove(mine[0])
        print("usuwam", mine[0])
b = copy.deepcopy(a)
b.update({"id": 99, "from": 1, "to": 2, "seen": [], "ready": [], "checked": 0})
alerts.append(b)
open("nowe.xml", "w", encoding="utf-8").write(x[:m.start(2)] + html.escape(json.dumps(alerts, ensure_ascii=False)) + x[m.end(2):])

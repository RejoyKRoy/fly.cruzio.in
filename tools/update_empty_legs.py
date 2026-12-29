#!/usr/bin/env python3
"""Rewrite the live list on /empty-leg-flights-india/.

Usage: python3 tools/update_empty_legs.py legs.json "2026-12-28 08:10"
legs.json is a list of objects with ONLY these keys:
  date (YYYY-MM-DD), time (HH:MM or ""), from, to, aircraft (or ""),
  seats (number or null), price (whole rupees or null), basis
basis is "Whole aircraft" or "Per seat". A null price shows "Price on request".
Any other key stops the run, so private notes cannot be published.
A leg is left out from 4 hours before its departure time (India time). A leg
with no time stays until its date has passed. The page applies the same rule.
"""
import datetime as dt, html, json, pathlib, re, sys, urllib.parse
KEYS = {"date", "time", "from", "to", "aircraft", "seats", "price", "basis"}
PAGE = pathlib.Path(__file__).resolve().parent.parent / "empty-leg-flights-india/index.html"
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))

def inr(n):
    s = str(n); head, tail = s[:-3], s[-3:]
    parts = []
    while head: parts.insert(0, head[-2:]); head = head[:-2]
    return "₹" + ",".join(parts + [tail])

def clean(v):
    v = str(v or "").strip()
    if len(v) > 60 or re.search(r"https?:|www\.|@|\d{7,}|\d{5}\s\d{5}", v):
        sys.exit(f"Refused: '{v}' looks like a contact or link")
    return v

def check(l):
    if set(l) != KEYS: sys.exit(f"Refused: keys must be exactly {sorted(KEYS)}, got {sorted(l)}")
    d = dt.date.fromisoformat(l["date"])
    for k in ("from", "to", "aircraft"): l[k] = clean(l[k])
    if not l["from"] or not l["to"]: sys.exit("Refused: route missing")
    if l["time"] and not re.fullmatch(r"\d\d:\d\d", l["time"]): sys.exit("Refused: time must be HH:MM")
    if l["price"] is not None:
        if type(l["price"]) is not int or not 5000 <= l["price"] <= 50000000: sys.exit(f"Refused: price {l['price']!r}")
        if l["basis"] not in ("Whole aircraft", "Per seat"): sys.exit("Refused: a price needs a basis")
    return d

def on_sale(l, d, now):
    if not l["time"]: return d >= now.date()
    dep = dt.datetime.combine(d, dt.time.fromisoformat(l["time"]), IST)
    return now < dep - dt.timedelta(hours=4)

def row(l, d):
    day = f"{d:%a} {d.day} {d:%b %Y}"
    t = ""
    if l["time"]:
        h, m = map(int, l["time"].split(":")); t = f"{h%12 or 12}:{m:02d} {'am' if h<12 else 'pm'}"
    seats = f"{int(l['seats'])} seat{'s' if int(l['seats'])!=1 else ''}" if l["seats"] else ""
    meta = " · ".join(x for x in (l["aircraft"], seats, t) if x)
    route = f"{l['from']} to {l['to']}"
    if l["price"] is not None:
        price = f"<b>{inr(l['price'])}</b><small>{l['basis'].lower()}, plus taxes</small>"; label = "Enquire"
        msg = f"Hi Cruzio, is this empty leg still available? {route}, {day}, listed at {inr(l['price'])}. Passengers: "
    else:
        price, label = "", "Price on request"
        msg = f"Hi Cruzio, please share the price for this empty leg: {route}, {day}. Passengers: "
    e = html.escape
    url = "https://wa.me/919605370108?text=" + urllib.parse.quote(msg, safe="")
    return (f'<li data-d="{d}"><p class="d">{day}</p><div><h3>{e(route)}</h3><p>{e(meta)}</p></div>'
            f'<p class="p">{price}</p><a class="btn" href="{url}" target="_blank" rel="noopener" '
            f'aria-label="{label}: {e(route)}, {day}">{label}</a></li>')

def main():
    legs = json.load(open(sys.argv[1], encoding="utf-8"))
    stamp = dt.datetime.strptime(sys.argv[2], "%Y-%m-%d %H:%M")
    now = dt.datetime.now(IST)
    items = sorted(((check(l), l) for l in legs), key=lambda x: (x[0], x[1]["time"]))
    items = [(d, l) for d, l in items if on_sale(l, d, now)]
    hour = f"{stamp.hour%12 or 12}:{stamp:%M} {'am' if stamp.hour<12 else 'pm'}"
    body = '<ul class="legs">' + "".join(row(l, d) for d, l in items) + "</ul>"
    hide = " hidden" if items else ""
    body += f'<p class="none"{hide}>Nothing is listed right now. Send us your route and dates on WhatsApp and we will ask operators for you.</p>'
    body += f'<p class="note">Updated {stamp.day} {stamp:%b %Y}, {hour}. Legs sell or change at short notice, so we confirm availability and the final price in writing before you pay.</p>'
    s = PAGE.read_text(encoding="utf-8")
    new, n = re.subn(r"(<!--LEGS-->).*?(<!--/LEGS-->)", lambda m: m[1] + body + m[2], s, flags=re.S)
    if n != 1: sys.exit("Refused: list markers not found")
    PAGE.write_text(new, encoding="utf-8")
    print(f"{len(items)} legs written")
main()

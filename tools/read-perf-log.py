"""Läs en eller flera lokala prestandaloggar från MIDI-Beat utan att ändra filerna."""
import argparse
import json
from pathlib import Path

def read(path):
    doc=json.loads(path.read_text(encoding="utf-8-sig"))
    if doc.get("format") != "MIDI-Beat performance log":
        raise ValueError(f"{path.name} är ingen prestandalogg från MIDI-Beat")
    device=doc["device"]
    print(f"\n{path.name} • {device.get('model','?')} • {device.get('build','?')}")
    delay=(device.get("audio") or {}).get("output")
    if delay is not None:
        print(f"Uppgiven utgångslatens vid export {delay*1000:.0f} ms")
    groups={}
    covered=built=length=0
    for i,x in enumerate(doc["sessions"],1):
        category=x["graphics"],x["kind"]
        groups.setdefault(category,[]).append(x)
        for event in x.get("events",[]):
            if len(event)==3 and event[1] in ("lyrics","audio","batch","smb","shared"):
                print(f"  #{i} vid {event[0]} s • {event[1]} • {event[2]}")
        if x["kind"]!="song":
            continue
        print(f"\n#{i} {x['venue']} {x['graphics']} • {x.get('length','?')} s • {x.get('notes','?')} noter • {x['fps']} bilder/s")
        t=x.get("startup") or {}
        c,b=t.get("sceneCoverMs"),t.get("sceneBuildMs")
        if c is None or b is None:
            print("  Starttider saknas")
            continue
        before=(c-b)/1000
        print(f"  Laddskärm {c/1000:.3f} s, före scenbygget {before:.3f} s, scenbygget {b/1000:.3f} s")
        if t.get('warmMs') is not None:
            print(f"  Därav förvärmning {t['warmMs']} ms i scenbygget")
        if x.get("length",0)>0:
            length+=x["length"]
            covered+=c
            built+=b
            print(f"  Före bygget per minut musik {60*before/x['length']:.2f} s")
        p=t.get("phases")
        if p:
            print("  Trumläge",p.get("drumMode"),"Återanvändning",p.get("reused","–"))
            if 'disk' in p:
                print(f"  Lokal trumcache {p['disk']}")
            for k,title in [("setupMs","Förberedelser"), ("vocalsMs","Sångväntan"),
                            ("assetsMs","Grafikfiler"), ("drumsMs","Trumläge totalt"),
                            ("lookupMs","  Kontroll och läsning"), ("copyMs","  Kopiering"), ("writeMs","  Disklagring"), ("copyAndChartMs","  Kopia och notdata"), ("workerMs","  Tråden totalt"),
                            ("splitMs","    Separering"), ("packMs","    Packning"),
                            ("primeMs","  Förläsning"), ("paintMs","Väntan på bild")]:
                if k in p:
                    print(f"  {title:<26} {p[k]:>6} ms")
            if 'packedBytes' in p:
                print(f"  Packad ljudfil {p['packedBytes']/1048576:.1f} MiB, filstorlek säger inget om RAM")
            if c>0 and 'splitMs' in p:
                print(f"  Separering som andel av laddskärmen {100*p['splitMs']/c:.1f} %")
    if covered>0:
        print(f"\nTotalt under laddskärm {covered/1000:.3f} s. Före scenbygget {(covered-built)/1000:.3f} s ({100*(1-built/covered):.1f} %).")
    for group,rows in groups.items():
        seconds=sum(s["seconds"] for s in rows)
        frames=sum(s["frames"] for s in rows)
        if seconds and frames:
            cpu=sum(s["frames"]*s["cpu"]["mean"] for s in rows)/frames
            late=sum(s["frames"]*s["over"]["ms34"] for s in rows)/frames
            print(f"  {' '.join(group)} • {seconds:.1f} s • {frames/seconds:.2f} bilder/s • CPU {cpu:.2f} ms • cirka {late:.2f} % över 34 ms")
    for i,x in enumerate(doc["sessions"],1):
        for a in x.get("stalls",[]):
            if a["ms"]>5000:
                print(f"  #{i} uppehåll utanför snittet {a['ms']} ms i {a['from']} → {a['to']}")
            elif a['ms']>=(300 if x['kind']=='menu' else 80):
                print(f"  #{i} {a['s']} s • {a['ms']} ms i {a['from']} → {a['to']} • nivå {a['before']} → {a['after']}")
if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("filer",type=Path,nargs="+")
    for path in parser.parse_args().filer:
        read(path)

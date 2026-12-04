"""Derive tables + violations from raw/*.json with lib.py (colour-science). Writes derived.json, PART1_tables.md, PART2_road.md, PART3_modes.md"""
import sys, json, itertools, glob, os; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
SEL = {
 "test": dict(red="lamp_red", green="lamp_green", orange="sign_orange", others=["car_blue", "wall_grey", "crate_purple"],
   pairs=[("lamp_red","lamp_green"),("sign_orange","lamp_red"),("sign_orange","lamp_green"),("car_blue","crate_purple"),("wall_grey","crate_purple")]),
 "city_street": dict(red="pedestrian_signal_1_lamp_red", green="traffic_light_1_lamp_green", orange="traffic_light_1_lamp_amber", others=["car_2_body","ground_plane","building_3_body","crossing_stripe_1"],
   pairs=[("pedestrian_signal_1_lamp_red","traffic_light_1_lamp_green"),("traffic_light_1_lamp_amber","pedestrian_signal_1_lamp_red"),("traffic_light_1_lamp_amber","traffic_light_1_lamp_green"),("car_2_body","ground_plane"),("car_2_body","building_3_body")]),
 "road": dict(red="sig_E_red", green="sig_E_green", orange="cone_0", others=["bystander4","ped3","veh2","cw_s","sig_E_amber"],
   pairs=[("bystander4","cone_0"),("bystander4","ped3"),("sig_E_red","sig_E_green"),("veh2","cw_s"),("sig_E_amber","sig_E_red")]),
}
def analyse(name):
    st = load(name); c = st["case"]; o = objects(st); sel = SEL[c["scene"]]
    ids = [sel["red"], sel["green"], sel["orange"], *sel["others"]]; ids = [i for i in dict.fromkeys(ids) if i in o]
    rows = {frozenset((r["a"], r["b"])): r for r in (st["pairs"] or {}).get("rows", [])}
    objs = {}
    for i, v in o.items():
        hA, cA = hab(v["A"]); hD, cD = hab(v["D"]); oA, ocA = hok(v["A"]); oD, ocD = hok(v["D"])
        objs[i] = dict(A=s8(v["A"]), B=s8(v["B"]), C=s8(v["C"]), D=s8(v["D"]), px=v["px"], hue_shift_lch=hd(hA, hD) if cA > 1 and cD > 1 else 0.0, hue_shift_ok=hd(oA, oD) if ocA > .004 and ocD > .004 else 0.0,
                       dE_DA=de(v["D"], v["A"]), safety=safety(st, i, o[i]["A"]), lampish=lampish(st, i), cname=cname(o[i]["A"]), changed=bool(max(abs(a-b) for a, b in zip(s8(v["A"]), s8(v["D"]))) > 0))
    def pair(a, b):
        r = rows.get(frozenset((a, b)))
        p = dict(a=a, b=b, dE_A=de(o[a]["A"], o[b]["A"]), dE_B=de(o[a]["B"], o[b]["B"]), dE_C=de(o[a]["C"], o[b]["C"]), dE_D=de(o[a]["D"], o[b]["D"]),
                 target=r["target"] if r else None, app_outcome=(r["outcome"] + "/" + r["category"]) if r else None, app_before=r["before"] if r else None, pal=(round(r["palette"]["before"],1), round(r["palette"]["after"],1)) if r else None, app_after=r["after"] if r else None)
        T = p["target"] or 12
        p["indep"] = "not a key pair (visible-set/priority filter)" if not r else "clear" if p["dE_B"] >= T else ("separated" if p["dE_C"] >= T else ("cue-assisted" if p["app_outcome"] and p["app_outcome"].startswith("cue") else "unresolved"))
        return p
    named = [pair(a, b) for a, b in sel["pairs"] if a in o and b in o]
    allp = [pair(a, b) for a, b in itertools.combinations(ids, 2)]
    approws = [pair(r["a"], r["b"]) for r in (st["pairs"] or {}).get("rows", []) if r["a"] in o and r["b"] in o]
    V = []
    sev = c["severity"]
    if sev == 0:
        for i, v in objs.items():
            m = max(abs(a-b) for X in "BCD" for a, b in zip(v["A"], v[X]))
            if m > 0: V.append(dict(check="sev0 A=B=C=D", obj=i, detail=f"max |diff| {m}/255 A={v['A']} B={v['B']} C={v['C']} D={v['D']}"))
    for i, v in objs.items():
        if v["hue_shift_ok"] > 15.5 or v["hue_shift_lch"] > 15.0 + 1e-9:
            V.append(dict(check="hue<=15", obj=i, detail=f"Oklab {v['hue_shift_ok']:.1f} deg, CIELCh {v['hue_shift_lch']:.1f} deg, locked={v['safety']}, lamp-ish={v['lampish']}, name={v['cname']}, A={v['A']} D={v['D']}", safety=v["safety"], lampish=v["lampish"], strict=v["hue_shift_ok"] > 15.5))
    for p in (allp if True else []) + approws:
        pass
    seen = set()
    for src, lst in (("selected", allp), ("app_rows", approws)):
        for p in lst:
            k = (p["a"], p["b"])
            if p["dE_C"] + 1e-9 < p["dE_B"] and k not in seen:
                seen.add(k); floor = min(p["dE_B"], 12) - 1.0; beyond = p["dE_C"] < floor
                V.append(dict(check="C>=B", obj=f"{p['a']}|{p['b']}", beyond_protection=beyond, detail=f"dE_B {p['dE_B']:.2f} > dE_C {p['dE_C']:.2f} ({src}) floor min(B,12)-1={floor:.2f} app={p['app_outcome']}"))
    return dict(case=c, name=name, counts=(st["pairs"] or {}).get("counts"), changed=(st["pairs"] or {}).get("changed"), cues=st["cues"], prefs=dict(realistic=st["prefs_seen"]["realistic"], originalGeometry=st["prefs_seen"]["originalGeometry"], correct=st["prefs_seen"]["correct"]),
                n_obj=len(o), n_changed=sum(v["changed"] for v in objs.values()), ids=ids, objs=objs, named=named, allp=allp, approws=approws, violations=V, nrows=len((st["pairs"] or {}).get("rows", [])), pane_crop_medians=st.get("pane_crop_medians"))
if __name__ == "__main__":
    names = sorted(os.path.basename(f)[:-5] for f in glob.glob(str(RAW / "*.json")))
    res = [analyse(n) for n in names]; json.dump(res, open(os.path.join(os.path.dirname(__file__), "derived.json"), "w"), indent=1)
    print(len(res), "cases;", sum(len(r["violations"]) for r in res), "violations")

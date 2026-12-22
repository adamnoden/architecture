"""Paired finite-detail plate. The replay owns the dimensions."""
def drawing(r):
    p,e,t = r['pier'],r['pressure'],r['court']
    ink,sea,red,pale,mint,sand = '#193347','#006960','#a13822','#dbe6ef','#bce6d9','#f9dcc2'
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1480 1060">',
           '<title>Pier access, bearing and two court sections</title>',
           '<rect width="1480" height="1060" fill="white"/><g fill="#193347" font-family="DejaVu Sans">']

    def text(x,y,s,n=17,c=ink):
        out.append(f'<text x="{x:g}" y="{y:g}" font-size="{n}" fill="{c}">{s}</text>')

    def path(points,colour=ink,fill="none"):
        xy=' '.join(f'{X(x):g},{Y(y):g}' for x,y in points)
        tag = 'polygon' if fill!='none' else 'polyline'
        out.append(f'<{tag} points="{xy}" stroke="{colour}" stroke-width="2" fill="{fill}" fill-opacity=".72"/>')

    def rect(box,fill,stroke=ink):
        x,y,u,v = box
        path([(x,y),(u,y),(u,v),(x,v)],stroke,fill)

    text(38,50,'STR    /    Access and support limits',32)
    text(866,48,'HISTORICAL RC200    /    UNADOPTED    /    mm    /    N ↑',19,red)
    out.append('<path d="M38 78H1442 M38 520H1442 M760 100V1008" stroke="#91a8b5"/>')
    from diagonal_and_tray import clip
    text(38,123,'01    P32    /    contact in plan',23)
    X,Y=lambda x:65+(x-3840)*1.72,lambda y:478-(y-4210)*1.4
    path(e['face'],ink,pale)
    path(clip(e['face'],0,e['cut'],1),red,sand)
    path([(e['cut'],4210),(e['cut'],4445)],red)
    path([(3840,e['head'][1]),(3990,e['head'][1])],sea)
    text(64,493,'P45–P32 axis in green',16,sea)
    for i,s in enumerate([f"Cut X {e['cut']:g} for ±2",f"Loss {e['lost']:.1f} mm²",
            f"{e['lostFraction']:.2%} of face area",'No capacity inference',
            f"West shift {e['shift']:.3f}",f"Available {e['westRoom']:.3f}",'Zero area on head line']):
        text(380,183+i*45,s,18,red if i in (1,6) else ink)
    text(796,123,'02    Centred pier    /    landing section in plan',23)
    X,Y=lambda x:810+(x-2360)*.65,lambda y:456-(y-3150)*.263
    x,y,u,v=p['pier']
    a,b=p['landing']
    rect([2360,3150,p['alternative'][0],a],pale)
    rect([p['alternative'][0],b,3270,b+154],pale)
    rect(p['pier'],sand,red)
    text(824,205,'Stair side',16)
    text(1124,165,'Protected partition',16)
    text(829,260,'X 2817.5',16)
    text(824,443,'Study wall',16)
    text(1240,265,f"North {p['gaps'][1]:g}",17,red)
    text(1240,365,f"South {p['gaps'][0]:g}",17,red)
    path([(2360,p['pathY']),(3270,p['pathY'])],sea)
    text(810,490,'Green line needs the wall 211.5 south for R300 + 25',17,sea)
    text(38,568,'03    Open trough    /    plan reservation',23)
    X,Y=lambda x:68+(x-7650)*2.42,lambda y:946-(y-5750)*1.43
    x,y,u,v=t['host']
    a,b=t['openX']
    rect(t['host'],pale)
    rect([a,y,b,v],mint,sea)
    for l,h in t['chutes']:
        rect([t['tipX']-5,l,t['tipX']+5,h],sand,red)
    text(65,974,f"X {x:g} – {u:g}   /   Y {y} – {v}",16)
    text(64,605,'Guard west   /   tips in rust',16)
    for i,s in enumerate(['Two open-faced chutes','No panel or enclosed drop',
                         f"Clear {t['openWidth'][0]} → {t['openWidth'][1]}",
                         'Adverse tip gaps 62 / 16.5','North slot end 11 adverse',
                         f"Terminal ≤ {t['terminal']:.3f} at best W",'Both blocked isolate trough']):
        text(360,638+i*48,s,18,red if i==6 else ink)
    text(796,568,'04    Covered drop    /    opposing settings',23)
    X,Y=lambda x:810+(x-7710)*9,lambda y:861-y*10
    rect([7712,0,7745.5,20],pale)
    rect([7715,0,7734,20],sand,red)
    rect([7715,0,7730,20],mint,sea)
    text(814,639,'X 7715 fixed west cheek',16)
    text(1150,661,'East X    /    clear mm²',17)
    for i,q in enumerate(t['covered']):
        text(1150,706+i*49,f"{q['east']}    {q['area']:g} vs {q['demandArea']:g}",18,sea if q['spare']>=0 else red)
    text(810,903,'Green to X7730    /    extended stress trial to X7734',17)
    text(810,949,'Both retain the panel lift and fixed pickup.',17)
    text(38,1024,'HOLD    /    signed transfer and protected access',18,red)
    text(796,1024,'HOLD    /    survey, blockage warning and cleaning trial',18,red)
    return '\n'.join(out+['</g></svg>',''])

"""Paired finite-detail plate. The replay owns the dimensions."""
def drawing(r):
    d,t = r['rc'],r['tray']
    ink,sea,red,pale,mint,sand = '#193347','#006960','#a13822','#dbe6ef','#bce6d9','#f9dcc2'
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1480 1060">',
           '<title>RC200 diagonal and revised east court capture</title>',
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

    text(38,50,'STR    /    Two local alternatives',32)
    text(866,48,'HISTORICAL RC200    /    UNADOPTED    /    mm    /    N ↑',19,red)
    out.append('<path d="M38 78H1442 M38 520H1442 M760 100V1008" stroke="#91a8b5"/>')
    text(38,123,'01    Constant width through C',23)
    X,Y=lambda x:48+.168*x,lambda y:468-.168*(y-2700)
    x,y,w,h=d['header']
    rect([x,y,x+w,y+h],pale)
    a,b,u,_=d['stair']
    rect([a,b,a+u,b+180],sand,red)
    text(200,161,'Stair opening   /   south edge '+str(b))
    path(d['band'],sea,mint)
    path(d['stations'],sea)
    for name,(x,y),dx,dy in zip('WCE',d['stations'],[0,-22,-132],[38,49,-35]):
        text(X(x)+dx,Y(y)+dy,f'{name}   {x:g}, {y:.7g}',16)
    text(398,453,f"Length {d['length']:.3f}    /    width 200",18,sea)
    text(398,483,f"Aperture spare {d['apertureWorst']:.3f} adverse")
    text(794,123,'02    E   /   header end in plan',23)
    X,Y=lambda x:960+(x-u0)*1.13,lambda y:323-(y-v0)*1.13
    u0,v0=d['stations'][2]
    x,y,w,h=d['header']
    rect([u0-122,y,x+w,y+h],pale)
    path([(u0-122,d['courtBoxStart']),(x+w,d['courtBoxStart'])],red)
    path(d['patches'][2]['vertices']+d['patches'][2]['vertices'][:1],red)
    path(d['patches'][0]['vertices'],sea,mint)
    path([(u0,v0),(d['gridHeads'][3][0],v0)],ink)
    text(803,183,f"Ring box Y {d['courtBoxStart']:g}",16,red)
    text(800,468,'Nominal patches    /    ±2 in checks',16)
    for j,p in enumerate(d['patches']):
        text(1110,195+j*52,f"L {p['L']}   /   Y spare {p['ySpare']:+.3f}",18,sea if j==0 else red)
    text(1110,364,f"Limit L {d['Lmax']:.3f}",19)
    text(1110,407,f"Header Z {d['headerZ'][1]} – {d['headerZ'][2]}")
    text(1110,438,f"Finish {d['headerZ'][0]}    /    slab {d['slab']['bottom']}")
    text(1110,469,'No local radial intersection')
    text(38,569,'03    East court   /   panel and work feet',23)
    X,Y=lambda x:66+(x-7500)*1.4,lambda y:960-(y-5750)*.83
    rect(t['strip'],mint,sea)
    rect(t['pulled'],pale)
    rect(t['panel'],pale)
    for a,b in t['lands']:
        rect([t['panel'][0],a,t['panel'][2],b],sand)
    for a,b in t['slots']:
        rect([t['x'][0],a,t['x'][2],b],mint,sea)
    for foot in t['feet']:
        x,y,u,v=foot['box']
        rect([max(7500,x),y,u,min(v,6165)],sand,red)
        text(X(max(7500,x))+9,Y(y)-9,foot['state'],16,red)
    text(66,608,'Feet clipped   /   separate states',15)
    text(68,991,f"South boundary Y {t['strip'][1]}",17,sea)
    for j,line in enumerate(['Strip 100 × 223','X 7550 – 7650','Y 5750 – 5973','Panel 90 × 98','Lift 30, west 100','Outlets 5900 / 5950','Solid 30, worst 28','N gap 2, worst 0','No support credit']):
        text(574,638+j*39,line,15,red if j>6 else ink)
    text(794,569,'04    Continuous trough   /   Y–Z',23)
    X,Y=lambda x:815+2.25*(x-t['y'][0]),lambda z:783-31*(z-290.25)
    path([(y,z) for y,z,_ in t['trayYZ']],sea)
    for a,b in t['slots']:
        path([(a,289.95),(b,289.95)],ink)
        text(X((a+b)/2)-24,823,f'{(a+b)/2:g}')
    text(800,625,'Vertical exaggerated    /    clear lip Z 290.25')
    text(1003,662,f"North rise {t['rises'][2]:.2f}    /    back spare {t['backSpare']:g}")
    text(797,708,f"Saddle +{t['rises'][1]:.3f}",17,sea)
    text(1257,823,'North →')
    text(796,879,'Opposing ±1 levels    /    1 in 15 saddle fails by 0.567',18,red)
    text(796,922,'Trial 1 in 14, 10, 42    /    minimum spare 0.143',18,sea)
    text(796,966,f"Y 5750 needs Z ≤ {t['grade']['endMax']:.3f} at best W",18)
    text(38,1036,'HOLD    /    seat continuity, restraint and anchorage',18,red)
    text(796,1036,'HOLD    /    support, formed slots and independent outfall',18,red)
    return '\n'.join(out+['</g></svg>', ''])

"""Paired finite-detail plate. The replay owns the dimensions."""
def drawing(r):
    w,e,t = r['west'],r['east'],r['catch']
    ink,sea,red,pale,mint,sand = '#193347','#006960','#a13822','#dbe6ef','#bce6d9','#f9dcc2'
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1480 1060">',
           '<title>West and east seat limits and direct pickup</title>',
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

    text(38,50,'STR    /    Seats and direct pickup',32)
    text(866,48,'HISTORICAL RC200    /    UNADOPTED    /    mm    /    N ↑',19,red)
    out.append('<path d="M38 78H1442 M38 520H1442 M760 100V1008" stroke="#91a8b5"/>')
    text(38,123,'01    W    /    conditional section X–Z',23)
    X,Y=lambda x:70+(x-240)*1.34,lambda z:480-(z-3060)*.81
    a,b=w['core']
    bottom,top,function,finish,ffl=w['floor']
    centre=(a+b)/2
    rect([a,3060,b,bottom],pale)
    rect([centre,bottom,468,top],pale)
    rect([w['minX'],bottom,centre,top],mint,sea)
    rect([a,top,b,ffl],pale)
    rect([b,top,468,top+function],sand)
    rect([b,top+function,468,ffl],mint)
    x,u=w['trials'][0]['body']
    path([(x,bottom),(u,bottom)],red)
    text(130,285,'Reach',16,sea)
    text(230,294,'RC200')
    text(117,446,'Core 140')
    for i,val in enumerate([f"FFL {ffl}    /    {function} + {finish}",f"Upper course at {top}",
            f"Reach {w['reach']:.3f} west",f"Min X {w['minX']:.3f}",f"Bed to {bottom} unknown",
            '134 trial leaves 1–5 shoulders',f"Return gap {w['returnGaps'][0]:.3f}"]):
        text(410,180+47*i,val,18,red if i>=4 else ink)
    text(795,123,'02    E    /    widened footprint X–Y',23)
    X,Y=lambda x:950+(x-e['x'])*1.25,lambda y:339-(y-e['y'])*1.1
    lo,hi=e['patchY']
    rect([e['core'][0],lo,e['core'][1],hi],pale)
    path([(e['core'][0],e['archStart']),(e['core'][1],e['archStart'])],red)
    path([(e['x']-70,e['y']),(e['x']+70,e['y'])])
    path([(e['x'],lo),(e['x'],hi)],sea)
    path([(3950,lo),(3950,hi)],red)
    path([(3950,e['y']),(e['limitX'],e['y'])],red)
    text(796,174,f"Ring begins Y {e['archStart']:.3f}",16,red)
    text(822,493,'Axis in green    /    P32 in red',16)
    for i,val in enumerate([f"Y {lo:.3f} – {hi:.3f}",f"Extension {e['extension']:.3f} each",
            f"X spare {e['xSpare']:.3f}",f"Extreme X {e['limitX']:.3f}",f"P45 share {100*e['edge']['P45']:.3f}%",
            f"Head to Z {e['Z'][1]} less bed",f"Finished underside {e['Z'][0]}"]):
        text(1113,177+i*48,val,18,red if i in (3,4) else ink)
    text(38,569,'03    Direct catch    /    X–Y',23)
    X,Y=lambda x:62+(x-7650)*2.6,lambda y:964-(y-5750)*1.38
    state=t['states'][0]
    a,b,u,v=t['host']
    rect(t['host'],pale)
    p,q=state['channel']
    rect([p,b,q,v],mint,sea)
    rect(state['panel'],sand)
    for l,h in t['seats']:
        rect([l,state['panel'][1],h,state['panel'][3]],pale)
    for l,h in t['slots']:
        rect([state['dropout'][0],l,state['dropout'][1],h],sand,red)
    path([(7650,t['feet'][0]['box'][1]),(7675,t['feet'][0]['box'][1])],red)
    text(55,630,'North foot begins at 5975',16,red)
    text(61,994,f"X {a:g} – {u:g}   /   Y {b} – {v}",16)
    for i,val in enumerate(['Beam shoulder 100','3 each side, 1 adverse',
            f"P36 overlap {t['capOverlap'][1]:g} along Y",'Panel lifts 30 then west 100',
            'Pickup and drop stay fixed',f"Channel {t['channelWidth']}    /    {t['channelWorst']} adverse",
            f"Best terminal {t['line']['endMax']:.3f}",'Independent site level missing']):
        text(366,627+i*48,val,18,red if i>5 else ink)
    text(795,569,'04    Pickup    /    X–Z at Y5900',23)
    X,Y=lambda x:800+(x-7710)*7.6,lambda z:878-(z-265)*7.6
    l,h=state['dropout']
    rect([l,258,h,state['pickup'][1][1]],pale)
    path(state['pickup'],sea)
    tx,tz=t['tip']
    path([(tx,tz),(7750,280)],ink)
    path([(tx,t['tipSkin']),(7750,280-(tz-t['tipSkin']))],ink)
    path([(tx,t['pickupZ']),(tx,t['tipSkin'])],red)
    text(805,683,f"Tip X {tx:g}   /   skin {t['tipSkin']:.3f}")
    text(807,969,'Drop clear 7 × 17',16)
    for i,val in enumerate([f"Gap {t['tipGap']:.3f}",f"Worst {t['tipWorst']:.3f}",'Pickup 1 in 6',
            'Clear area 140 → 119','No capacity credit','Both blocked',
            f"Eye limit {t['warning']['eyeLimit']:.3f}",'No visible alarm proved']):
        text(1160,628+i*48,val,17,red if i>=4 else ink)
    text(38,1032,'HOLD    /    continuity, bedding, centroid and moment path',18,red)
    text(795,1032,'HOLD    /    support, blockage warning and discharge',18,red)
    return '\n'.join(out+['</g></svg>', ''])

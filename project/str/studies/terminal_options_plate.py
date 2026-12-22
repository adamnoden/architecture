"""Dimensioned local projections and signed limiting sections."""
def drawing(result):
    s, c = result['study'], result['court']
    a, b = s['local']
    ink, teal, red = '#162e43', '#006f70', '#aa3e22'
    pale, mint, clay = '#e1e9ef', '#c4e8df', '#f8d5bf'
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 1080">',
           '<title>Local stair offset and separate court strip | dimensional holds</title>',
           '<rect width="1500" height="1080" fill="white"/><g font-family="DejaVu Sans" fill="#162e43">']

    def label(x, y, value, size=18, colour=ink):
        out.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{colour}">{value}</text>')

    def line(x, y, u, v, colour=ink, dash="none"):
        out.append(f'<path d="M{x:g} {y:g} L{u:g} {v:g}" fill="none" stroke="{colour}" stroke-width="2" stroke-dasharray="{dash}"/>')

    def plan(X, Y, rect, fill, stroke=ink):
        x, y, u, v = rect
        out.append(f'<rect x="{X(x):g}" y="{Y(v):g}" width="{X(u)-X(x):g}" height="{Y(y)-Y(v):g}" fill="{fill}" stroke="{stroke}" stroke-width="2" fill-opacity=".65"/>')

    label(36, 48, 'STR    /    Local changes at two constrained junctions', 30)
    label(1060, 46, 'UNADOPTED     /     mm     /     N ↑', 21, red)
    line(36, 70, 1464, 70)
    line(742, 94, 742, 1028)
    label(36, 115, '01    Study    /    steel comparison only', 24)
    label(770, 115, '02    Court    /    separate wet strip', 24)
    X = lambda x: 60+(x-2600)*.66
    Y = lambda y: 580-(y-2500)*.46
    plan(X,Y,s['turn']['finished'],pale)
    plan(X,Y,s['turn']['core'],pale)
    plan(X,Y,[s['arm'][0],s['arm'][1],3175,s['arm'][3]],pale)
    plan(X,Y,[2600,s['capY'][0],s['axis'],s['capY'][1]],clay,red)
    label(73, 206, 'Fixed cap', 17, red)
    for x in s['fire']:
        line(X(x),Y(2580),X(x),Y(3375),ink,'6 6')
    plan(X,Y,a['pad'],mint,teal)
    plan(X,Y,[a['flange'][0],a['flange'][1],a['flange'][2],s['returnAfterY']],mint,teal)
    line(X(a['axis']),Y(2580),X(a['axis']),Y(s['returnAfterY']),teal)
    line(X(s['axis']),Y(3247.5),X(a['axis']),Y(3247.5),red)
    label(49, 361, 'L return', 16)
    label(49, 390, '140 core', 16)
    label(49, 417, '+ 27 each', 16)
    label(65, 586, f"Pad  {a['pad'][0]:g} – {a['pad'][2]:g}", 16, teal)
    for j,(title,num) in enumerate([
        ('Fixed fire sides', ' / '.join(f'{q:g}' for q in s['fire'])),
        ('Trial web axis', f"X {a['axis']:g}   (+{s['hard']:g})"),
        ('Cap to web face', f"{a['webFaceGap']:g} gap"),
        ('Earliest return', f"Y {s['returnAfterY']:g}"),
        ('Finish margin', f"{a['minimumFireGaps'][1]:g}"),
        ('Full relief', f"+{s['full']:g}   →   X {b['axis']:g}")]):
        label(465,172+j*68,title,16)
        label(465,199+j*68,num,19,red if j in (2,4) else teal)
    X = lambda x: 810+(x-7300)*.93
    Y = lambda y: 555-(y-5750)*.68
    plan(X,Y,[7300,c['ramp'][1],c['ramp'][2],c['ramp'][3]],pale)
    plan(X,Y,c['strip'],mint,teal)
    plan(X,Y,c['panel'],pale)
    for foot in c['feet']:
        plan(X,Y,foot['box'],clay,red)
        label(X(foot['box'][0])+8,Y(foot['box'][3])+23,foot['state'],16,red)
    line(800,Y(c['coverY']),1250,Y(c['coverY']))
    label(905,166,f"Cover begins Y {c['coverY']}",16)
    label(792,580,'Ramp',16)
    label(1005,580,f"X {c['strip'][0]} – {c['strip'][2]}",16,teal)
    for j,f in enumerate(c['feet']):
        label(1250,225+j*133,f"{f['state']} work foot",18,red)
        for k,key in enumerate(('strip','panel','liftedWest')):
            label(1250,253+j*133+k*25,('Strip','Panel','Pulled')[k]+'   '+' × '.join(f'{v:g}' for v in f[key]),16)
    label(1250,530,'Separate states',16,red)
    line(36,611,708,611)
    line(770,611,1464,611)
    label(36,655,'03    Upper return    /    X–Z setback trial',22)
    label(770,655,'04    Bare edge    /    limiting Y–Z grade',22)
    X = lambda x: 70+(x-2700)*1.15
    Y = lambda z: 943-(z-s['ceiling'])*2
    toe, top = s['transition'][0], s['soffit']
    core = s['turn']['core']
    plan(X,Y,[core[0],s['ceiling'],core[2],toe],pale)
    plan(X,Y,[core[0],toe,core[2]-s['full'],top],mint,teal)
    line(X(core[2]),Y(toe),X(core[2]-s['full']),Y(top),red)
    line(X(s['fire'][0]),Y(top),X(s['fire'][0]),Y(top+27),red)
    line(X(s['flange'][0]),Y(top),X(s['flange'][2]),Y(top),ink)
    label(301,721,f"UB underside {top:g}",16)
    label(141,885,f"{s['reserve']} held",16)
    label(320,795,f"Core left {s['fixedWestCore']:g} with finish",18,teal)
    label(320,836,f"1:1 trial short by {-s['topOnlySlopeSpare']:g}",18,red)
    label(320,877,f"Pad + beds + head ≤ {s['package']:g}",18)
    label(320,914,'Depths and restraint unknown',17)
    label(72,971,f"Ceiling {s['ceiling']}   /   fixed west core face",17)
    g = c['grade']
    X = lambda y: 855+(y-c['strip'][1])*1.28
    Y = lambda z: 933-(z+72)*9
    left, right = X(c['strip'][1]),X(c['strip'][3])
    line(X(c['edgeY'][0]),Y(c['bare']),right,Y(c['bare']),ink)
    label(952,733,f"Fixed edge Z {c['bare']:.3f} at W {c['wRange'][1]}",17)
    line(left,Y(g['endMax']),right,Y(g['startMax']),teal)
    line(right,Y(c['bare']),right,Y(g['startMax']),red,'5 5')
    label(800,846,f"← South    /    {c['length']} run    /    {g['minimumFall']:g} fall",17,teal)
    label(1175,858,f"Start ≤ {g['startMax']:.3f}",17)
    label(800,964,f"Y {c['strip'][1]}   end ≤ {g['endMax']:.3f}",18,red)
    label(1240,964,f"Y {c['strip'][3]}",17)
    label(36,1030,'HOLD    /    joint, plank and fire closure',18,red)
    label(770,1030,'HOLD    /    temporary supports, invert and visible overflow',18,red)
    return '\n'.join(out+['</g></svg>', ''])

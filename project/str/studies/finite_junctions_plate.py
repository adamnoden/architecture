"""Two local sections and two inspection details. Geometry comes from the receipt."""


def drawing(r):
    s, t = r['study'], r['court']
    c, receive = t['source'], t['receiver']
    ink, teal, rust = '#193349', '#00695e', '#aa431f'
    grey, green, sand = '#e2eaf0', '#d1ede5', '#f4e1cb'
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1190">',
           '<title>Study shoulder and east court discharge limits</title>',
           '<rect width="1600" height="1190" fill="white"/>',
           '<g font-family="DejaVu Sans,sans-serif" fill="#193349">']

    def text(x, y, value, size=17, colour=ink):
        out.append(f'<text x="{x:g}" y="{y:g}" font-size="{size}" fill="{colour}">{value}</text>')

    def line(x, y, u, v, colour=ink, dash='none', width=1.5):
        out.append(f'<path d="M{x:g} {y:g} L{u:g} {v:g}" stroke="{colour}" stroke-width="{width}" stroke-dasharray="{dash}"/>')

    def box(x, y, w, h, fill, stroke=ink):
        assert min(w, h) > 0
        out.append(f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="{fill}" stroke="{stroke}"/>')

    def poly(points, colour):
        coords = ' '.join(f'{x:g},{y:g}' for x, y in points)
        out.append(f'<polygon points="{coords}" fill="{colour}" stroke="{ink}"/>')

    text(32, 44, 'STR   /   Study shoulder and east court discharge', 30)
    text(1070, 43, 'GEOMETRY ONLY    /    UNADOPTED    /    mm', 19, rust)
    line(32, 66, 1568, 66)
    line(706, 88, 706, 1118)
    text(32, 108, '01    Study    /    steel Y–Z at A', 23)
    text(32, 140, f"FFL {s['ffl']} only     ·     Study south     /     protected route north")
    k = 2.18
    sy = lambda y: 292+(y-s['axis'][1])*k
    z = lambda h: 458-(h-s['ceiling'])*k
    top, neck = s['head'][1::2], s['neck'][1::2]
    low, high = s['transitionZ']
    soffit, ceiling = s['soffit'], s['ceiling']
    box(sy(neck[0]), z(soffit)-45, k*(neck[1]-neck[0]), 45, grey)
    text(200, z(soffit)-17, 'Complete flange')
    box(sy(top[0]), z(soffit), k*(top[1]-top[0]), z(high)-z(soffit), '#fff6eb', rust)
    text(166, z(soffit)+32, f"Pad + beds + head   ≤ {s['remainingForPadBedsAndHead']:g}", 17, rust)
    poly([(sy(top[0]), z(high)), (sy(top[1]), z(high)), (sy(neck[1]), z(low)), (sy(neck[0]), z(low))], green)
    box(sy(neck[0]), z(low), k*(neck[1]-neck[0]), 247, '#f9fafb')
    for u, v in [(s['faces'][0], neck[0]), (neck[1], s['faces'][1])]:
        box(sy(u), z(ceiling), k*(v-u), 92, sand)
        text(sy(u)+14, z(ceiling)+53, str(s['dry']))
        line(sy(u), z(ceiling), sy(u), z(low), rust, '4 5')
    for h in [soffit, high, low, ceiling]:
        line(sy(top[1]), z(h), 512, z(h))
    text(523, z(soffit)+6, f'Z{soffit:g}')
    text(523, z(high)-4, f'Z{high:g}')
    text(523, z(low)+14, f'Z{low:g}')
    text(523, z(ceiling)+6, f'Z{ceiling:g}')
    line(34, z(ceiling), sy(s['faces'][0]), z(ceiling), teal, '7 5')
    text(179, 359, f"Reserve sensitivity   {s['reserve']:g}")
    text(178, 389, 'Continuity unresolved', 17, rust)
    text(228, 510, f"Neck   {neck[1]-neck[0]:g}")
    text(34, 590, f"Shoulder {s['offsets'][0]:g} each side    /    trial rise {s['trialRise']:g} including setting")
    text(34, 619, f"Gross {s['gross']:g}    /    net {s['net']:g}    /    internal layer depths unknown", 17, rust)
    line(32, 649, 675, 649)
    text(32, 691, '02    West starter    /    plan at J', 22)
    x = lambda u: 95+(u-s['head'][0])*1.56
    y = lambda v: 912-(v-s['axis'][1])*1.56
    for name, fill in [('head', green), ('pad', sand), ('flange', grey)]:
        a, b, d, e = s[name]
        box(x(a), y(e), (d-a)*1.56, (e-b)*1.56, fill)
    line(x(s['axis'][0]), 760, x(s['axis'][0]), 1043, teal, '7 5')
    text(58, 733, f"Head X{s['head'][0]:g} – {s['head'][2]:g}     /     pad X{s['pad'][0]:g} – {s['pad'][2]:g}")
    text(304, 784, f"A  X{s['axis'][0]:g}")
    text(306, 888, 'Flange')
    text(306, 915, 'unchanged')
    text(306, 955, f"e = {s['eccentricity']:g}")
    text(55, 1071, 'West gaps   2 + 2 nominal    /    both zero at adverse setting')
    text(55, 1101, 'Separate neck placement would lose full contact.', 17, rust)

    text(742, 108, f"03    Court east    /    X–Z through Y{t['station']:g}", 23)
    text(742, 140, 'West discharge     /     stainless trial     /     separate outer break')
    k = .79
    x = lambda u: 769+k*(u-c['beamX'][0])
    z = lambda h: 552-h*k
    tip, face, inner, rear = t['x']
    def rect(xs, zs, fill):
        box(x(xs[0]), z(zs[1]), k*(xs[1]-xs[0]), k*(zs[1]-zs[0]), fill)
    rect(c['beamX'], [-265, c['beamZ'][1]], grey)
    rect(c['dpc'], c['z'], sand)
    rect(c['core'], [c['z'][1], 455], grey)
    rect(c['finish'], [0, 455], green)
    rect([rear, c['dpc'][0]], c['z'], '#f1f7fa')
    rect([t['rearSheet'][1], c['core'][0]], [-30, 455], '#f1f7fa')
    rect(c['weather'], [c['beamZ'][1], t['outerBand'][0]], sand)
    for layer in t['outerLayers']:
        rect(c['weather'], layer['z_mm'], ink if layer['material'] == 'slate' else sand)
    rect(c['weather'], [t['outerBand'][1], t['requiredSlotZ'][0]], sand)
    rect(c['weather'], [t['requiredSlotZ'][1], 455], sand)
    v = t['invert']
    for i in range(3):
        depth = t['leafSkinVertical'] if i < 2 else t['traySkinVertical']
        a, b = t['x'][i:i+2]
        poly([(x(a), z(v[i])), (x(b), z(v[i+1])), (x(b), z(v[i+1]-depth)), (x(a), z(v[i]-depth))], teal)
    rect(t['rearSheet'], [v[3]-t['traySkinVertical'], t['backTop']], teal)
    line(x(tip), z(v[0]+t['clear'][1]), x(inner), z(v[2]+t['clear'][1]), teal, 'none', 2)
    line(x(inner), z(t['stopTopZ'][0]), x(rear), z(t['stopTopZ'][1]), rust, '4 3')
    text(748, 171, f"Tip {v[0]:g}   /   face {v[1]:g}   /   throat {v[2]:g}   /   rear {v[3]:g}   /   return {t['backTop']:g}", 16, teal)
    text(745, 301, 'Probe →', 16)
    line(745, z(v[0]+10)+(x(tip)-745)/10, x(inner), z(v[2]+10), teal, '5 3')
    text(752, 387, 'Outer')
    text(752, 409, 'break')
    text(752, 431, '120–250')
    text(991, 390, 'Glass', 15)
    text(1108, 390, 'Core')
    text(975, 610, f"{c['dpc'][0]-rear:g}", 15)
    text(1067, 618, 'Header')
    text(805, 734, f"court-E     Z{c['beamZ'][1]:g}    /    continues to {c['beamZ'][0]:g}")
    text(1256, 224, 'Gap 50    /    drop 0', 18, rust)
    text(1256, 264, f"Sheet {t['gauge']:g}   /   mouth 7 × 20")
    text(1256, 298, f"Projection {face-tip:g}    /    leaf {inner-face:g}")
    text(1256, 332, 'Dashed   stop behind')
    text(1256, 389, f"Core X{c['core'][0]:g} – {c['core'][1]:g}")
    text(1256, 424, f"Header X{c['dpc'][0]:g} – {c['dpc'][1]:g}")
    text(1256, 459, f"Grid axis X{c['head'][0]:g}")
    text(1256, 494, f"Offset +{c['eccentricity']:g} east")
    text(1256, 529, f"My {c['cases'][0]['aboutHead'][4]:+.4f} kNm per kN")
    text(1256, 590, 'Wet level unknown.', 17, rust)
    text(1256, 621, 'No tray or discharge')
    text(1256, 649, 'assumed in the source.')
    line(740, 778, 1568, 778)
    text(742, 815, '04    Weeps and stops', 20)
    for a, b in t['stopY']:
        box(808, 865+(a-t['stopY'][0][0])*.72, 65, (b-a)*.72, rust)
    box(808, 865, 65, (t['stopY'][1][1]-t['stopY'][0][0])*.72, 'none')
    for u in t['outletY']:
        h = 865+(u-t['stopY'][0][0])*.72
        box(743, h-4, 65, 8, teal)
        text(885, h+6, f'Y{u:g}')
    text(745, 851, 'West ←    /    +Y down', 16)
    text(747, 1090, f"{t['stopRise']:g} upstands at both ends", 16)
    text(1041, 815, '05    Receiver    /    relative levels', 20)
    text(1041, 850, 'West ←     1:30     /     fall exaggerated', 16)
    poly([(1100, 935), (1420, 908), (1420, 950), (1100, 977)], sand)
    line(1082, 989, 1438, 959, teal, 'none', 4)
    line(1100, 912, 1420, 885, rust, '7 4')
    text(1430, 922, 'W')
    text(1228, 946, f"Lift {t['lift']:g}")
    text(1042, 1024, f"Fixed plane    W − 20 to W − {20+receive['drop']:.3f}")
    text(1042, 1056, f"Downstream ≤ W − {30+receive['drop']:.3f}    /    trial gap 10")
    text(1042, 1090, 'Fall retained with panel removed.', 16, teal)
    line(32, 1125, 1568, 1125)
    text(32, 1162, 'HOLD    /    Resolve shoulder bedding, protected closure, tray termination, surveyed wet levels and accessible discharge. No physical acceptance.', 18)
    return '\n'.join(out+['</g></svg>', ''])

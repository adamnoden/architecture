"""Print the Study lining comparison from the owning room-kit compiler receipts."""
import argparse
import io
import json
import math
from pathlib import Path

from reportlab.lib.colors import Color, black, white
from reportlab.lib.pagesizes import A3, landscape
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

CUT, PROFILE, PRIMARY, SECONDARY = (0.50, 0.35, 0.25, 0.18)
CONTEXT = Color(.4, .4, .4)
TIMBER = Color(.90, .90, .90)
MINERAL = Color(.96, .96, .96)
INK = black


def label(c, point, text, size=7.5, font="Helvetica", right=False):
    c.setFillColor(INK)
    c.setFont(font, size)
    draw = c.drawRightString if right else c.drawString
    draw(point[0] * mm, point[1] * mm, text)


def line(c, start, finish, weight=SECONDARY, ink=INK, dotted=False):
    c.saveState()
    c.setStrokeColor(ink)
    c.setLineWidth(weight * mm)
    if dotted:
        c.setDash(1.6 * mm, .9 * mm)
    c.line(*(v * mm for v in (*start, *finish)))
    c.restoreState()


def rect(c, bounds, weight=PRIMARY, fill=None, ink=INK, dotted=False):
    c.saveState()
    x0, y0, x1, y1 = bounds
    c.setStrokeColor(ink)
    c.setLineWidth(weight * mm)
    if fill is not None:
        c.setFillColor(fill)
    if dotted:
        c.setDash(1.6 * mm, .9 * mm)
    c.rect(x0 * mm, y0 * mm, (x1 - x0) * mm, (y1 - y0) * mm, fill=int(fill is not None))
    c.restoreState()


def circle(c, point, radius, fill=white):
    c.saveState()
    c.setFillColor(fill)
    c.setStrokeColor(INK)
    c.setLineWidth(SECONDARY * mm)
    c.circle(point[0] * mm, point[1] * mm, radius * mm, fill=1)
    c.restoreState()


def tick_dimension(c, start, end, text, leader=0):
    line(c, start, end)
    for x, y in (start, end):
        line(c, (x-.9,y-.9), (x+.9,y+.9))
    if start[1] == end[1]:
        label(c, (start[0]+leader, start[1]+2), text, size=6.5)
    else:
        label(c, (start[0]+2, (start[1]+end[1])/2), text, size=6.5)


def cut_crop(c, bounds):
    x0, y0, x1, y1 = bounds
    p = c.beginPath()
    p.rect(x0*mm, y0*mm, (x1-x0)*mm, (y1-y0)*mm)
    c.clipPath(p, stroke=0)


def cut_material(c, view, bounds, tone, crosscut):
    cut = view.box(bounds)
    rect(c, cut, weight=CUT, fill=tone)
    c.saveState()
    x0, y0, x1, y1 = cut
    cut_crop(c, (x0+CUT/2, y0+CUT/2, x1-CUT/2, y1-CUT/2))
    run = y1-y0
    for index in range(math.ceil(((x1-x0)+run)/2.4)):
        base = x0-run+index*2.4
        start, end = (y1,y0) if crosscut else (y0,y1)
        line(c, (base,start), (base+run,end), ink=CONTEXT)
    c.restoreState()


class View:
    def __init__(self, c, paper, model, scale):
        self.c = c
        self.paper = paper
        self.model = model
        self.scale = scale

    def point(self, x, y):
        return self.paper[0]+(x-self.model[0])/self.scale, self.paper[1]+(y-self.model[1])/self.scale

    def box(self, bounds):
        x0, y0, x1, y1 = bounds
        return (*self.point(x0, y0), *self.point(x1, y1))

    def rect(self, bounds, **style):
        rect(self.c, self.box(bounds), **style)

    def line(self, start, finish, **style):
        line(self.c, self.point(*start), self.point(*finish), **style)


def header(c, series, title, note):
    label(c, (17, 280), "Ovid’s House", 10, "Helvetica-Bold")
    label(c, (403, 280), series, 7.5, right=True)
    line(c, (17, 275), (403, 275))
    label(c, (17, 259), title, 30, "Times-Roman")
    label(c, (17, 250), note, 8)


def footer(c, packet, scale_note):
    line(c, (17, 20), (403, 20))
    label(c, (17, 12.5), "Reference House   /   Occupied Study   /   Pre-site comparison", 7.5)
    label(c, (403, 12.5), f"{scale_note}   /   A3 landscape at 100%   /   {packet}", 7.5, right=True)


def scale_bar(c, origin, model_length, scale):
    x, y = origin
    length = model_length/scale
    line(c, (x, y), (x+length, y), weight=PRIMARY)
    for dx in (0, length/2, length):
        line(c, (x+dx, y-1), (x+dx, y+1), weight=PRIMARY)
    label(c, (x, y+2.5), "0", 6.5)
    label(c, (x+length, y+2.5), str(model_length)+" mm", 6.5, right=True)


def arched_opening(c, view, bounds, radius, centre_z, spring, role, draw_sill=True):
    x0, sill, x1, _ = bounds
    centre = (x0 + x1) / 2
    sections = 48
    head = []
    for i in range(sections + 1):
        x = x0 + (x1 - x0) * i / sections
        z = centre_z + math.sqrt(max(0, radius**2 - (x - centre)**2))
        head.append((x, z))
    outline = c.beginPath()
    outline.moveTo(*(v * mm for v in view.point(x0, sill)))
    for point in [(x0, spring), *head, (x1, spring), (x1, sill)]:
        outline.lineTo(*(v * mm for v in view.point(*point)))
    if draw_sill:
        outline.close()
    c.setFillColor(white)
    c.setStrokeColor(INK)
    c.setLineWidth(role * mm)
    c.drawPath(outline, stroke=1, fill=int(draw_sill))


def elevation(c, result, origin, model_crop, removable, scale):
    wall, trial = result["wall"], result["trial"]
    view = View(c, origin, model_crop, scale)
    c.saveState()
    cut_crop(c, view.box(model_crop))
    for reserve in wall["reserves"]:
        if reserve["role"] == "retained-mineral-window-surround":
            view.rect(reserve["box"], weight=SECONDARY, fill=MINERAL)
    for window in result["windows"]:
        if window["selected"]:
            o = result["windowProfile"]
            x0, sill, x1, crown = window["box"]
            arched_opening(c, view, window["box"], o["radiusMm"], o["centreZMm"], o["springZMm"], PROFILE)
            frame = result["frame"]
            if frame is not None:
                middle, half = (x0 + x1) / 2, frame["widthMm"] / 2
                inset = frame["normalInsetMm"]
                # The outer E0 comparison profile is owned. Glazing bars,
                # sash subdivisions and moulding are withheld.
                arched_opening(c, view, (middle-half,sill,middle+half,crown-inset),
                               o["radiusMm"]-inset, o["centreZMm"], frame["shoulderZMm"], PRIMARY, draw_sill=False)
        else:
            view.rect(window["box"], weight=PROFILE, fill=white)
    for part in wall["pieces"]:
        bounds = trial["selected"]["trialFaceXZMm"] if removable and part["id"] == trial["selected"]["pieceId"] else part["faceBox"]
        view.rect(bounds, weight=PRIMARY, fill=TIMBER)
    for trim in wall["trims"]:
        x0, x1 = trim["intervalMm"]
        view.rect((x0, 0, x1, trim["heightMm"]), fill=TIMBER)
    for reserve in wall["reserves"]:
        if reserve["role"] == "independent-service-opening":
            view.rect(reserve["box"], fill=white, dotted=True)
            gx, gz = reserve["box"][:2]
            if gz+28 < model_crop[3] and model_crop[0] <= gx < model_crop[2]:
                label(c, view.point(gx+25, gz+50), "G1 reserve", 6.5)
    view.line((model_crop[0],0), (model_crop[2],0), weight=PROFILE)
    if removable:
        params = trial["request"]["parameters"]
        for r in trial["geometry"]["retainers"]:
            point = view.point(*r["centreXZMm"])
            circle(c, point, params["washerOutsideDiameterMm"]/(2*scale))
            circle(c, point, params["sleeveOutsideDiameterMm"]/(2*scale), fill=black)
        for pull in trial["geometry"]["pulls"]:
            px, pz = pull["centreXZMm"]
            diameter = params["pullHeadDepthMm"]
            centres = result["pullCentresMm"]
            if centres is None:
                circle(c, view.point(px,pz), diameter/(2*scale))
            else:
                # Catalogued centre spacing and bar section, with bend shape withheld.
                view.rect((px-diameter/2, pz-centres/2, px+diameter/2, pz+centres/2), fill=white)
    c.restoreState()
    return view


def elevations(c, result):
    edge = result["windowXZMm"][2]
    # These are camera crops, not architectural offsets. Both alternatives
    # in a case receive exactly the same orthographic projection.
    crop = (edge-1070, 0, edge+700, 2900)
    close_crop = (edge-180, 130, edge+700, 750)
    trial = result["trial"]
    selected = trial["selected"]
    header(c, "Study lining  /  Interior elevations", "One bay, two linings",
           "The matched south-wall views keep the window surround, skirting, adjoining faces and independent G1 opening.")
    line(c, (210, 36), (210, 243), ink=CONTEXT)
    for x, removable, bounds, title in (
        (17, False, selected["sourceFaceXZMm"], "Fixed oak wainscot"),
        (223, True, selected["trialFaceXZMm"], "Straight-draw oak trial"),
    ):
        overall = elevation(c, result, (x+27, 100), crop, removable, 20)
        inset = elevation(c, result, (x+27, 33), close_crop, removable, 10)
        label(c, (x+124, 234), title, 13, "Helvetica-Bold")
        for i, note in enumerate(("Retained in the design.", "Separate G1 provides service access.") if not removable else
                                 ("Five visible retainers and two pulls.", "Loaded removal withheld.")):
            label(c, (x+124, 226-i*5), note, 7.5)
        label(c, (x+124, 121), "South wall 1:20", 7.5)
        scale_bar(c, (x+124, 105), 600, 20)
        label(c, (x+124, 86), "Lower face 1:10", 7.5)
        label(c, (x+124, 79), f"Cut face width {bounds[2]-bounds[0]:g} mm", 7.5)
        label(c, (x+124, 73), "Plain joints shown at source limits.", 7.5)
        label(c, (x+124, 67), "Sill is shown at its opening datum.", 7.5)
        if result["frame"] is None:
            label(c, (x+124, 61), "Frame profile withdrawn for this move.", 7.5)
        scale_bar(c, (x+124, 40), 300, 10)
        if removable:
            label(c, (x+124, 54),
                  f"Grip screen: {trial['checks']['fingerThroatMm']:g} / {trial['request']['parameters']['fingerThicknessMm']:g} mm.",
                  7.5)
        for x_edge in bounds[0], bounds[2]:
            edge_p, base_p = overall.point(x_edge, 0)
            line(c, (edge_p, base_p-3), (edge_p, base_p-1))
        low, high = inset.point(bounds[0], bounds[1])[0], inset.point(bounds[2], bounds[1])[0]
        dim_y = inset.point(bounds[0], bounds[1])[1]+10
        tick_dimension(c, (low,dim_y), (high,dim_y), f"{bounds[2]-bounds[0]:g}", leader=11)
    footer(c, "01 / 02", "Elevations 1:20 and 1:10")
    c.showPage()


def leader(c, view, model_point, label_point, text):
    target = view.point(*model_point)
    x, y = label_point
    elbow = (target[0]+4 if x>target[0] else target[0]-4, y-.9)
    line(c, target, elbow)
    if x > target[0]:
        line(c, elbow, (x-1, y-.9))
    else:
        line(c, elbow, (x+1, y-.9))
    label(c, label_point, text, 6.5, right=x<target[0])


def lower_section(c, result, origin):
    trial = result["trial"]
    s, p, g, checks = (trial["selected"], trial["request"]["parameters"], trial["geometry"], trial["checks"])
    core, finish = s["coreYMm"], s["finishYMm"]
    bottom = s["trialFaceXZMm"][1]
    skirt = next(t for t in result["wall"]["trims"] if t["intervalMm"][0] <= g["lands"][0]["centreXMm"] <= t["intervalMm"][1])
    backing = core + checks["backingEndFromCoreMm"]
    back = g["padFrontYMm"]
    y0, y1 = (core + q for q in g["lands"][0]["fromCoreYMm"])
    view = View(c, origin, (core-12, bottom-24), .5)
    label(c, (origin[0], origin[1]+106), "Hard bearing below the oak", 12, "Helvetica-Bold")
    label(c, (origin[0], origin[1]+101), "Section on a lower land   /   2:1 enlarged", 7.5)
    view.rect((core-8, bottom-24, core, bottom+24), weight=CUT, fill=black)
    cut_material(c, view, (core, bottom-24, backing, bottom+24), MINERAL, False)
    view.rect((finish, bottom-24, finish+skirt["projectionMm"], skirt["heightMm"]), weight=CUT, fill=TIMBER)
    cut_material(c, view, (back, bottom, back+p["thicknessMm"], bottom+24), TIMBER, True)
    view.rect((y0, bottom-p["landThicknessMm"], y1, bottom), weight=CUT, fill=CONTEXT)
    view.line((finish, bottom), (finish, bottom+24), dotted=True)
    # Unknown attachment is deliberately a broken interface, not a steel fixing.
    view.line((y0, bottom-p["landThicknessMm"]/2), (core, bottom-p["landThicknessMm"]/2), dotted=True)
    leader(c,view,(y1,bottom-1.5),(origin[0]+79,origin[1]+56),"Hard toe")
    leader(c,view,(back+p["thicknessMm"],bottom+14),(origin[0]+94,origin[1]+81),"12 mm trial oak")
    leader(c,view,(finish-1,bottom+20),(origin[0]+116,origin[1]+92),"Retained finish datum")
    leader(c,view,(finish+skirt["projectionMm"],bottom-14),(origin[0]+124,origin[1]+24),"Separate skirting")
    # Retained backing is controlled. Exact seat support/web remains unresolved.
    label(c, (origin[0], origin[1]-6), "Dashed at the toe root: fixing into its retained support needs verification.", 7.5)
    label(c, (origin[0], origin[1]-11), f"Adverse skirt clearance {checks['toeSkirtClearanceMm']:.2f} mm.", 7.5)


def retainer_section(c, result, origin):
    trial = result["trial"]
    s, p, g, checks = (trial["selected"], trial["request"]["parameters"], trial["geometry"], trial["checks"])
    core, finish = s["coreYMm"], s["finishYMm"]
    back = g["padFrontYMm"]
    cut_z = g["retainers"][0]["centreXZMm"][1]
    backing = core+checks["backingEndFromCoreMm"]
    pad = back-p["padThicknessMm"]
    sleeve_end = pad+p["padThicknessMm"]+p["sleeveLengthMm"]
    washer_end = sleeve_end+p["washerStackMm"]
    radius = p["sleeveOutsideDiameterMm"]/2
    view = View(c, origin, (core-12, cut_z-24), .5)
    label(c, (origin[0], origin[1]+106), "Proposed restraint at a side screw", 12, "Helvetica-Bold")
    label(c, (origin[0], origin[1]+101), "Section along one fixing axis   /   2:1 enlarged", 7.5)
    view.rect((core-8, cut_z-24, core, cut_z+24), weight=CUT, fill=black)
    cut_material(c, view, (core, cut_z-24, backing, cut_z+24), MINERAL, False)
    slot = p["sideSlotHeightMm"]/2
    for low, high in [(cut_z-24, cut_z-slot), (cut_z+slot,cut_z+24)]:
        cut_material(c, view, (back,low,back+p["thicknessMm"],high), TIMBER, True)
    # Cut extents of the pad above and below the thread are left open. Its
    # thickness and axial placement are sourced, its full profile is unproved.
    view.line((pad,cut_z-radius-2),(pad,cut_z+radius+2),weight=PROFILE)
    view.line((back,cut_z-radius-2),(back,cut_z+radius+2),weight=PROFILE)
    view.rect((back,cut_z-radius,sleeve_end,cut_z+radius), weight=PRIMARY)
    outside = p["washerOutsideDiameterMm"]/2
    view.rect((sleeve_end,cut_z-outside,washer_end,cut_z+outside), weight=PRIMARY, fill=MINERAL)
    view.line((washer_end-p["screwLengthMm"],cut_z),(washer_end+3,cut_z), dotted=True)
    view.line((finish,cut_z-24),(finish,cut_z+24), dotted=True)
    leader(c,view,(pad,cut_z+4),(origin[0]+97,origin[1]+87),"Fixed tapped pad")
    leader(c,view,(sleeve_end,cut_z+radius),(origin[0]+101,origin[1]+65),"Sleeve through dry slot")
    leader(c,view,(washer_end,cut_z+outside),(origin[0]+112,origin[1]+45),"Washer stack")
    label(c, (origin[0], origin[1]-6),
          f"Thread entry {checks['minimumThreadEntryMm']:.2f}–{checks['maximumThreadEntryMm']:.2f} mm. Capacities unqualified.", 7.5)
    label(c, (origin[0], origin[1]-11),
          f"Pad to mineral backing {checks['padBackingReserveMm']:.2f} mm worst case.", 7.5)


def arrow(c, a, b):
    line(c, a, b, weight=PRIMARY)
    angle = math.atan2(b[1]-a[1], b[0]-a[0])
    for sign in (-1,1):
        line(c, b, (b[0]-2.8*math.cos(angle+sign*.43), b[1]-2.8*math.sin(angle+sign*.43)), weight=PRIMARY)


def motion_plans(c, result):
    t = result["trial"]
    p, s, g = (t["request"]["parameters"], t["selected"], t["geometry"])
    x0, _, x1, _ = s["trialFaceXZMm"]
    thin_face = p["thicknessMm"]-p["thicknessToleranceMm"]
    front = g["padFrontYMm"]+p["padSettingToleranceMm"]+p["sleeveLengthMm"]+p["sleeveLengthToleranceMm"]
    base = front-thin_face
    finish=s["finishYMm"]
    motion=result["removal"]["withdrawal"]
    steps=[
        ("A   Restrain", "Five room-facing screws", 0),
        ("B   Start the draw", f"Toe screen fails at {motion['earlyDrawMm']:g} mm", motion["earlyDrawMm"]),
        ("C   Withheld", f"{p['drawMm']:g} mm requested stroke", p["drawMm"]),
    ]
    for index, (title, subtitle, offset) in enumerate(steps):
        xx = 17+index*85
        v = View(c,(xx,54),(x0-70,base-25),10)
        v.line((x0-70,finish),(x1+70,finish),weight=PROFILE)
        for land in g["lands"]:
            start,stop=(s["coreYMm"]+y for y in land["fromCoreYMm"])
            lx,width=land["centreXMm"],land["widthMm"]
            v.rect((lx-width/2,start,lx+width/2,stop),fill=CONTEXT)
        v.rect((x0,base+offset,x1,front+offset),fill=None if index else TIMBER,dotted=index>0)
        if index == 2:
            arrow(c,v.point(x1+35,front),v.point(x1+35,front+p["drawMm"]))
        label(c,(xx,78),title,10,"Helvetica-Bold")
        label(c,(xx,73),subtitle,7.5)
    label(c, (17, 44), "Three plan positions at 1:10. The first movement is below the resolution of this scale.", 7.5)
    label(c, (17, 37), f"{motion['installedToeContactMm']:.2f} mm adverse seated contact → "
          f"{motion['adverseToeContactAtHalfMillimetreMm']:.2f} mm after {motion['earlyDrawMm']:g} mm. Required {p['minimumLandContactMm']:g} mm.", 8, "Helvetica-Bold")
    label(c, (17, 30), "Skirting and mineral lining carry no gravity. A verified independent receiver is needed before release.", 7.5)


def receiving_concept(c, result):
    concept = result["receivingConcept"]
    header_x, header_y = 274, 81
    if concept is None:
        label(c, (header_x,header_y), "Receiving position withheld for this case", 10, "Helvetica-Bold")
        return
    trial = result["trial"]
    face = trial["selected"]["trialFaceXZMm"]
    side = concept["lateralTravelMm"]
    bed = concept["bedXYMm"]
    shift = trial["request"]["parameters"]["drawMm"]
    y0 = trial["geometry"]["padFrontYMm"]+shift
    y1 = y0+trial["request"]["parameters"]["thicknessMm"]
    v = View(c, (header_x, 51), (bed[0]-100, bed[1]-60), 10)
    v.rect(bed, dotted=True)
    v.rect((face[0]+side, y0, face[2]+side, y1), fill=TIMBER, dotted=True)
    x = concept["westKeeperXMm"]
    v.line((x,bed[1]-12),(x,bed[3]+12),weight=PROFILE,dotted=True)
    v.line((bed[0]-100, trial["selected"]["finishYMm"]), (bed[2]+100, trial["selected"]["finishYMm"]), weight=PROFILE)
    label(c, (header_x,header_y), "Separate receiver concept 1:10", 10, "Helvetica-Bold")
    label(c, (header_x,75), "Dashed: bench, parked face and west keeper corridor.", 7.5)
    label(c, (header_x,44), f"Study sequence: {shift:g} mm out, then {side:g} mm east.", 7.5)
    label(c, (header_x,38), "Keep the final grip until the receiver restraint engages.", 7.5)
    label(c, (header_x,32), "To reverse, secure a right grip, release the keeper and regain both grips.", 7.5)


def details(c, result, original_grip):
    header(c, "Study lining  /  Mechanical comparison", "Where the draw stops",
           "The oak bears on two metal toes. The centre sleeve locates the face. Five accessible screws restrain it.")
    approach = result["removal"]["approach"]
    if approach["state"] == "geometry-rejected":
        if not approach["bodyInsideRoom"]:
            label(c, (17, 242), "Rejected approach: the driver stance leaves the finished room.", 8, "Helvetica-Bold")
        elif approach["gripThroatMm"] < approach["requiredGripMm"]:
            label(c, (17, 242), "Rejected approach: the pull throat is too narrow for the grip challenge.", 8, "Helvetica-Bold")
        else:
            label(c, (17, 242), "Rejected approach: the driver or loaded access envelope fails.", 8, "Helvetica-Bold")
    lower_section(c, result, (17, 119))
    retainer_section(c, result, (158, 119))
    line(c,(299,102),(299,228),ink=CONTEXT)
    label(c,(308,225),"Before any release",12,"Helvetica-Bold")
    for index, text in enumerate((
        "Gauge both seats and the dry joints.",
        "Set and positively restrain an independent receiver.",
        "Hold one pull before releasing the centre screw.",
        "Capture all five sets, then hold both pulls.",
    )):
        label(c,(308,214-index*6),text,7.5)
    label(c,(308,179),"Before the hands come off",12,"Helvetica-Bold")
    for index, text in enumerate((
        "A fixed stop alone cannot secure the upright face.",
        "Bench, keeper and support take-up need proof.",
        "Seat both lands. Refit the centre and four other sets.",
        "Screws do not correct a seat or a damaged finish.",
    )):
        label(c,(308,168-index*6),text,7.5)
    t = result["trial"]
    checks, params = t["checks"], t["request"]["parameters"]
    label(c,(308,129),"Grip and setting",12,"Helvetica-Bold")
    projection = params["pullProjectionMm"]
    for index, text in enumerate((
        f"Original grip {original_grip['gripThroatMm']:g} mm against {original_grip['requiredGripMm']:g} mm.",
        f"Shown grip {checks['fingerThroatMm']:g} mm with {projection:g} mm projection.",
        f"Finish-plane reserve {checks['faceDepthReserveMm']:.2f} mm adverse.",
        "No service aperture is mapped behind the face.",
    )):
        label(c,(308,118-index*6),text,7.5)
    line(c,(17,91),(403,91))
    motion_plans(c,result)
    receiving_concept(c, result)
    footer(c,"02 / 02","Sections 2:1 enlarged · plan 1:10")
    c.showPage()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("receipt", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--case", choices=("current","comparison","alternate","failure"), default="comparison")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    records = json.loads(args.receipt.read_text())
    record = records[args.case]
    if record["trial"]["selected"] is None or record["removal"]["withdrawal"] is None:
        raise SystemExit(f"Study plate withheld for {args.case}: owning source unavailable")
    rendered = io.BytesIO()
    c = canvas.Canvas(rendered, pagesize=landscape(A3), invariant=1)
    c.setTitle("Ovid’s House — Study lining review")
    c.setAuthor("Ovid’s House")
    c.setSubject(f"Study lining / {args.case} / {record['removal']['source']['digest']}")
    elevations(c, record)
    details(c, record, records["current"]["removal"]["approach"])
    c.save()
    if args.check:
        if args.output.read_bytes() != rendered.getvalue():
            raise SystemExit(f"Stale {args.output}")
    else:
        args.output.write_bytes(rendered.getvalue())


if __name__ == "__main__":
    main()

"""Real HTTP/compiler acceptance for the engineering document editor."""
import argparse
import json
import subprocess
import tarfile
from pathlib import Path
from time import monotonic
from urllib.parse import urljoin


def ready(page, revision, timeout=120000):
    from playwright.sync_api import expect
    expect(page.locator('#analysis')).to_have_text(f'Engineering ready for revision {revision}.', timeout=timeout)


def roof_svg(page):
    return page.locator('#current-roof').evaluate("img => decodeURIComponent(img.src.split(',')[1])")


def lighting_svg(page):
    return page.locator('#current-lighting').evaluate("img => decodeURIComponent(img.src.split(',')[1])")


def await_native_hold(page, predicate):
    # Pump callbacks for an authentic intercepted response, not a timed guess.
    deadline = monotonic() + 120
    while not predicate() and monotonic() < deadline:
        page.wait_for_timeout(100)
    assert predicate(), 'The authenticated native response was never held'


def check_document_replacement_intents(page, url):
    """An older asynchronous replacement must not take over a later owner intent."""
    from playwright.sync_api import expect

    def pick(document):
        with page.expect_file_chooser() as chooser:
            page.get_by_role('button', name='Import JSON').click()
        chooser.value.set_files({'name': 'owner-document.json', 'mimeType': 'application/json',
                                 'buffer': json.dumps(document).encode()})

    page.goto(url)
    ready(page, 0)
    expected_before = page.locator('#identity').inner_text()
    response = page.request.get(urljoin(page.url, '/api/engineering/document'), timeout=120000)
    assert response.ok
    source = response.json()
    held_steel = []
    steel_compile = []

    def hold_open(route):
        response = route.fetch(timeout=120000)
        assert response.ok
        held_steel.append((route, response))

    def observe_compile(request):
        if request.url.endswith('/api/engineering/compile') and request.method == 'POST':
            ticket = request.post_data_json['ticket']
            if 'steelPrecast' in json.loads(ticket['documentJson'])['stages']:
                steel_compile.append(ticket)

    page.route('**/api/engineering/steel-document', hold_open)
    page.on('request', observe_compile)
    page.get_by_role('button', name='Open steel/precast comparison').click()
    await_native_hold(page, lambda: held_steel)
    with page.expect_response(lambda response: response.url.endswith('/api/engineering/compile'), timeout=120000) as compiled:
        page.locator('#pitch').fill('27')
        page.locator('#pitch').press('Enter')
    assert compiled.value.ok
    active = 'Compiled document ' + compiled.value.json()['documentIdentity']['digest']
    assert active != expected_before
    ready(page, 1)
    expect(page.locator('#identity')).to_have_text(active)
    expect(page.get_by_role('button', name='Undo', exact=True)).to_be_enabled()
    with page.expect_response(lambda response: response.url.endswith('/api/engineering/steel-document')) as delivered:
        held_steel[0][0].fulfill(response=held_steel[0][1])
    assert delivered.value.body()
    page.wait_for_load_state('networkidle', timeout=120000)
    assert not steel_compile, 'Superseded steel source was sent to the compiler'
    ready(page, 1)
    expect(page.locator('#identity')).to_have_text(active)
    expect(page.get_by_role('button', name='Undo', exact=True)).to_be_enabled()
    page.unroute('**/api/engineering/steel-document', hold_open)
    page.remove_listener('request', observe_compile)

    earlier = json.loads(json.dumps(source))
    later = json.loads(json.dumps(source))
    earlier['stages']['roofPitch']['pitchDeg'] = 26
    later['stages']['roofPitch']['pitchDeg'] = 28
    held_import = {}

    def hold_import(route):
        ticket = route.request.post_data_json['ticket']
        sent = json.loads(ticket['documentJson'])
        pitch = sent.get('stages', {}).get('roofPitch', {}).get('pitchDeg')
        if pitch not in (26, 28):
            route.continue_()
            return
        response = route.fetch(timeout=120000)
        assert response.ok
        reply = response.json()
        assert json.loads(reply['ticket']['documentJson']) == sent
        held_import[pitch] = (route, response, reply)

    page.route('**/api/engineering/compile', hold_import)
    pick(earlier)
    await_native_hold(page, lambda: 26 in held_import)
    pick(later)
    await_native_hold(page, lambda: 28 in held_import)
    history = page.locator('#identity').evaluate_handle("""node => {
        const values = [node.textContent]
        const record = entries => {
            for (const entry of entries) for (const child of entry.removedNodes) values.push(child.textContent)
            values.push(node.textContent)
        }
        const observer = new MutationObserver(record)
        observer.observe(node, {childList: true})
        return {finish: () => { record(observer.takeRecords()); observer.disconnect(); return values }}
    }""")
    for pitch in (26, 28):
        with page.expect_response(lambda response: response.url.endswith('/api/engineering/compile')) as delivered:
            route, response, _ = held_import[pitch]
            route.fulfill(response=response)
        assert delivered.value.body()
    wanted = held_import[28][2]['documentIdentity']['digest']
    expect(page.locator('#identity')).to_have_text('Compiled document ' + wanted, timeout=120000)
    discarded = held_import[26][2]['documentIdentity']['digest']
    assert 'Compiled document ' + discarded not in history.evaluate('watcher => watcher.finish()')
    ready(page, 0)
    expect(page.locator('#pitch')).to_have_value('28')
    expect(page.locator('#storage')).to_have_text('Loaded saved document; all stages and bindings retained.')
    expect(page.get_by_role('button', name='Undo', exact=True)).to_be_disabled()
    page.unroute('**/api/engineering/compile', hold_import)

    invalid = json.loads(json.dumps(source))
    invalid['stages']['roofPitch']['pitchDeg'] = 24
    held_invalid = []

    def hold_error(route):
        sent = json.loads(route.request.post_data_json['ticket']['documentJson'])
        if sent.get('stages', {}).get('roofPitch', {}).get('pitchDeg') != 24:
            route.continue_()
            return
        response = route.fetch(timeout=120000)
        assert response.status == 422 and 'at least 25' in response.json()['error']
        held_invalid.append((route, response))

    page.route('**/api/engineering/compile', hold_error)
    pick(invalid)
    await_native_hold(page, lambda: held_invalid)
    with page.expect_response(lambda response: response.url.endswith('/api/engineering/compile'), timeout=120000) as admitted:
        pick(earlier)
    assert admitted.value.ok
    current_identity = 'Compiled document ' + admitted.value.json()['documentIdentity']['digest']
    expect(page.locator('#identity')).to_have_text(current_identity, timeout=120000)
    expect(page.locator('#storage')).to_have_text('Loaded saved document; all stages and bindings retained.')
    with page.expect_response(lambda response: response.url.endswith('/api/engineering/compile') and response.status == 422) as delivered:
        route, response = held_invalid[0]
        route.fulfill(response=response)
    assert delivered.value.body()
    page.wait_for_load_state('networkidle', timeout=120000)
    expect(page.locator('#identity')).to_have_text(current_identity)
    expect(page.locator('#storage')).to_have_text('Loaded saved document; all stages and bindings retained.')
    page.unroute('**/api/engineering/compile', hold_error)

    # The currently intended invalid import still has to report a real error
    # while preserving the admitted draft, unlike the superseded 422 above.
    with page.expect_response(lambda response: response.url.endswith('/api/engineering/compile') and response.status == 422,
                              timeout=120000):
        pick(invalid)
    expect(page.locator('#storage')).to_contain_text('at least 25', timeout=120000)
    expect(page.locator('#identity')).to_have_text(current_identity)


def check_accepted_checkpoint(page, url):
    """Unaccepted in-flight or rejected drafts must never overwrite a compiled checkpoint."""
    from playwright.sync_api import expect

    page.goto(url)
    ready(page, 0)
    pitch = page.get_by_label('Roof pitch (degrees)')
    save = page.get_by_role('button', name='Save document')
    storage = page.locator('#storage')
    pitch.fill('27')
    pitch.press('Enter')
    ready(page, 1)
    accepted = page.locator('#identity').inner_text()
    save.click()
    expect(storage).to_have_text('Saved document revision 1.')
    held = []

    def hold_rejection(route):
        ticket = route.request.post_data_json['ticket']
        draft = json.loads(ticket['documentJson'])
        assert draft['stages']['roofPitch']['pitchDeg'] == 24
        reply = route.fetch(timeout=120000)
        assert reply.status == 422 and 'at least 25' in reply.json()['error']
        held.append((route, reply))

    page.route('**/api/engineering/compile', hold_rejection)
    pitch.fill('24')
    pitch.press('Enter')
    await_native_hold(page, lambda: held)
    expect(page.locator('#analysis')).to_have_text('Compiling revision 2…')
    save.click()
    expect(storage).to_contain_text('The browser checkpoint was not changed.')
    with page.expect_response(lambda reply: reply.url.endswith('/api/engineering/compile') and reply.status == 422,
                              timeout=120000) as denied:
        route, reply = held[0]
        route.fulfill(response=reply)
    assert 'at least 25' in denied.value.json()['error']
    expect(page.locator('#analysis')).to_have_text('Revision 2 could not compile.')
    save.click()
    expect(storage).to_contain_text('The browser checkpoint was not changed.')
    with page.expect_download() as download:
        page.get_by_role('button', name='Export JSON').click()
    draft = download.value
    assert draft.suggested_filename == 'ovid-engineering-unaccepted-draft.json'
    assert json.loads(Path(draft.path()).read_text())['stages']['roofPitch']['pitchDeg'] == 24
    page.unroute('**/api/engineering/compile', hold_rejection)
    with page.expect_response(lambda reply: reply.url.endswith('/api/engineering/compile'), timeout=120000) as loaded:
        page.get_by_role('button', name='Load saved document').click()
    assert loaded.value.ok
    assert loaded.value.json()['documentIdentity']['digest'] == accepted.removeprefix('Compiled document ')
    ready(page, 0)
    expect(page.locator('#identity')).to_have_text(accepted)
    expect(pitch).to_have_value('27')


def check_imported_coordination_notes(page, optional_lining, ordinary_lighting):
    """An admitted saved reply owns its notes, even when both imports have revision zero."""
    from playwright.sync_api import expect
    for document, has_lining in [(optional_lining, True), (ordinary_lighting, False)]:
        with page.expect_response(lambda reply: reply.url.endswith('/api/engineering/compile'), timeout=120000) as response:
            with page.expect_file_chooser() as chooser:
                page.get_by_role('button', name='Import JSON').click()
            chooser.value.set_files({'name': 'study-lighting.json', 'mimeType': 'application/json',
                                     'buffer': json.dumps(document).encode()})
        actual = response.value
        assert actual.ok
        reply = actual.json()
        assert json.loads(reply['ticket']['documentJson']) == document
        notes = reply['coordinationDiagnostics']
        assert ('STUDY_LIGHTING_LINING_UNADOPTED' in [note['code'] for note in notes]) is has_lining
        expect(page.locator('#identity')).to_have_text('Compiled document ' + reply['documentIdentity']['digest'])
        ready(page, 0)
        expect(page.locator('#diagnostic-summary')).to_have_text(f'{len(notes)} engineering notes')
        expect(page.locator('#diagnostic')).to_have_text(' '.join(note['message'] for note in notes))
        details = page.locator('#diagnostic-details')
        if notes:
            expect(details).to_be_visible()
        else:
            expect(details).to_be_hidden()


def check_ground_pockets(page, args):
    """Real saved choices and CLI; deferred controls never masquerade as a solve."""
    from playwright.sync_api import expect
    source=json.loads(Path(args.ground_pocket_document).read_text())
    source['stages']['groundPocketLoads']['execution']='deferred'
    with page.expect_file_chooser() as chooser:
        page.get_by_role('button',name='Import JSON').click()
    chooser.value.set_files({'name':'ground-support.json','mimeType':'application/json','buffer':json.dumps(source).encode()})
    # Import keeps the previous revision0 visible until the shared compiler has
    # admitted the new document.  Its old ready label cannot prove import done.
    expect(page.locator('#stage-scope')).to_contain_text('groundPocketLoads',timeout=360000)
    ready(page,0,360000)
    expect(page.locator('#ground-pocket-controls')).to_be_visible()
    expect(page.locator('#ground-pocket-result')).to_contain_text('analysis prepared for this saved revision')
    original_roof=roof_svg(page)
    page.locator('#ground-contact-pitch').fill('125')
    page.get_by_role('button',name='Compare floor support').click()
    ready(page,1,360000)
    with page.expect_download() as download:
        page.get_by_role('button',name='Export JSON').click()
    changed=json.loads(Path(download.value.path()).read_text())
    expected=json.loads(json.dumps(source))
    expected['stages']['groundPocketLoads']['settings']['contactPitchMm']=125
    assert changed==expected
    assert roof_svg(page)==original_roof
    compiled=json.loads(subprocess.run(['node','--import','tsx','scripts/compile-current-design.ts','--bundle','-'],input=json.dumps(changed),text=True,capture_output=True,check=True,timeout=600).stdout)
    result=compiled['engineering']['groundPocketLoads']
    assert result['status']=='analysis-pending'
    assert result['request']['settings']['contactPitchMm']==125
    assert len(result['request']['structuralFloorBodies'])==2
    assert all('lobby' not in body['id'] for body in result['request']['structuralFloorBodies'])
    assert not result['candidateAccepted'] and not result['completeInstalledInventory']
    page.get_by_role('button',name='Undo',exact=True).click()
    ready(page,2,360000)
    expect(page.locator('#ground-contact-pitch')).to_have_value('250')
    with page.expect_download() as download:
        page.get_by_role('button',name='Export JSON').click()
    assert json.loads(Path(download.value.path()).read_text())==source
    if args.screenshot:page.screenshot(path=args.screenshot,full_page=True)
    print('PASS saved ground support import/contact edit/export/CLI/undo; real native solve is a separate proof',flush=True)


def check_finite_joint(page, args):
    """Actual saved width/room/finite choices, CLI and undo; no mocked reply."""
    from playwright.sync_api import expect
    source=json.loads(Path(args.finite_joint_document).read_text())
    source['stages']['floorSection']['finiteJointComparison']['execution']='deferred'
    assert source['stages']['distributedFloor']['cornerWidthsMm']['SW']==200
    with page.expect_file_chooser() as chooser:
        page.get_by_role('button',name='Import JSON').click()
    chooser.value.set_files({'name':'finite-house.json','mimeType':'application/json','buffer':json.dumps(source).encode()})
    expect(page.locator('#stage-scope')).to_contain_text('floorSection',timeout=360000)
    ready(page,0,360000)
    expect(page.locator('#finite-joint-controls')).to_be_visible()
    expect(page.locator('#southwest-core-width')).to_have_value('200')
    expect(page.locator('#finite-joint-result')).to_contain_text('analysis prepared for this saved revision')
    day=lambda:page.locator('#current-study-day').evaluate("img=>decodeURIComponent(img.src.split(',')[1])")
    initial_day=day()
    assert 'SW200' in initial_day
    roof=roof_svg(page)
    page.locator('#southwest-core-width').fill('140')
    page.get_by_role('button',name='Compare corner width',exact=True).click()
    ready(page,1,360000)
    assert day()!=initial_day and '144 floor pieces' in day()
    expect(page.locator('#diagnostic')).to_contain_text('All former renewal witnesses are withheld')
    assert roof_svg(page)==roof
    original_modulus=source['stages']['floorSection']['finiteJointComparison']['youngMPa']
    changed_modulus=16500 if original_modulus!=16500 else 8250
    page.locator('#finite-joint-young').select_option(str(changed_modulus))
    page.get_by_role('button',name='Compare southwest joint',exact=True).click()
    ready(page,2,360000)
    with page.expect_download() as download:
        page.get_by_role('button',name='Export JSON').click()
    changed=json.loads(Path(download.value.path()).read_text())
    expected=json.loads(json.dumps(source))
    expected['stages']['distributedFloor']['cornerWidthsMm']['SW']=140
    expected['stages']['floorSection']['finiteJointComparison']['youngMPa']=changed_modulus
    assert changed==expected
    compiled=json.loads(subprocess.run(['node','--import','tsx','scripts/compile-current-design.ts','--bundle','-'],input=json.dumps(changed),text=True,capture_output=True,check=True,timeout=900).stdout)
    finite=compiled['engineering']['floorSection']['finiteJointComparison']
    assert finite['status']=='analysis-pending' and finite['controls']['youngMPa']==changed_modulus
    assert finite['candidateAccepted'] is False and finite['resistanceAccepted'] is False
    room=compiled['engineering']['studyRoomKit']
    assert len(room['kit']['floor']['parts'])==144
    assert len(compiled['engineering']['floorSection']['native']['heads'])==52
    page.get_by_role('button',name='Undo',exact=True).click()
    ready(page,3,360000)
    expect(page.locator('#finite-joint-young')).to_have_value(str(original_modulus))
    page.get_by_role('button',name='Undo',exact=True).click()
    ready(page,4,360000)
    expect(page.locator('#southwest-core-width')).to_have_value('200')
    assert day()==initial_day and roof_svg(page)==roof
    with page.expect_download() as download:
        page.get_by_role('button',name='Export JSON').click()
    assert json.loads(Path(download.value.path()).read_text())==source
    if args.screenshot:page.screenshot(path=args.screenshot,full_page=True)
    print('PASS shared200/140 structural-room edit, finite modulus request, exported actual CLI and exact undo; loaded finite compute is a separate proof',flush=True)


def current_wet_stages(request=None):
    """Project authored choices from the actual current request, not a second model."""
    studies=Path('project/str/studies')
    if request is None:
        proof=json.loads((studies/'floor-section-proof.json').read_text())
        request=next(c['executedRequest'] for c in proof['controls'] if c['nativeCaseId']=='wet-aligned-quadrature8')
    bearing=request['bearingCase'];masonry=bearing['masonryCase'];vertical=masonry['verticalCase']
    house=vertical['monolithicCase']['houseCase'];joined=house['joinedCase'];floor=joined['floor']
    pick=lambda value,keys:{key:value[key] for key in keys.split()}
    return {
        'distributedFloor':{**pick(floor,'cornerWidthsMm memberLaw jointLaw membraneLaw edgeBand maxPitchMm boundaryCase receivingLaws use'),
            'edits':floor['componentCase']['edits']},
        'masonryFrame':{**pick(joined,'geometry portalDPCNormalMode portalDPCNormalIntegration portalDPCQuadratureOrder portalDPCNormalSubdivisions portalDPCInsetMm'),
            'portal':pick(joined['portal'],'frameLaw dpcLaw dpcIntervalZMm coverMm archSegments infillHeadGapMm'),
            'caseId':'BROWSER-WET-CAGE','coreAxialWidthMm':house['coreAxialWidthMm'],'northUpstandWidthMm':house['northUpstandWidthMm'],
            'physicalGFactor':house['boundary']['physicalGFactor'],'includeExternalGMAXQ':house['boundary']['includeExternalGMAXQ'],
            **pick(vertical,'plateLaw bearingLaw maxPitchMm bearingQuadratureOrder freshUniformLiveKPa'),
            **pick(masonry,'masonrySeatProjectionMm masonryUnitWeightKNM3 abutmentSlices foundationWeight courtCornerClosure floorReinforcement lowerCoreBodies lowerLWeight straightFrameCage'),
            # Upper bearing has already removed the obsolete bilateral roof
            # laws. The saved-stage compiler needs the retained explicit roof
            # controls here before it performs that same transition again.
            'roofCoupling':bearing['roofControls']},
        'upperRoofBearing':pick(bearing,'seats masonryUnitWeightKNPerM3 masonryModulusMPa jointNormalComplianceMmPerMPa padThicknessMm padUnitWeightKNPerM3'),
        'roofPitch':{'pitchDeg':25},
        'floorSection':{'thicknessMm':request['thicknessMm'],'wetSupport':request['wetSupport'],
            'cageComparison':json.loads((studies/'wet-support-cage-comparison-settings.json').read_text())}}


def check_wet_beam_end(page,saved,args):
    """Exercise the actual authored120/south40/q64 alternative in the same editor."""
    from playwright.sync_api import expect
    studies=Path('project/str/studies')
    with tarfile.open(studies/'wet-beam-end-native-captures.tar.xz') as archive:
        request=json.load(archive.extractfile('south40-q64.request.json'))
        native_control=json.load(archive.extractfile('south40-q64.full.json'))
    stages=current_wet_stages(request)
    stages['masonryFrame']['caseId']='WET120-SOUTH40-q64'
    stages['floorSection']['cageComparison']['postTopLevelRaiseMm']=10
    stages['floorSection']['beamEndDevelopment']={'endReturnMandrelMm':80,'strutCotangentComparisons':[1,2.5]}
    source={**saved,'stages':stages}
    with page.expect_file_chooser() as chooser:
        page.get_by_role('button',name='Import JSON').click()
    chooser.value.set_files({'name':'wet-beam-end.json','mimeType':'application/json','buffer':json.dumps(source).encode()})
    expect(page.locator('#wet-beam-end-controls')).to_be_visible(timeout=300000)
    ready(page,0,300000)
    control=page.get_by_label('End-return mandrel (mm)')
    expect(control).to_have_value('80')
    expect(page.locator('#beam-end-result')).to_contain_text('0 path-pair, 0 closure and 0 cover failures')
    expect(page.locator('#beam-end-result')).to_contain_text('curved-bar force, finite end transfer, anchorage and placement remain unresolved')
    initial=page.locator('#current-beam-end').get_attribute('src')
    assert initial and page.locator('#comparison-beam-end').get_attribute('src')==initial
    native_cage=page.locator('#cage-result').inner_text()
    roof=roof_svg(page)
    control.fill('100');control.press('Enter')
    ready(page,1,300000)
    expect(page.locator('#beam-end-result')).to_contain_text('mandrel 100 mm')
    assert page.locator('#current-beam-end').get_attribute('src')!=initial
    assert page.locator('#comparison-beam-end').get_attribute('src')==initial
    assert page.locator('#cage-result').inner_text()==native_cage
    assert roof_svg(page)==roof
    with page.expect_download() as download:
        page.get_by_role('button',name='Export JSON').click()
    exported=json.loads(Path(download.value.path()).read_text())
    expected={**source['stages']['floorSection'],'beamEndDevelopment':{'endReturnMandrelMm':100,'strutCotangentComparisons':[1,2.5]}}
    assert exported['stages']=={**source['stages'],'floorSection':expected}
    compiled=json.loads(subprocess.run(['node','--import','tsx','scripts/compile-current-design.ts','--bundle','-'],
        input=json.dumps(exported),text=True,capture_output=True,check=True).stdout)['engineering']['floorSection']
    end=compiled['wetBeamEndDevelopment']
    assert end['nativeRequest']==request
    assert end['status']=='computed-development-comparison' and end['controls']['endReturnMandrelMm']==100
    for key in ('candidateAccepted','nativeSolveExecuted','nativeCageMassFeedbackApplied','beamEndDRegionAccepted','bendPressureAccepted','bondAndAnchorageAccepted'):
        assert end[key] is False
    assert end['drawings']['wet-beam-end.svg'] in page.locator('#current-beam-end').evaluate("img=>decodeURIComponent(img.src.split(',')[1])")
    expected_heads=native_control['nativeVertical']['native']['heads']
    actual_heads=compiled['native']['heads']
    assert [row['id'] for row in actual_heads]==[row['id'] for row in expected_heads]
    assert max(abs(a-b) for left,right in zip(actual_heads,expected_heads) for a,b in zip(left['reactionKN_KNm'],right['reactionKN_KNm']))<1e-8
    page.get_by_role('button',name='Undo',exact=True).click()
    ready(page,2,300000)
    expect(control).to_have_value('80')
    assert page.locator('#current-beam-end').get_attribute('src')==initial
    assert page.locator('#cage-result').inner_text()==native_cage
    print('PASS actual wet-beam-end browser80/100/undo, unchanged native heads/reference cage/roof and exported CLI',flush=True)
    if args.screenshot:
        page.screenshot(path=str(Path(args.screenshot).with_name('wet-beam-end-comparison.png')),full_page=True)


def check_steel(page, args):
    """Actual occupied wall and module edits through HTTP, saved document and CLI."""
    from playwright.sync_api import expect
    page.get_by_role('button', name='Open steel/precast comparison', exact=True).click()
    expect(page.locator('#stage-scope')).to_contain_text('steelPrecast', timeout=120000)
    ready(page, 0)
    expect(page.locator('#edit')).to_be_hidden()
    expect(page.locator('#steel-controls')).to_be_visible()
    expect(page.locator('#steel-result')).to_contain_text('Known floor and internal-wall gravity')
    expect(page.locator('#steel-diagnostics')).to_contain_text('opening transfers')
    image = page.locator('#current-steel-plan')
    original = image.get_attribute('src')
    occupied_first = page.locator('#current-occupied-first').get_attribute('src')
    occupied_ground = page.locator('#current-occupied-ground').get_attribute('src')
    expect(page.locator('#occupied-plan-status')).to_contain_text('22 ground and 17 upper walls')
    assert page.locator('#steel-wall-canvas image').get_attribute('href') == occupied_first
    page.locator('#steel-wall').select_option('FIRST/bed2-L-north')
    old_end = float(page.locator('#steel-x2').input_value())
    page.locator('#steel-x2').fill(str(old_end + 100))
    page.get_by_role('button', name='Apply wall placement', exact=True).click()
    ready(page, 1)
    assert image.get_attribute('src') != original
    assert page.locator('#current-occupied-first').get_attribute('src') != occupied_first
    assert page.locator('#current-occupied-ground').get_attribute('src') == occupied_ground
    expect(page.locator('#steel-diagnostics')).to_contain_text('source-house room/opening/junction')
    with page.expect_download() as download:
        page.get_by_role('button', name='Export JSON').click()
    saved = json.loads(Path(download.value.path()).read_text())
    assert list(saved['stages']) == ['steelPrecast']
    assert saved['stages']['steelPrecast']['upperWallEdits']['walls'][0]['toMm'][0] == old_end + 100
    cli = json.loads(subprocess.run(['node', '--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
        input=json.dumps(saved), text=True, capture_output=True, check=True).stdout)['engineering']['steelPrecast']
    ledger = cli['wholeFloorGravity']
    # Every top-level design diagnostic must survive the real CLI/API/view
    # path; ledger summaries cannot substitute for physical geometry failures.
    assert page.locator('#steel-design-diagnostics li').all_text_contents() == [
        f"{issue['code']}: {issue['message']}" for issue in cli['diagnostics']]
    expect(page.locator('#steel-design-diagnostics')).to_be_visible()
    assert ledger['audit']['maximumAbsoluteResidualKnOrKnm'] < 1e-9
    occupied_wall = next(w for l in cli['occupiedPlan']['levels'] if l['level'] == 'FIRST' for w in l['walls'] if w['id'] == 'FIRST/bed2-L-north')
    assert occupied_wall['b'][0] == old_end + 100
    assert not cli['occupiedPlan']['roomFitAndServicesRecomputed']
    assert not cli['upperWallEditAssessment']['sourceBudgetMemberScreensApplicable']
    cap=next(b for b in ledger['beamTransfers'] if b['id']=='study-north-cap')
    expect(page.locator('#steel-member-rows')).to_contain_text(f"{cap['elastic']['service']['maximumDeflectionMm']:.3f}")
    assert all(b['screen'] == 'withheld-for-wall-edit' for b in cli['beams'])
    assert page.locator('#steel-result').inner_text().startswith(f"Known floor and internal-wall gravity: G {ledger['audit']['source']['permanentKn']:.3f} kN")
    changed_wall = image.get_attribute('src')
    initial_units = page.locator('#current-steel-units').get_attribute('src')
    page.locator('#steel-module').fill('900')
    page.get_by_role('button', name='Apply floor module', exact=True).click()
    ready(page, 2)
    assert page.locator('#current-steel-units').get_attribute('src') != initial_units
    page.get_by_role('button', name='Undo', exact=True).click(); ready(page, 3)
    assert image.get_attribute('src') == changed_wall
    assert page.locator('#current-steel-units').get_attribute('src') == initial_units
    page.get_by_role('button', name='Undo', exact=True).click(); ready(page, 4)
    assert image.get_attribute('src') == original
    page.get_by_role('button', name='Save document', exact=True).click()
    page.get_by_role('button', name='Load saved document', exact=True).click()
    expect(page.locator('#storage')).to_contain_text('all stages and bindings retained', timeout=120000)
    ready(page, 0)
    assert image.get_attribute('src') == original
    # Rotation is invalid data: atomic rejection retains the previous document.
    page.locator('#steel-wall').select_option('FIRST/bed2-L-north')
    page.locator('#steel-y2').fill(str(float(page.locator('#steel-y2').input_value()) + 100))
    page.get_by_role('button', name='Apply wall placement', exact=True).click()
    expect(page.locator('#diagnostic')).to_contain_text('orthogonal')
    ready(page, 0)
    assert image.get_attribute('src') == original
    # Real pointer gestures use the compiler-owned transform, including responsive scaling.
    with page.expect_download() as download:
        page.get_by_role('button', name='Export JSON').click()
    baseline = json.loads(Path(download.value.path()).read_text())
    revision = 0
    for width, zoom in [(1440, 1), (980, .8)]:
        page.set_viewport_size({'width': width, 'height': 1000})
        page.evaluate("z => document.body.style.zoom = String(z)", zoom)
        canvas = page.locator('#steel-wall-canvas')
        canvas.scroll_into_view_if_needed()
        def pointer_start(delta):
            return canvas.evaluate("""(svg, delta) => {
              const wall = [...svg.querySelectorAll('[data-wall-id]')].find(x => x.dataset.wallId === 'FIRST/bed2-L-north');
              const matrix = svg.getScreenCTM(), x = Number(wall.getAttribute('x1')) * .6 + Number(wall.getAttribute('x2')) * .4,
                y = Number(wall.getAttribute('y1'));
              const a = new DOMPoint(x, y).matrixTransform(matrix), b = new DOMPoint(x, y + delta).matrixTransform(matrix);
              return {x:a.x, y:a.y, endX:b.x, endY:b.y};
            }""", delta)
        # Derive paper/mm from actual API output, rather than baking view scale into the client or test.
        before_y = float(page.locator('#steel-y1').input_value())
        paper_scale = canvas.evaluate("""svg => {
          const wall = [...svg.querySelectorAll('[data-wall-id]')].find(x => x.dataset.wallId === 'FIRST/bed2-L-north');
          return Number(wall.dataset.modelNormalScale);
        }""")
        start = pointer_start(150 * paper_scale)
        canvas.evaluate("svg => svg.addEventListener('pointerdown', e => svg.testPointerId = e.pointerId, {once:true})")
        page.mouse.move(start['x'], start['y']); page.mouse.down()
        preview = pointer_start((100 if width == 1440 else 150) * paper_scale)
        page.mouse.move(preview['endX'], preview['endY'], steps=8)
        expect(page.locator('#steel-drag-status')).to_contain_text('+100 mm preview' if width == 1440 else '+150 mm preview')
        ready(page, revision)  # Preview performs no solve and creates no revision.
        if width == 1440:
            # A release without an intervening final move must use its own position.
            canvas.evaluate('''(svg, end) => svg.dispatchEvent(new PointerEvent('pointerup', {
              pointerId: svg.testPointerId, clientX:end.endX, clientY:end.endY, button:0, bubbles:true
            }))''', start)
        page.mouse.up(); revision += 1; ready(page, revision)
        expect(page.locator('#steel-wall')).to_have_value('FIRST/bed2-L-north')
        expect(page.locator('#steel-y1')).to_have_value(str(before_y + 150).removesuffix('.0'))
        with page.expect_download() as download:
            page.get_by_role('button', name='Export JSON').click()
        dragged = json.loads(Path(download.value.path()).read_text())
        walls = dragged['stages']['steelPrecast']['upperWallEdits']['walls']
        assert len(walls) == 1 and walls[0]['id'] == 'FIRST/bed2-L-north'
        expected = json.loads(json.dumps(baseline))
        expected['stages']['steelPrecast']['upperWallEdits']['walls'] = walls
        assert dragged == expected
        assert walls[0]['fromMm'][1] == before_y + 150 and walls[0]['toMm'][1] == before_y + 150
        assert walls[0]['fromMm'][0] == 0 and walls[0]['toMm'][0] == old_end
        direct = json.loads(subprocess.run(['node', '--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
            input=json.dumps(dragged), text=True, capture_output=True, check=True).stdout)['engineering']['steelPrecast']
        assert direct['wholeFloorGravity']['audit']['maximumAbsoluteResidualKnOrKnm'] < 1e-9
        assert image.get_attribute('src') != original
        page.get_by_role('button', name='Undo', exact=True).click(); revision += 1; ready(page, revision)
        assert image.get_attribute('src') == original
        with page.expect_download() as download:
            page.get_by_role('button', name='Export JSON').click()
        assert json.loads(Path(download.value.path()).read_text()) == baseline
        # Escape clears a preview; a later pointerup cannot commit it.
        canvas.scroll_into_view_if_needed(); start = pointer_start(150 * paper_scale)
        page.mouse.move(start['x'], start['y']); page.mouse.down(); page.mouse.move(start['endX'], start['endY'], steps=3)
        page.keyboard.press('Escape'); page.mouse.up(); ready(page, revision)
        assert page.locator('#steel-wall-drag-ghost').count() == 0
        # A keyboard redo while the pointer is held invalidates the captured base revision.
        page.mouse.move(start['x'], start['y']); page.mouse.down(); page.mouse.move(start['endX'], start['endY'], steps=3)
        page.get_by_role('button', name='Redo', exact=True).focus(); page.keyboard.press('Enter')
        page.mouse.up(); revision += 1; ready(page, revision)
        expect(page.locator('#steel-y1')).to_have_value(str(before_y + 150).removesuffix('.0'))
        page.get_by_role('button', name='Undo', exact=True).click(); revision += 1; ready(page, revision)
        assert image.get_attribute('src') == original
    # A deliberately excessive admitted load must expose the failed comparisons in the UI.
    overloaded = json.loads(json.dumps(baseline))
    overloaded['stages']['steelPrecast']['finishLoadKnM2'] = 50
    for document, adverse in [(overloaded, True), (baseline, False)]:
        with page.expect_file_chooser() as chooser:
            page.get_by_role('button', name='Import JSON', exact=True).click()
        chooser.value.set_files({'name':'known-load.json','mimeType':'application/json','buffer':json.dumps(document).encode()})
        if adverse:
            expect(page.locator('#steel-critical')).to_be_visible(timeout=120000)
            assert page.locator('#steel-member-rows tr[data-exceeds="true"]').count() > 0
        else:
            expect(page.locator('#steel-critical')).to_be_hidden(timeout=120000)
        ready(page, 0)
    # A real admitted input creates a top-level diagnostic, then restoring
    # the source removes it without suppressing unrelated design obligations.
    camber_adverse = json.loads(json.dumps(baseline))
    camber_adverse['stages']['steelPrecast']['camberReserveMm'] = 0
    for document, adverse in [(camber_adverse, True), (baseline, False)]:
        with page.expect_file_chooser() as chooser:
            page.get_by_role('button', name='Import JSON', exact=True).click()
        chooser.value.set_files({'name':'camber.json','mimeType':'application/json','buffer':json.dumps(document).encode()})
        diagnostic = page.locator('#steel-design-diagnostics li[data-code="PRECAST_CAMBER_ALLOWANCE_REVIEW_REQUIRED"]')
        if adverse:
            expect(diagnostic).to_contain_text('authored camber allowance', timeout=120000)
        else:
            expect(diagnostic).to_have_count(0, timeout=120000)
        ready(page, 0)
    baseline_diagnostics = page.locator('#steel-design-diagnostics li').all_text_contents()
    assert baseline_diagnostics
    # Hold the real reply for an edited wall. Undo compiles the newer baseline;
    # late delivery must not resurrect that wall's invalidated source screens.
    held_diagnostics = []
    def hold_wall_diagnostics(route):
        payload = route.request.post_data_json
        if payload['ticket']['base']['revision'] == 1 and not held_diagnostics:
            held_diagnostics.append((route, route.fetch(timeout=120000)))
        else:
            route.continue_()
    page.route('**/api/engineering/compile', hold_wall_diagnostics)
    page.locator('#steel-wall').select_option('FIRST/bed2-L-north')
    page.locator('#steel-x2').fill(str(old_end + 100))
    page.get_by_role('button', name='Apply wall placement', exact=True).click()
    expect(page.locator('#analysis')).to_have_text('Compiling revision 1…')
    expect(page.locator('#steel-design-diagnostics')).to_be_hidden()
    page.get_by_role('button', name='Undo', exact=True).click()
    ready(page, 2)
    assert held_diagnostics
    assert page.locator('#steel-design-diagnostics li').all_text_contents() == baseline_diagnostics
    held_diagnostics[0][0].fulfill(response=held_diagnostics[0][1])
    expect(page.locator('#stale')).to_have_text('Ignored analysis from earlier revision 1.')
    ready(page, 2)
    assert page.locator('#steel-design-diagnostics li').all_text_contents() == baseline_diagnostics
    expect(page.locator('#steel-design-diagnostics li[data-code="UPPER_WALL_EDIT_SOURCE_SCREENS_WITHHELD"]')).to_have_count(0)
    page.unroute('**/api/engineering/compile', hold_wall_diagnostics)
    clipped = json.loads(json.dumps(baseline))
    clipped['stages']['steelPrecast']['upperWallEdits']['walls'] = [{'id':'FIRST/bed2-north-main','fromMm':[2817.5,2650],'toMm':[4000,2650]}]
    for document, adverse in [(clipped, True), (baseline, False)]:
        with page.expect_file_chooser() as chooser:
            page.get_by_role('button', name='Import JSON', exact=True).click()
        chooser.value.set_files({'name':'occupied-host.json','mimeType':'application/json','buffer':json.dumps(document).encode()})
        if adverse:
            expect(page.locator('#occupied-plan-diagnostics')).to_contain_text('extends beyond its edited host', timeout=120000)
            expect(page.locator('#occupied-plan-diagnostics')).to_be_visible()
        else:
            expect(page.locator('#occupied-plan-diagnostics')).to_be_hidden(timeout=120000)
        ready(page, 0)
    assert page.locator('#current-occupied-first').get_attribute('src') == occupied_first
    assert page.locator('#current-occupied-ground').get_attribute('src') == occupied_ground

    # Use the actual matched authored choice, attached to a bound exported document.
    # The placement control and then the long layout must not retain the split failure.
    matched = json.loads(Path('project/str/studies/steel-precast-east-split.json').read_text())['matchedKnownGravityComparison']
    critical = page.locator('#steel-critical')
    erection_code = 'STR_SPLIT_CAP_ERECTION_EQUILIBRIUM_UNAVAILABLE'
    failure_text = 'Split-cap erection fails the compression-only check.'
    for layout, tolerance, adverse in [('masonry-ns-east-split', 10, False),
                                       ('masonry-ns-east-split', 25, True), ('masonry-ns-east', 25, False)]:
        authored = json.loads(json.dumps(baseline))
        authored['stages']['steelPrecast'] = {**matched['settings'], 'serviceSpineSupport': layout,
                                              'bearingToleranceEachMm': tolerance}
        with page.expect_response(lambda response: response.url.endswith('/api/engineering/compile')
                                  and response.request.method == 'POST', timeout=120000) as completed:
            with page.expect_file_chooser() as chooser:
                page.get_by_role('button', name='Import JSON', exact=True).click()
            chooser.value.set_files({'name':'matched-erection.json','mimeType':'application/json','buffer':json.dumps(authored).encode()})
        response = completed.value
        assert response.ok
        reply = response.json()
        assert json.loads(reply['ticket']['documentJson']) == authored
        expect(page.locator('#identity')).to_have_text(f"Compiled document {reply['documentIdentity']['digest']}")
        gravity = reply['steelPrecast']['gravity']
        assert gravity['status'] == 'computed-boundary-ledger'
        assert any(o['code'] == erection_code for o in gravity['obligations']) == adverse
        cap = gravity.get('splitCapComparison')
        if adverse:
            failed = [case['signedCoreEdgeMarginMm'] for case in cap['erection']['cases']
                      if not case['compressionOnlyGlobalEquilibriumAvailable']]
            assert -1.017 < min(failed) < -1.015
            expect(critical).to_be_visible()
            expect(critical).to_contain_text(f'{failure_text} Controlling signed core-edge margin: {min(failed):.3f} mm.')
        else:
            assert (cap['erection']['allSampledGlobalCompressionEquilibriaAvailable'] if cap else layout == 'masonry-ns-east')
            expect(critical).not_to_contain_text(failure_text)
        ready(page, 0)

    page.set_viewport_size({'width': 1440, 'height': 1000}); page.evaluate("document.body.style.zoom = '1'")
    if args.screenshot:
        page.screenshot(path=args.screenshot, full_page=True)
    print('PASS actual steel-only wall/module authoring, per-origin gravity, CLI export, undo/save/load and invalid-edit isolation', flush=True)


def main():
    from playwright.sync_api import expect, sync_playwright
    parser = argparse.ArgumentParser()
    parser.add_argument('url', nargs='?', default='http://127.0.0.1:4187/engineering.html')
    parser.add_argument('--chromium')
    parser.add_argument('--dev-smoke',action='store_true',help='Exercise browser module loading, a real compiled roof edit, CLI export parity and undo on the live development server')
    parser.add_argument('--steel-only', action='store_true', help='Exercise occupied upper-wall and precast module edits through the same saved compiler')
    parser.add_argument('--screenshot')
    parser.add_argument('--wet-beam-end-only',action='store_true',help='Run only the actual end-return extension after the initial roof control')
    parser.add_argument('--ground-pocket-document',help='Run ground-control browser proof on this actual saved engineering document')
    parser.add_argument('--finite-joint-document',help='Run shared structural/Study width and finite joint controls on this actual saved document')
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        page = browser.new_page(viewport={'width': 1440, 'height': 1000})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(args.url)
        ready(page, 0)
        if args.steel_only:
            check_steel(page, args)
            assert not errors, errors
            browser.close()
            return
        if args.dev_smoke:
            # Production tree shaking can hide an accidental Node-only import.
            # Loading and editing this page on Vite dev must use browser-safe admission.
            with page.expect_download() as download:
                page.get_by_role('button',name='Export JSON').click()
            initial=json.loads(Path(download.value.path()).read_text())
            original=roof_svg(page)
            before=initial['stages']['roofPitch']['pitchDeg']
            pitch=page.get_by_label('Roof pitch (degrees)')
            pitch.fill(str(before+1));pitch.press('Enter')
            ready(page,1)
            changed=roof_svg(page)
            assert changed!=original
            with page.expect_download() as download:
                page.get_by_role('button',name='Export JSON').click()
            edited=json.loads(Path(download.value.path()).read_text())
            expected=json.loads(json.dumps(initial));expected['stages']['roofPitch']['pitchDeg']=before+1
            assert edited==expected
            cli_result=subprocess.run(['node','--import','tsx','scripts/compile-current-design.ts','--bundle','-'],input=json.dumps(edited),text=True,capture_output=True,timeout=600)
            assert cli_result.returncode==0,cli_result.stderr
            compiled=json.loads(cli_result.stdout)
            cli_roof=subprocess.run(['node','--import','tsx','--input-type=module','-e',
                'import {readFileSync} from "node:fs"; import {renderDrawingSceneV2Svg} from "./compiler/publication-drawing-v2/svg.ts"; process.stdout.write(renderDrawingSceneV2Svg(JSON.parse(readFileSync(0,"utf8"))));'],
                input=json.dumps(compiled['engineering']['roofPitch']['drawing']),text=True,capture_output=True,check=True,timeout=120).stdout
            assert changed==cli_roof
            page.get_by_role('button',name='Undo',exact=True).click();ready(page,2)
            assert roof_svg(page)==original
            with page.expect_download() as download:
                page.get_by_role('button',name='Export JSON').click()
            assert json.loads(Path(download.value.path()).read_text())==initial
            if args.screenshot:page.screenshot(path=args.screenshot,full_page=True)
            check_document_replacement_intents(page, args.url)
            check_accepted_checkpoint(page, args.url)
            assert not errors,errors
            browser.close()
            print('PASS Vite development module loading, shared compiled edit, exact export/CLI, undo, replacement ordering and accepted checkpoints',flush=True)
            return
        if args.finite_joint_document:
            check_finite_joint(page,args)
            assert not errors,errors
            browser.close()
            return
        if args.ground_pocket_document:
            check_ground_pockets(page,args)
            assert not errors,errors
            browser.close()
            return
        if args.wet_beam_end_only:
            with page.expect_download() as download:
                page.get_by_role('button',name='Export JSON').click()
            saved=json.loads(Path(download.value.path()).read_text())
            check_wet_beam_end(page,saved,args)
            assert not errors,errors
            browser.close()
            return
        expect(page.locator('#wet-beam-end-controls')).to_be_hidden()
        expect(page.locator('#wet-beam-end-views')).to_be_hidden()
        expect(page.locator('#lighting-controls')).to_be_hidden()
        expect(page.locator('#lighting-views')).to_be_hidden()
        expect(page.locator('#inlet-bank-controls')).to_be_hidden()
        expect(page.locator('#inlet-bank-views')).to_be_hidden()
        original = roof_svg(page)
        expect(page.locator('#schedule')).to_contain_text('8409.33')
        pitch = page.get_by_label('Roof pitch (degrees)')
        pitch.fill('27')
        pitch.press('Enter')
        ready(page, 1)
        changed = roof_svg(page)
        assert changed != original
        expect(page.locator('#schedule')).to_contain_text('8501.16')
        expect(page.locator('#evidence')).to_contain_text('STR roof actions and stiffness')
        expect(page.locator('#evidence')).to_contain_text('water-event applicability is withheld')
        page.get_by_role('button', name='Undo', exact=True).click()
        ready(page, 2)
        assert roof_svg(page) == original
        page.get_by_role('button', name='Redo', exact=True).click()
        ready(page, 3)
        assert roof_svg(page) == changed
        page.get_by_role('button', name='Use current as comparison').click()
        expect(page.locator('#affected')).to_have_text('Document matches the comparison.')
        page.get_by_role('button', name='Save document', exact=True).click()
        with page.expect_download() as download:
            page.get_by_role('button', name='Export JSON').click()
        saved = json.loads(Path(download.value.path()).read_text())
        assert saved['schema'] == 'current-engineering-document/1'
        assert saved['stages']['roofPitch']['pitchDeg'] == 27
        # Public CLI consumes the exact browser-exported document.
        result = subprocess.run(['node', '--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
                                input=json.dumps(saved), text=True, capture_output=True, check=True)
        compiled = json.loads(result.stdout)
        assert compiled['engineering']['roofPitch']['schedule']['fieldSectionQZMm'][2][1] > 8501
        page.reload()
        ready(page, 0)
        page.get_by_role('button', name='Load saved document').click()
        expect(page.locator('#storage')).to_contain_text('all stages and bindings retained', timeout=120000)
        ready(page, 0)
        assert roof_svg(page) == changed
        expect(page.get_by_role('button', name='Undo', exact=True)).to_be_disabled()

        # Import an additional supported stage and verify it survives editing and export.
        saved['stages']['studyRoomKit'] = {'pitchMm': 450, 'wearingFace': 'oak', 'firstRestBoardSizeMm': [300, 300]}
        with page.expect_file_chooser() as chooser:
            page.get_by_role('button', name='Import JSON').click()
        chooser.value.set_files({'name': 'with-study.json', 'mimeType': 'application/json', 'buffer': json.dumps(saved).encode()})
        expect(page.locator('#stage-scope')).to_contain_text('studyRoomKit', timeout=120000)
        page.get_by_role('button', name='Increase 1 degree').click()
        ready(page, 1)
        with page.expect_download() as download:
            page.get_by_role('button', name='Export JSON').click()
        retained = json.loads(Path(download.value.path()).read_text())
        assert retained['stages']['studyRoomKit'] == saved['stages']['studyRoomKit']
        assert retained['bindings'] == saved['bindings']
        assert retained['design'] == saved['design']

        # An older real HTTP reply arrives after a newer compiled revision.
        held = []
        def hold_first(route):
            payload = route.request.post_data_json
            if payload['ticket']['base']['revision'] == 2 and not held:
                held.append((route, route.fetch(timeout=120000)))
            else:
                route.continue_()
        page.route('**/api/engineering/compile', hold_first)
        pitch.fill('29'); pitch.press('Enter')
        expect(page.locator('#analysis')).to_have_text('Compiling revision 2…')
        pitch.fill('30'); pitch.press('Enter')
        ready(page, 3)
        assert held
        current = roof_svg(page)
        held[0][0].fulfill(response=held[0][1])
        expect(page.locator('#stale')).to_have_text('Ignored analysis from earlier revision 2.')
        ready(page, 3)
        assert roof_svg(page) == current
        pitch.fill('24'); pitch.press('Enter')
        expect(page.locator('#diagnostic')).to_contain_text('at least 25', timeout=120000)
        assert page.locator('#current-roof').get_attribute('src') is None
        page.get_by_role('button', name='Undo', exact=True).click()
        ready(page, 5)
        # The public CLI authors the explicit lighting/room-kit document. The
        # browser exposes the same comparison without adopting it by default.
        lighting_document = json.loads(subprocess.run(
            ['node', '--import', 'tsx', 'scripts/compile-current-design.ts', '--read-study-lighting', '-'],
            input=json.dumps(saved['design']), text=True, capture_output=True, check=True).stdout)
        lining_document = json.loads(subprocess.run(
            ['node', '--import', 'tsx', 'scripts/compile-current-design.ts', '--read-study-lighting-lining', '-'],
            input=json.dumps(saved['design']), text=True, capture_output=True, check=True).stdout)
        check_imported_coordination_notes(page, lining_document, lighting_document)
        expect(page.locator('#lighting-controls')).to_be_visible(timeout=120000)
        ready(page, 0)
        depth = page.get_by_label('Study service depth (mm)')
        expect(depth).to_have_value('75')
        expect(page.locator('#lighting-result')).to_contain_text('common axis 37 mm')
        expect(page.locator('#lighting-result')).to_contain_text('owner acceptance remain unqualified')
        expect(page.locator('#lighting-diagnostics')).to_contain_text('without dimensioned axes')
        initial_lighting, lighting_roof = lighting_svg(page), roof_svg(page)
        expect(page.locator('#study-eye-level-views')).to_be_visible()
        initial_room_day = page.locator('#current-study-day').evaluate("img => decodeURIComponent(img.src.split(',')[1])")
        initial_room_evening = page.locator('#current-study-evening').evaluate("img => decodeURIComponent(img.src.split(',')[1])")
        assert 'south window at X2100 mm' in initial_room_day
        assert 'Evening palette only' in initial_room_evening
        depth.fill('85'); depth.press('Enter')
        ready(page, 1)
        expect(page.locator('#lighting-result')).to_contain_text('common axis 47 mm')
        changed_lighting = lighting_svg(page)
        assert changed_lighting != initial_lighting
        assert roof_svg(page) == lighting_roof
        assert page.locator('#current-study-day').evaluate("img => decodeURIComponent(img.src.split(',')[1])") == initial_room_day
        with page.expect_download() as download:
            page.get_by_role('button', name='Export JSON').click()
        lighting_saved = json.loads(Path(download.value.path()).read_text())
        assert lighting_saved['stages']['studyLighting'] == {
            **lighting_document['stages']['studyLighting'], 'serviceTotalDepthMm': 85}
        assert lighting_saved['stages']['studyRoomKit'] == lighting_document['stages']['studyRoomKit']
        cli_lighting = json.loads(subprocess.run(
            ['node', '--import', 'tsx', 'scripts/compile-current-design.ts', '--bundle', '-'],
            input=json.dumps(lighting_saved), text=True, capture_output=True, check=True).stdout)
        assert cli_lighting['engineering']['studyLighting']['commonDepthCornerSvg'] == changed_lighting
        assert cli_lighting['engineering']['studyRoomKit']['eyeLevel']['day']['svg'] == initial_room_day
        assert cli_lighting['engineering']['studyRoomKit']['eyeLevel']['evening']['svg'] == initial_room_evening
        page.get_by_role('button', name='Undo', exact=True).click()
        ready(page, 2)
        assert lighting_svg(page) == initial_lighting
        page.get_by_role('button', name='Redo', exact=True).click()
        ready(page, 3)
        assert lighting_svg(page) == changed_lighting
        if args.screenshot:
            page.screenshot(path=str(Path(args.screenshot).with_name('study-lighting-comparison.png')), full_page=True)
        held_lighting = []
        def hold_lighting_reply(route):
            if route.request.post_data_json['ticket']['base']['revision'] == 4 and not held_lighting:
                held_lighting.append((route, route.fetch(timeout=120000)))
            else:
                route.continue_()
        page.route('**/api/engineering/compile', hold_lighting_reply)
        depth.fill('90'); depth.press('Enter')
        expect(page.locator('#analysis')).to_have_text('Compiling revision 4…')
        depth.fill('80'); depth.press('Enter')
        ready(page, 5)
        latest_lighting = lighting_svg(page)
        assert held_lighting
        held_lighting[0][0].fulfill(response=held_lighting[0][1])
        expect(page.locator('#stale')).to_have_text('Ignored analysis from earlier revision 4.')
        assert lighting_svg(page) == latest_lighting
        page.unroute('**/api/engineering/compile', hold_lighting_reply)
        depth.fill('27'); depth.press('Enter')
        ready(page, 6)
        expect(page.locator('#lighting-result')).to_contain_text('REJECTED')
        expect(page.locator('#lighting-diagnostics')).to_contain_text('purpose-enclosure-enters-retained-boundary')
        page.get_by_role('button', name='Undo', exact=True).click()
        ready(page, 7)
        assert lighting_svg(page) == latest_lighting
        # Explicit current inlet stage: real HTTP edits and CLI consume the same source8.
        inlet_request=json.loads(subprocess.run(['node','--import','tsx','scripts/compile-current-design.ts','--read-inlet-source-envelope','-'],input=json.dumps(saved['design']),text=True,capture_output=True,check=True).stdout)
        inlet_document={**saved,'stages':{'roofPitch':saved['stages']['roofPitch'],'inletSourceEnvelope':{**inlet_request['sourceEnvelope']['settings'],'splitPlantRoom':inlet_request['sourceEnvelope']['splitPlantRoom']}}}
        with page.expect_file_chooser() as chooser:
            page.get_by_role('button',name='Import JSON').click()
        chooser.value.set_files({'name':'inlet-bank.json','mimeType':'application/json','buffer':json.dumps(inlet_document).encode()})
        expect(page.locator('#inlet-bank-controls')).to_be_visible(timeout=120000)
        ready(page,0)
        expect(page.locator('#inlet-result')).to_contain_text('Finite route/operation/clamp envelope: REJECTED')
        initial_bank=page.locator('#current-inlet-bank').get_attribute('src')
        expect(page.locator('#inlet-candidate-result')).to_contain_text('Explicit unadopted route: REJECTED')
        initial_candidate=page.locator('#current-inlet-candidate').get_attribute('src')
        assert initial_candidate and 'complete' in page.locator('#current-inlet-candidate').get_attribute('alt')
        expect(page.locator('#inlet-result')).to_contain_text('remain unqualified')
        expect(page.locator('#inlet-plant-room-result')).to_contain_text('requires the actual saved ground profile')
        assert page.locator('#current-inlet-plant-room').get_attribute('src')
        assert page.locator('#comparison-inlet-plant-room').get_attribute('src')
        page.locator('#inlet-field').select_option('indoorTailOffsetMm')
        expect(page.locator('#inlet-value')).to_have_value('250')
        page.locator('#inlet-value').fill('200');page.locator('#inlet-value').press('Enter')
        ready(page,1)
        expect(page.locator('#inlet-result')).to_contain_text('REJECTED')
        assert page.locator('#current-inlet-bank').get_attribute('src')!=initial_bank
        expect(page.locator('#inlet-candidate-result')).to_contain_text('unavailable for the edited connections')
        assert page.locator('#current-inlet-candidate').get_attribute('src') is None
        with page.expect_download() as download:
            page.get_by_role('button',name='Export JSON').click()
        changed_bank=json.loads(Path(download.value.path()).read_text())
        assert changed_bank['stages']['inletSourceEnvelope']=={**inlet_document['stages']['inletSourceEnvelope'],'indoorTailOffsetMm':200}
        cli_bank=json.loads(subprocess.run(['node','--import','tsx','scripts/compile-current-design.ts','--bundle','-'],input=json.dumps(changed_bank),text=True,capture_output=True,check=True).stdout)['engineering']['inletSourceEnvelope']
        assert not cli_bank['joinedDirection']['room']['bankReceiver']['necessaryRouteOperationAndClampEnvelopeScreen']
        assert 'INLET_ROUTE_ORDINARY_ARM_COLLISION' in cli_bank['joinedDirection']['room']['bankReceiver']['diagnostics']
        assert not cli_bank['joinedDirection']['room']['indoorRoutes']['operation']['necessaryRouteOperationEnvelopeScreen']
        assert not cli_bank['joinedDirection']['room']['bankReceiver']['nativeStructuralActionsAdopted']
        assert not cli_bank['joinedDirection']['room']['bankReceiver']['wholeOccupiedArrangementComplete']
        page.get_by_role('button',name='Undo',exact=True).click();ready(page,2)
        expect(page.locator('#inlet-value')).to_have_value('250')
        assert page.locator('#current-inlet-bank').get_attribute('src')==initial_bank
        assert page.locator('#current-inlet-candidate').get_attribute('src')==initial_candidate
        page.locator('#inlet-field').select_option('pipeJacketDensityComparisonKgM3')
        page.locator('#inlet-value').fill('4000');page.locator('#inlet-value').press('Enter')
        ready(page,3)
        expect(page.locator('#inlet-result')).to_contain_text('Jacket reference 22.566 kg')
        assert page.locator('#current-inlet-bank').get_attribute('src')==initial_bank
        with page.expect_download() as download:
            page.get_by_role('button',name='Export JSON').click()
        density_bank=json.loads(Path(download.value.path()).read_text())
        cli_density=json.loads(subprocess.run(['node','--import','tsx','scripts/compile-current-design.ts','--bundle','-'],input=json.dumps(density_bank),text=True,capture_output=True,check=True).stdout)['engineering']['inletSourceEnvelope']
        assert cli_density['joinedDirection']['room']['indoorRoutes']['insulationAndJacketInventory']['jacketDensityReferenceKg']<23
        assert cli_density['bound']==cli_bank['bound']
        assert not cli_density['joinedDirection']['room']['bankReceiver']['actualMaterialProductToolAndCarrierSelected']
        page.get_by_role('button',name='Undo',exact=True).click();ready(page,4)
        expect(page.locator('#inlet-value')).to_have_value('8000')
        expect(page.locator('#inlet-result')).to_contain_text('Jacket reference 45.132 kg')
        # The preceding bank-only document deliberately has no ground profile.
        # Import the actual complete saved floor/profile case before room edits;
        # controls must never be manufactured from an unsupported room result.
        plant_stages=json.loads(subprocess.run(['node','--import','tsx','--input-type=module','-e',
            "import {readFileSync} from 'node:fs'; import {resolveCurrentDesign} from './compiler/reference-house/current-design/resolve.ts'; import {readGroundSectionCase} from './compiler/reference-house/current-design/structural-ground.ts'; import {readLocalUtilityPocketSettings,readInletSourceEnvelopeCase} from './compiler/reference-house/current-design/inlet-source-envelope.ts'; const resolved=resolveCurrentDesign(JSON.parse(readFileSync(0,'utf8'))),ground=readGroundSectionCase(resolved),inlet=readInletSourceEnvelopeCase(resolved); console.log(JSON.stringify({groundSection:{caseId:ground.ground.caseId,settings:ground.ground.settings},houseVerticalProfile:{},inletSourceEnvelope:{...readLocalUtilityPocketSettings(),splitPlantRoom:inlet.sourceEnvelope.splitPlantRoom}}));"],
            input=json.dumps(saved['design']),text=True,capture_output=True,check=True).stdout)
        plant_document={**inlet_document,'stages':{'roofPitch':inlet_document['stages']['roofPitch'],**plant_stages}}
        with page.expect_file_chooser() as chooser:
            page.get_by_role('button',name='Import JSON').click()
        chooser.value.set_files({'name':'plant-room.json','mimeType':'application/json','buffer':json.dumps(plant_document).encode()})
        ready(page,0)
        expect(page.locator('#plant-room-controls')).to_be_visible()
        initial_plant_bank=page.locator('#current-inlet-bank').get_attribute('src')
        initial_plant_room=page.locator('#current-inlet-plant-room').get_attribute('src')
        expect(page.locator('#plant-room-value')).to_have_value('400')
        page.locator('#plant-room-value').fill('350');page.locator('#plant-room-value').press('Enter')
        ready(page,1)
        assert page.locator('#current-inlet-plant-room').get_attribute('src')!=initial_plant_room
        assert page.locator('#current-inlet-bank').get_attribute('src')==initial_plant_bank
        with page.expect_download() as download:
            page.get_by_role('button',name='Export JSON').click()
        plant_choice=json.loads(Path(download.value.path()).read_text())
        assert plant_choice['stages']['inletSourceEnvelope']['splitPlantRoom']['clearWidthMm']==350
        page.get_by_role('button',name='Undo',exact=True).click();ready(page,2)
        expect(page.locator('#plant-room-value')).to_have_value('400')
        assert page.locator('#current-inlet-plant-room').get_attribute('src')==initial_plant_room

        # Import the actual current wet request. No default structural stage is
        # silently created, and edits use the same HTTP compiler as the CLI.
        print('Starting actual wet-cage and pad-width native replay',flush=True)
        cage_document={**saved,'stages':current_wet_stages()}
        with page.expect_file_chooser() as chooser:
            page.get_by_role('button', name='Import JSON').click()
        chooser.value.set_files({'name':'wet-cage.json','mimeType':'application/json','buffer':json.dumps(cage_document).encode()})
        expect(page.locator('#wet-cage-controls')).to_be_visible(timeout=240000)
        ready(page,0,240000)
        print('PASS actual wet-cage baseline compile',flush=True)
        expect(page.locator('#lighting-controls')).to_be_hidden()
        expect(page.locator('#lighting-views')).to_be_hidden()
        expect(page.locator('#inlet-bank-controls')).to_be_hidden()
        expect(page.locator('#inlet-bank-views')).to_be_hidden()
        raise_control=page.get_by_label('Graded post-link raise (mm)')
        expect(raise_control).to_have_value('0')
        expect(page.locator('#floor-result')).to_contain_text('52 foundation heads')
        expect(page.locator('#floor-result')).to_contain_text('authored slab laws cannot describe one common positive 3D modulus')
        runtime=json.loads(subprocess.run(['node','--import','tsx','--input-type=module','-e',
            'import {readFourLNumericalRuntime} from "./compiler/reference-house/current-design/structural-four-l-joint-adapter.ts";console.log(JSON.stringify(readFourLNumericalRuntime()));'],text=True,capture_output=True,check=True).stdout)
        joint_proof=json.loads(Path('project/str/studies/four-l-joint-proof.json').read_text())
        if runtime!=joint_proof['witness']['numericalRuntime']:
            expect(page.locator('#floor-result')).to_contain_text('Joint demand unavailable for this numerical runtime')
            expect(page.locator('#floor-result')).to_contain_text('ordinary floor and cage remain computed')
        else:
            expect(page.locator('#floor-result')).to_contain_text('Four rigid-joint demands computed')
        initial_cage=page.locator('#cage-result').inner_text()
        expect(page.locator('#cage-result')).to_contain_text('0 cover failures')
        raise_control.fill('10');raise_control.press('Enter')
        ready(page,1,240000)
        print('PASS actual graded cage raise compile',flush=True)
        expect(page.locator('#cage-result')).to_contain_text('Graded raise 10 mm')
        expect(page.locator('#cage-result')).to_contain_text('0 cover failures')
        expect(page.locator('#cage-result')).to_contain_text('post-head resistance and installed acceptance remain unqualified')
        with page.expect_download() as download:
            page.get_by_role('button',name='Export JSON').click()
        raised=json.loads(Path(download.value.path()).read_text())
        assert raised['stages']['floorSection']['cageComparison']=={**cage_document['stages']['floorSection']['cageComparison'],'postTopLevelRaiseMm':10}
        assert raised['stages']['floorSection']['wetSupport']==cage_document['stages']['floorSection']['wetSupport']
        width_control=page.get_by_label('Bearing pad width (mm)')
        expect(width_control).to_have_value('220')
        width_control.fill('140');width_control.press('Enter')
        ready(page,2,240000)
        print('PASS actual narrower-pad compile',flush=True)
        expect(page.locator('#floor-result')).to_contain_text('Nominal post-head fan computed')
        expect(page.locator('#floor-result')).to_contain_text('Finite nodes, anchorage and tolerance remain unqualified')
        with page.expect_download() as download:
            page.get_by_role('button',name='Export JSON').click()
        narrowed=json.loads(Path(download.value.path()).read_text())
        expected={**raised['stages']['floorSection'],'wetSupport':{**raised['stages']['floorSection']['wetSupport'],'padWidthMm':140}}
        assert narrowed['stages']=={**raised['stages'],'floorSection':expected}
        cli_narrowed=json.loads(subprocess.run(['node','--import','tsx','scripts/compile-current-design.ts','--bundle','-'],input=json.dumps(narrowed),text=True,capture_output=True,check=True).stdout)['engineering']['floorSection']
        assert cli_narrowed['wetPostHeadFan']['status']=='computed-nominal-demand'
        assert cli_narrowed['wetPostHeadFan']['resistanceAccepted'] is False
        assert cli_narrowed['wetPostHeadFan']['toleranceDomainAccepted'] is False
        compatibility=cli_narrowed['slabSolidCompatibility']
        assert compatibility['status']=='common-modulus-ruled-out'
        assert abs(compatibility['ratioToNecessaryBound']-2.333441840277778)<1e-12
        assert compatibility['commonSolidMaterialQualified'] is False
        assert len(cli_narrowed['native']['heads'])==52
        print('PASS browser-exported narrower-pad CLI replay',flush=True)
        page.get_by_role('button',name='Undo',exact=True).click()
        ready(page,3,240000)
        print('PASS actual pad-width undo compile',flush=True)
        expect(width_control).to_have_value('220')
        expect(page.locator('#floor-result')).to_contain_text('This nominal post-head fan does not support the current input')
        page.get_by_role('button',name='Undo',exact=True).click()
        ready(page,4,240000)
        print('PASS actual cage-raise undo compile',flush=True)
        expect(raise_control).to_have_value('0')
        assert page.locator('#cage-result').inner_text()==initial_cage
        if args.screenshot:
            page.screenshot(path=args.screenshot, full_page=True)
        assert not errors, errors
        browser.close()
        print('PASS engineering document authoring, CLI export, explicit Study/inlet changes and actual wet-cage level/pad-width changes and undo')


if __name__ == '__main__':
    main()

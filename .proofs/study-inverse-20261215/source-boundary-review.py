"""Independent exact-fixture review; run from mission workspace root."""
from pathlib import Path
import json

base = Path('inverse-proof')
r = json.loads((base/'inverse-receipt.json').read_text())
left, right = base/'on-site', base/'off-site'
hashes = [('2qWg4HTL','C24U0R4E'),('Bmh9A9_j','jry622wx'),('ZlzU_Hgz','MX_il94g'),('L-nlCWY9','DiC715Ou'),('DxGm2mOH','DigZlBlG')]
def normalized(text):
    for old,new in hashes: text = text.replace(old,new)
    return text.replace('2026-12-15T22:04:22.560Z','2026-12-15T22:03:19.534Z').replace('15 Dec 2026 22:04','15 Dec 2026 22:03')
exceptions = [p for p in r['changed'] if normalized((left/p).read_text()) != (right/p).read_text()]
assert exceptions == ['reference-house/index.html'], exceptions
paragraph = '<p><a data-study-room-use-preview="true" href="/architecture/room-use.html" target="_self">Try changing the Study&#39;s use</a> in Chrome. Compare a dry reading room and see which technical evidence needs reassessment.</p>'
assert normalized((left/exceptions[0]).read_text()).replace(paragraph,'') == (right/exceptions[0]).read_text()
searchfiles = ['assets/chunks/@localSearchIndexroot.Bmh9A9_j.js','assets/chunks/@localSearchIndexroot.jry622wx.js']
a,b = [json.loads((folder/p).read_text().split('`')[1]) for folder,p in zip([left,right],searchfiles)]
assert set(a['documentIds'].values()) == set(b['documentIds'].values())
def postings(index):
    ids = index['documentIds']
    return {(term,field,ids[ident]):count for term,fields in index['index'] for field,docs in fields.items() for ident,count in docs.items()}
x,y = postings(a),postings(b)
delta = [(k,x.get(k),y.get(k)) for k in x.keys()|y.keys() if x.get(k)!=y.get(k)]
assert len(delta)==20
assert {k[0][2] for k in delta} == {'/architecture/reference-house/#drawings'}
family = [p for p in r['before'] if p=='door.html' or p.startswith('assets/ade-door/')]
assert len(family)==4
assert all(r['before'][p] == r['after'][p] for p in family)
receipt = {'head':r['head'],'htmlChanged':len(r['changed']),'htmlEqualAfterExplicitHashAndTimestampNormalization':len(r['changed'])-1,'soleReaderChange':'Study paragraph removed from reference-house/index.html','searchDocumentURLCount':len(a['documentIds']),'searchURLsUnchanged':True,'searchPostingChanges':len(delta),'searchAffectedURLs':['/architecture/reference-house/#drawings'],'familyBathActualFilesUnchanged':family,'pdfCoverage':'No PDFs in original inverse manifests; cannot claim PDF byte preservation from this test.','normalization':{'assetHashRenames':hashes,'buildTimestamp':['2026-12-15T22:04:22.560Z','2026-12-15T22:03:19.534Z'],'displayTimestamp':['15 Dec 2026 22:04','15 Dec 2026 22:03']}}
Path('source-boundary-review.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt,indent=2))

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const study = JSON.parse(readFileSync(new URL('./lodge-pressure-exit-datum-study.json', import.meta.url), 'utf8'));
const sourceBytes = path => readFileSync(new URL('../../../' + path, import.meta.url));

function verifySourceBindings(c, read = sourceBytes) {
  assert.equal(c.schema, 'had-lodge-pressure-exit-datum-study/1');
  for (const [path, expected] of Object.entries(c.sources.files)) {
    const bytes = read(path);
    const actual = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    assert.equal(actual, expected, 'stale source: ' + path);
  }
}

function reExpress(z, from, to, offset) {
  if (!['house', 'occupied'].includes(from) || !['house', 'occupied'].includes(to)) throw new TypeError('unbound datum');
  return from === to ? z : from === 'occupied' ? z + offset : z - offset;
}

function gradeOverCrown(grade, axis, diameter) {
  if (!grade || !axis) return null;
  if (grade.datum !== axis.datum || !['house', 'occupied'].includes(axis.datum)) throw new TypeError('mixed or unbound datum');
  if (![grade.z, axis.z, diameter].every(Number.isFinite) || diameter <= 0) throw new TypeError('invalid level or diameter');
  return grade.z - axis.z - diameter / 2;
}

const offset = study.houseFromOccupiedTranslationMm[2];
const grade = { datum:'occupied', z:study.dockComparison.deckTopOccupiedZMm - study.dockComparison.riseFromLocalGradeMm };
const axis = { datum:'occupied', z:reExpress(study.unselectedPressureFaceHouseMm[2], 'house', 'occupied', offset) };
const diameter = study.lodgeComparison.genericTubeODMm;
const cover = study.lodgeComparison.genericCrownCoverBenchmarkMm;

test('checks current input identities and rejects a one-byte source mutation', () => {
  verifySourceBindings(study);
  const first = Object.keys(study.sources.files)[0];
  assert.throws(() => verifySourceBindings(study, path =>
    path === first ? Buffer.concat([sourceBytes(path), Buffer.from(' ')]) : sourceBytes(path)), /stale source/);
});

test('missing real placement and chamber geometry stay withheld', () => {
  assert.equal(study.adoption, false);
  assert.ok(Object.keys(study.requiredSourceJoin).length > 0);
  assert.ok(Object.values(study.requiredSourceJoin).every(x => x === null));
  assert.equal(gradeOverCrown(study.requiredSourceJoin.chamberAndContinuationGradeProfile, axis, diameter), null);
});

test('rejects borrowed dock grade and refuses mixed level bases', () => {
  assert.equal(gradeOverCrown(grade, axis, diameter), -186);
  assert.throws(() => gradeOverCrown(grade, {datum:'house', z:study.unselectedPressureFaceHouseMm[2]}, diameter), /mixed/);
});

test('common datum relabelling preserves cover', () => {
  const house = b => ({datum:'house', z:reExpress(b.z, b.datum, 'house', offset)});
  assert.equal(gradeOverCrown(house(grade), house(axis), diameter), gradeOverCrown(grade, axis, diameter));
});

test('1 mm lost benchmark cover rejects; moving deck edge does not create a route', () => {
  const atLimit = {datum:'occupied', z:axis.z + diameter / 2 + cover};
  assert.equal(gradeOverCrown(atLimit, axis, diameter), 900);
  assert.ok(gradeOverCrown({...atLimit, z:atLimit.z-1}, axis, diameter) < cover);
  const [lodgeX] = study.unselectedPressureFaceHouseMm;
  const [plantX] = study.plantCutOccupiedMm;
  const deckX = study.dockComparison.xMm;
  assert.equal(lodgeX-deckX, 3470);
  assert.equal(lodgeX-(deckX+1), 3469);
  assert.equal(lodgeX-plantX, 5570);
});

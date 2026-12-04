"""Feature preservation guard (owner, Dec 4, 2026: "Every new enhancement should have regression tests demonstrating that
existing functionality still works").
The full gate (tools/qa/run_all.sh) proves every suite passes. This guard proves the suites themselves were not weakened:
1  every feature in test/FEATURES.json keeps at least one suite, and every suite it names exists;
2  every suite file in test/ is claimed by a feature, so a new suite must say which feature it protects;
3  no feature disappears: the registry may only grow (retiring one needs the owner's approval, recorded under "retired");
4  no suite loses checks: the number of check lines in each suite (assert, ok(, fail(, ...) may not fall below the
   recorded baseline (test/preservation-baseline.json), and no suite in the baseline may be deleted.
After adding features or checks:   python3 test/preservation_test.py --update   (raises the baseline; it never lowers it)
To lower a count on purpose (a check moved or merged), with the reason recorded in the baseline:
   python3 test/preservation_test.py --update --allow-drop SUITE "reason"
Run: python3 test/preservation_test.py"""
import json, pathlib, re, sys, datetime

T = pathlib.Path(__file__).resolve().parent
REG = json.loads((T / 'FEATURES.json').read_text())
BASE_F = T / 'preservation-baseline.json'
BASE = json.loads(BASE_F.read_text()) if BASE_F.exists() else {'suites': {}, 'features': [], 'drops': []}
CHECK = re.compile(r"(^|[^A-Za-z_.])(assert|ok|fail|check|expect|chk|eq|must|bad)\s*\(|^\s*assert\b|errors\.append\(|fails\.append\(")
suites = sorted(p.name for p in T.iterdir() if p.is_file() and (p.name.endswith('.test.js') or p.name.endswith('_test.py') or p.name == 'e2e.py'))
counts = {s: sum(1 for line in (T / s).read_text().splitlines() if CHECK.search(line)) for s in suites}
errors = []
ids = [f['id'] for f in REG['features']]
retired = {r['id'] for r in REG.get('retired', [])}
if len(ids) != len(set(ids)): errors.append('a feature id is listed twice')
claimed = set()
for f in REG['features']:
    if not f.get('suites'): errors.append('feature %s has no suite' % f['id'])
    for s in f.get('suites', []):
        claimed.add(s)
        if s not in counts: errors.append('feature %s names %s, which does not exist' % (f['id'], s))
    if not set(f.get('score', [])) <= {'EE', 'CX', 'SP', 'PA', 'UX', 'PV', 'TQ'} or not f.get('score'):
        errors.append('feature %s needs scorecard categories (EE CX SP PA UX PV TQ)' % f['id'])
for s in suites:
    if s not in claimed: errors.append('%s is not claimed by any feature in FEATURES.json' % s)
for fid in BASE['features']:
    if fid not in ids and fid not in retired: errors.append('feature %s was removed from FEATURES.json without an owner-approved retirement' % fid)
for r in REG.get('retired', []):
    if not (r.get('date') and r.get('owner')): errors.append('retired feature %s needs the date and the owner\'s words' % r.get('id'))
allowed = {d['suite']: d['to'] for d in BASE.get('drops', [])}
for s, n in BASE['suites'].items():
    if s not in counts: errors.append('suite %s was deleted' % s)
    elif counts[s] < n and allowed.get(s) != counts[s]: errors.append('suite %s lost checks: %d, was %d' % (s, counts[s], n))

if '--update' in sys.argv:
    a = sys.argv
    drop = a[a.index('--allow-drop') + 1:a.index('--allow-drop') + 3] if '--allow-drop' in a else None
    errs = [e for e in errors if not (drop and e.startswith('suite %s lost checks' % drop[0]))]
    if errs: print('\n'.join(errs)); sys.exit('fix these before updating the baseline')
    new = {s: max(counts[s], BASE['suites'].get(s, 0)) for s in suites}
    drops = [d for d in BASE.get('drops', []) if d['suite'] in counts]
    if drop:
        s, why = drop; new[s] = counts[s]
        drops.append({'suite': s, 'to': counts[s], 'from': BASE['suites'].get(s), 'reason': why, 'date': datetime.date.today().isoformat()})
    BASE_F.write_text(json.dumps({'_about': 'Written by test/preservation_test.py --update. Check lines per suite may only go up.',
                                  'suites': new, 'features': sorted(set(ids) | set(BASE['features']) - retired), 'drops': drops}, indent=1) + '\n')
    print('baseline updated: %d suites, %d features, %d check lines' % (len(new), len(ids), sum(new.values()))); sys.exit(0)

print('%d features, %d suites, %d check lines (baseline %d)' % (len(ids), len(suites), sum(counts.values()), sum(BASE['suites'].values())))
assert BASE['suites'], 'no baseline yet: run python3 test/preservation_test.py --update'
assert not errors, '\n'.join(errors)
print('All feature preservation checks passed')

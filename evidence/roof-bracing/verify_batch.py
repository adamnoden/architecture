"""Use real receipt corruption to verify ordered failure through the batch."""
from pathlib import Path
import subprocess
import sys

root = Path(sys.argv[1]).resolve()
fixtures = Path(sys.argv[2]).resolve()
study = root / 'project/str/studies'
names = ('roof-route', 'roof-stiffness', 'membrane-reactions')
lines = [(fixtures / f'base-{name}.out').read_text() for name in names]
program = study / 'roof_bracing_check.py'


def batch():
    return subprocess.run([sys.executable, '-B', str(program)], cwd=root,
                          capture_output=True, text=True)


pass_result = batch()
assert pass_result.returncode == 0, pass_result.stderr
assert pass_result.stdout == ''.join(lines), pass_result.stdout
print('All three shared checks match unchanged serial direct stdout and existing receipts')
expect_prefix = ('', lines[0] * 2, ''.join(lines[:2]))
for name, output in zip(names, expect_prefix):
    receipt = study / f'current-house-{name}.json'
    original = receipt.read_bytes()
    marker = b'"admitted": false'
    assert original.count(marker) == 1
    try:
        receipt.write_bytes(original.replace(marker, b'"admitted": true', 1))
        result = batch()
    finally:
        receipt.write_bytes(original)
    assert result.returncode != 0, name
    assert result.stderr.rstrip().endswith(f'AssertionError: {receipt.name}'), result.stderr
    assert result.stdout == output, (name, result.stdout)
    print(f'{name}: individually corrupted admission flag rejected at its receipt with legacy diagnostic prefix')

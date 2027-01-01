"""Run offline archive, portal and contribution tests from any working directory."""
from pathlib import Path
import shutil
import subprocess
import sys


def main():
    root = Path(__file__).resolve().parents[1]
    node = shutil.which('node')
    if not node:
        raise SystemExit('完整检查需要 Node.js。仅核对节目数据可运行 python3 -B tools/pie.py check')
    py = [sys.executable, '-B']
    suites = sorted((root / 'tests').glob('*.cjs'))
    commands = [
        [*py, 'tools/pie.py', 'check'],
        [*py, '-m', 'unittest', 'discover', '-s', 'tests'],
        *([node, str(path.relative_to(root))] for path in suites),
    ]
    for command in commands:
        result = subprocess.run(command, cwd=root)
        if result.returncode:
            raise SystemExit('检查失败　' + ' '.join(command))
    print(f'通过节目校验、Python 测试和 {len(suites)} 组 Node.js 测试。')


if __name__ == '__main__':
    main()

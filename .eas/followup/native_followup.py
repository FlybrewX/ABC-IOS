"""Run normal-UI simulator QA and record authentic gameplay, without rebuilding."""
from __future__ import annotations
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import time
from datetime import datetime, timezone

ROOT = Path.cwd()
OUT = ROOT / '.native-store-captures'
DEST = OUT / 'followup'
DEST.mkdir(parents=True, exist_ok=True)
BUNDLE = 'com.abctouchandmove.app'

def flow(name, body):
    path = ROOT / '.eas' / 'followup' / (name + '.yml')
    path.write_text('appId: ' + BUNDLE + '\nname: ' + name + '\n---\n' + body, encoding='utf-8')
    return path

LAUNCH = '''- launchApp:
    clearState: true
- setOrientation: LANDSCAPE_LEFT
- extendedWaitUntil:
    visible: World Map
    timeout: 60000
- tapOn: World Map
- tapOn: Alphabet Bingo
- extendedWaitUntil:
    visible:
      id: bingo-sound
    timeout: 20000
- tapOn:
    id: bingo-sound
- tapOn: Main Menu
'''
MAP = '''- tapOn: World Map
- extendedWaitUntil:
    visible: Alphabet Bingo
    timeout: 30000
'''

def smoke():
    s = LAUNCH + '''- tapOn:
    id: home-settings
- assertVisible: Parents Only
- inputText: '99'
- tapOn: Submit
- assertVisible: Oops!
- tapOn: OK
- tapOn:
    id: home-settings
- copyTextFrom: 'Please solve to open settings: .*'
- evalScript: ${output.numbers = maestro.copiedText.match(/[0-9]+/g); output.answer = Number(output.numbers[0]) + Number(output.numbers[1])}
- inputText: ${String(output.answer)}
- tapOn: Submit
- extendedWaitUntil:
    visible: Sound Effects
    timeout: 15000
- takeScreenshot: ${FAMILY}_qa_parent_settings
- launchApp
- stopApp
- launchApp
'''
    # A clean launch returns to Home; settings and progress remain installed.
    s += MAP
    screens = [('Touch & Move', 'ABC Learning', '\\u2190'),
               ('Letter Tracing', '.*Stroke 1/.*', '\\u2190'),
               ('Picture Match', 'Match the Letter', '^Back$'),
               ('Bubble Pop', '(?i).*listen and pop:.*', '\\u2190'),
               ('Peekaboo', 'Letter Peekaboo', '^Back$'),
               ('Image Lanes', 'Image Lanes', '^Back$')]
    for index, (name, visible, back) in enumerate(screens):
        s += f'''- tapOn: "^{name}$"
- extendedWaitUntil:
    visible: "{visible}"
    timeout: 20000
- takeScreenshot: ${{FAMILY}}_qa_activity_{index+1}
- tapOn: "{back}"
'''
    return flow('01_smoke_parent', s)

def closet():
    s = LAUNCH + MAP + '''- tapOn: Color Closet
- extendedWaitUntil:
    visible: Find the .* T-shirt!
    timeout: 30000
- startRecording: ${FAMILY}_color_closet_gameplay
- evalScript: ${output.step = 0}
- repeat:
    times: 10
    commands:
      - extendedWaitUntil:
          visible: 'Find the .*'
          timeout: 15000
      - copyTextFrom: 'Find the .*'
      - evalScript: ${output.color = maestro.copiedText.replace('Find the ', '').split(' ')[0].toLowerCase(); output.choice = -1}
      - copyTextFrom:
          id: clothing-.*
          index: 0
      - evalScript: ${if (maestro.copiedText.toLowerCase().indexOf(output.color) === 0) output.choice = 0}
      - copyTextFrom:
          id: clothing-.*
          index: 1
      - evalScript: ${if (maestro.copiedText.toLowerCase().indexOf(output.color) === 0) output.choice = 1}
      - copyTextFrom:
          id: clothing-.*
          index: 2
      - evalScript: ${if (maestro.copiedText.toLowerCase().indexOf(output.color) === 0) output.choice = 2}
      - assertTrue: ${output.choice >= 0}
      - runFlow:
          when:
            true: ${output.choice === 0}
          commands:
            - swipe:
                start: 531, 254
                end: 261, 254
                duration: 1400
      - runFlow:
          when:
            true: ${output.choice === 1}
          commands:
            - swipe:
                start: 655, 254
                end: 261, 254
                duration: 1400
      - runFlow:
          when:
            true: ${output.choice === 2}
          commands:
            - swipe:
                start: 782, 254
                end: 261, 254
                duration: 1400
      - evalScript: ${output.step = output.step + 1}
      - extendedWaitUntil:
          visible: ${String(output.step) + ' of 10 clothing items completed'}
          timeout: 8000
      - takeScreenshot: ${FAMILY}_qa_closet_${output.color}
- extendedWaitUntil:
    visible: Your outfit is ready!
    timeout: 15000
- assertVisible: You did it! All 10 items, one great outfit!
- takeScreenshot: ${FAMILY}_qa_complete_outfit
- stopRecording
- tapOn: Play again
- assertVisible: Find the .* T-shirt!
'''
    return flow('02_complete_closet', s)

def bingo():
    s = LAUNCH + MAP + '''- tapOn: Alphabet Bingo
- extendedWaitUntil:
    visible:
      id: bingo-sound
    timeout: 20000
'''
    # Native wins at both letter cases; all six combinations are also covered by
    # the existing deterministic logic suite (100 seeded rounds per combination).
    for idx, (mode, size) in enumerate([('uppercase', 3), ('lowercase', 5)]):
        s += f'''- tapOn:
    id: bingo-mode-{mode}
- tapOn:
    id: bingo-size-{size}
- startRecording: ${{FAMILY}}_bingo_{mode}_{size}_gameplay
- repeat:
    times: {size*size}
    while:
      notVisible:
        id: bingo-round-overlay
    commands:
      - extendedWaitUntil:
          visible:
            id: bingo-written-clue
          timeout: 12000
      - copyTextFrom:
          id: bingo-written-clue
      - evalScript: ${{output.calledLetter = maestro.copiedText.replace('Find ', '').trim().toUpperCase()}}
      - tapOn: ${{'{mode.title()} ' + output.calledLetter}}
      - waitForAnimationToEnd:
          timeout: 1500
- extendedWaitUntil:
    visible:
      id: bingo-round-overlay
    timeout: 15000
- assertVisible: BINGO!
- takeScreenshot: ${{FAMILY}}_qa_bingo_{mode}_{size}_win
- stopRecording
'''
        if idx == 0:
            s += '- tapOn:\n    id: bingo-round-options\n'
    s += '''- tapOn:
    id: bingo-round-again
- assertVisible:
    id: bingo-written-clue
- tapOn:
    id: bingo-exit
- assertVisible: World Map
'''
    return flow('03_bingo_wins', s)

def remaining():
    s = LAUNCH + MAP
    for index, (name, visible, back) in enumerate([
            ('Bubble Pop', '(?i).*listen and pop:.*', '\\u2190'),
            ('Peekaboo', 'Letter Peekaboo', '^Back$'),
            ('Image Lanes', 'Image Lanes', '^Back$')]):
        s += f'''- tapOn: "^{name}$"
- extendedWaitUntil:
    visible: "{visible}"
    timeout: 20000
- takeScreenshot: ${{FAMILY}}_qa_remaining_{index+1}
- tapOn: "{back}"
'''
    return flow('04_remaining_activities', s)

def main():
    import sys
    family = sys.argv[1]
    selected = json.loads((OUT / f'{family}_Device.json').read_text())
    udid = selected['udid']
    app = (OUT / 'app-path.txt').read_text().strip()
    maestro = shutil.which('maestro') or str(Path.home()/'.maestro/bin/maestro')
    env = os.environ.copy()
    env['MAESTRO_DRIVER_STARTUP_TIMEOUT'] = '180000'
    report = {'startedAtUTC': datetime.now(timezone.utc).isoformat(), 'family': family,
              'device': selected['device'], 'runtime': selected['runtime']['version'],
              'renderer': 'Native iOS Simulator / Release', 'physicalDeviceTest': False,
              'sourceBuildRun': '01a187f2-3ed7-7257-8365-3fe0653c5a72', 'flows': []}
    report_path = DEST / f'{family}_QA.json'
    try:
        for cmd in ([ 'boot', udid], ['bootstatus', udid, '-b'], ['ui', udid, 'appearance', 'light'], ['install', udid, app]):
            subprocess.run(['xcrun','simctl',*cmd],check=True,timeout=300)
        # Independent flows preserve useful results if a single assertion fails.
        paths = [closet(), bingo(), smoke()] if len(sys.argv) < 3 else ([closet()] if sys.argv[2] == 'closet' else [closet(), remaining()])
        for path in paths:
            started = time.monotonic()
            log = DEST / f'{family}_{path.stem}.log'
            try:
                with log.open('w') as handle:
                    p = subprocess.Popen([maestro,'--device',udid,'test','--debug-output',str(DEST/f'{family}_{path.stem}_debug'),
                        '--test-output-dir',str(DEST/'captures'),'-e',f'FAMILY={family}',str(path)],
                        stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,env=env)
                    for line in p.stdout:
                        handle.write(line); handle.flush(); print(line,end='',flush=True)
                    p.wait(timeout=900)
                    status = 'PASS' if p.returncode == 0 else 'FAIL'
            except Exception as exc:
                p.kill()
                status = 'ERROR: '+str(exc)
            report['flows'].append({'flow':path.stem,'status':status,'durationSeconds':round(time.monotonic()-started,1)})
            report_path.write_text(json.dumps(report,indent=2)+'\n')
        report['finishedAtUTC'] = datetime.now(timezone.utc).isoformat()
        report_path.write_text(json.dumps(report,indent=2)+'\n')
    finally:
        subprocess.run(['xcrun','simctl','shutdown',udid],capture_output=True)
    if any(f['status'] != 'PASS' for f in report['flows']):
        raise SystemExit(1)

if __name__ == '__main__':
    main()

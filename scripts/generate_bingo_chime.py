"""Generate Bingo's brief correct-answer chime with the Python standard library."""

import math
from pathlib import Path
import struct
import wave


SAMPLE_RATE = 24000
DURATION = 0.28
NOTES = [(0.0, 523.25), (0.075, 659.25)]  # C5, E5


def generate_chime():
    samples = []
    for index in range(round(SAMPLE_RATE * DURATION)):
        time = index / SAMPLE_RATE
        sample = 0.0
        for start, frequency in NOTES:
            elapsed = time - start
            if elapsed < 0:
                continue
            attack = min(1.0, elapsed / 0.004)
            envelope = attack * math.exp(-elapsed * 19)
            sample += envelope * (math.sin(math.tau * frequency * elapsed)
                                  + 0.12 * math.sin(math.tau * frequency * 2 * elapsed))
        # A soft tail and attack prevent clicks at both ends of the clip.
        fade = min(1.0, max(0.0, (DURATION - time - 1 / SAMPLE_RATE) / 0.025))
        samples.append(sample * fade)

    gain = 0.7 / max(abs(sample) for sample in samples)
    output = Path(__file__).resolve().parents[1] / 'assets/sounds/bingo/correct.wav'
    output.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(output), 'wb') as recording:
        recording.setparams((1, 2, SAMPLE_RATE, 0, 'NONE', 'not compressed'))
        recording.writeframes(b''.join(struct.pack('<h', round(sample * gain * 32767)) for sample in samples))
    print(f'Generated {output.name}: {DURATION:.2f} seconds, mono PCM WAV at {SAMPLE_RATE} Hz.')


if __name__ == '__main__':
    generate_chime()

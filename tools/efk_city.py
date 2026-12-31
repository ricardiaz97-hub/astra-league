# Builds the burning-city Effekseer effects (fx/efk/*.efk) for the Olocuilta car-park finale.
# Each effect is written as an Effekseer project (fx/efk/*.efkproj, plain XML the editor also opens),
# next to them, then exported to the runtime .efk by the user's Effekseer editor in command-line mode.
# Textures live in fx/efk/tex/ (from the Brackeys VFX bundle); TEX below maps each role to a file and its flipbook grid.
# Usage: python tools/efk_city.py [path to Effekseer.exe]
import os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'fx', 'efk'); SRC = OUT  # projects sit next to the .efk: texture paths are stored as written
EXE = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser(r'~\Documents\Effekseer1.80.8Win\Effekseer1.80.8Win\Tool\Effekseer.exe')

# role: (file in fx/efk/tex, columns, rows, cell px w, cell px h); grid 1x1 = a single image.
# All from the Brackeys VFX bundle (CC0: flipbooks by Thomas Iché, particles by Picster and Kenney), converted from TGA to PNG
# with ffmpeg and resized so every cell is a whole number of pixels (the 5x5 explosions are 1024 px in the pack, 1000 here).
TEX = {
    'flame': ('flame_16x4.png', 16, 4, 64, 128),         # flipbooks/flame_01_16x4: a looping flame tongue
    'fire': ('fire_8x8.png', 8, 8, 64, 64),               # flipbooks/fire_01_8x8: a rolling fireball, additive on black
    'fire2': ('fire2_8x8.png', 8, 8, 64, 64),             # flipbooks/fire_04_8x8
    'cloud': ('cloud_8x8.png', 8, 8, 128, 128),           # flipbooks/cloud_01_8x8: billowing smoke with alpha
    'cloud2': ('cloud2_8x8.png', 8, 8, 128, 128),         # flipbooks/cloud_02_8x8
    'wisp': ('wisp_8x8.png', 8, 8, 128, 128),             # flipbooks/wispy_smoke_01_8x8
    'blast': ('blast_5x5.png', 5, 5, 200, 200),           # flipbooks/explosion_01: fireball turning to smoke
    'blast2': ('blast2_5x5.png', 5, 5, 200, 200),         # flipbooks/explosion_02
    'blastsmoke': ('blastsmoke_5x5.png', 5, 5, 200, 200), # flipbooks/explosion_smoke_01
    'dot': ('circle_05.png', 1, 1, 256, 256),             # particles/alpha/circle_05: soft dot (embers, glows)
    'flare': ('flare_01.png', 1, 1, 256, 256),            # particles/alpha/flare_01: the blast's flash
    'ring': ('circle_02.png', 1, 1, 256, 256),            # particles/alpha/circle_02: shock ring
    'debris': ('dirt_01.png', 1, 1, 256, 256),            # particles/alpha/dirt_01
    'debris2': ('dirt_02.png', 1, 1, 256, 256),           # particles/alpha/dirt_02
    'smokering': ('smoke_10.png', 1, 1, 256, 256),        # particles/alpha/smoke_10: the blast's ground ring of dust
}

ADD, BLEND = 2, 1
BILL, YAXIS, ROTATED = 0, 1, 3


def rng(a, b=None):
    b = a if b is None else b
    return f'<Center>{(a + b) / 2}</Center><Max>{max(a, b)}</Max><Min>{min(a, b)}</Min>'


def v3(tag, x, y, z):
    return f'<{tag}><X>{rng(*x)}</X><Y>{rng(*y)}</Y><Z>{rng(*z)}</Z></{tag}>'


def col(tag, c):
    return f'<{tag}>' + ''.join(f'<{k}>{rng(*v)}</{k}>' for k, v in zip('RGBA', c)) + f'</{tag}>'


def node(name, tex, *, blend=ADD, bill=BILL, count=None, every=(2, 2), life=(30, 30), pos=((0, 0), (0, 0), (0, 0)), vel=((0, 0), (0, 0), (0, 0)),
         acc=((0, 0), (0, 0), (0, 0)), size=((1, 1), (1, 1)), size_speed=0, rot=(0, 0), spin=(0, 0), c0=None, c1=None, fade_in=0, fade_out=10,
         flip=None, loop=False, delay=0, children=''):
    """One sprite emitter. Units: metres and frames at 60 fps; velocities in metres per frame. count None = endless.
    A flipbook plays once over the particle's life, or with loop=True cycles every `flip` frames from a random first cell."""
    f, cx, cy, w, h = TEX[tex]
    c0 = c0 or ((255, 255), (255, 255), (255, 255), (255, 255)); c1 = c1 or c0
    gen = f'<MaxGeneration><Value>{count or 1}</Value><Infinite>{count is None}</Infinite></MaxGeneration>'
    uv = '<UV>0</UV>'
    if cx * cy > 1:
        fl = flip if flip is not None else max(1, round(life[1] / (cx * cy)))
        uv = (f'<UV>2</UV><UVAnimation><Start><X>0</X><Y>0</Y></Start><Size><X>{w}</X><Y>{h}</Y></Size><FrameLength>{fl}</FrameLength>'
              f'<FrameCountX>{cx}</FrameCountX><FrameCountY>{cy}</FrameCountY><LoopType>{1 if loop else 0}</LoopType>'
              f'<StartSheet>{rng(0, cx * cy - 1 if loop else 0)}</StartSheet></UVAnimation>')
    return f'''<Node><Name>{name}</Name>
<CommonValues>{gen}<LocationEffectType>1</LocationEffectType><RotationEffectType>2</RotationEffectType><ScaleEffectType>2</ScaleEffectType>
<RemoveWhenLifeIsExtinct>True</RemoveWhenLifeIsExtinct><RemoveWhenParentIsRemoved>True</RemoveWhenParentIsRemoved>
<Life>{rng(*life)}</Life><GenerationTime>{rng(*every)}</GenerationTime><GenerationTimeOffset>{rng(delay)}</GenerationTimeOffset></CommonValues>
<LocationValues><Type>1</Type><PVA>{v3('Location', *pos)}{v3('Velocity', *vel)}{v3('Acceleration', *acc)}</PVA></LocationValues>
<RotationValues><Type>1</Type><PVA>{v3('Rotation', (0, 0), (0, 0), rot)}{v3('Velocity', (0, 0), (0, 0), spin)}</PVA></RotationValues>
<ScalingValues><Type>4</Type><SingleEasing><Start>{rng(*size[0])}</Start><End>{rng(*size[1])}</End><StartSpeed>{size_speed}</StartSpeed><EndSpeed>{-size_speed}</EndSpeed></SingleEasing></ScalingValues>
<RendererCommonValues><ColorTexture>tex/{f}</ColorTexture><AlphaBlend>{blend}</AlphaBlend><Filter>1</Filter><Wrap>1</Wrap>
<FadeInType>{1 if fade_in else 0}</FadeInType><FadeIn><Frame>{fade_in or 1}</Frame></FadeIn><FadeOutType>1</FadeOutType><FadeOut><Frame>{fade_out}</Frame></FadeOut>{uv}</RendererCommonValues>
<DrawingValues><Type>2</Type><Sprite><Billboard>{bill}</Billboard><ColorAll>2</ColorAll><ColorAll_Easing>{col('Start', c0)}{col('End', c1)}</ColorAll_Easing></Sprite></DrawingValues>
<Children>{children}</Children></Node>'''


# ToolVersion 1.30: the editor then reads the classic layout (sprite colours, spawn intervals) and converts it; with 1.80 it drops them
def project(nodes, end=120, loop=True):
    return (f'<?xml version="1.0" encoding="utf-8"?>\n<EffekseerProject><Root><Name>Root</Name><Children>{"".join(nodes)}</Children></Root>'
            f'<ToolVersion>1.30</ToolVersion><Version>3</Version><StartFrame>0</StartFrame><EndFrame>{end}</EndFrame><IsLoop>{loop}</IsLoop></EffekseerProject>\n')


HOT = ((255, 255), (215, 240), (150, 190), (255, 255))
EMBER = ((255, 255), (70, 110), (10, 30), (0, 0))
WARM_SMOKE = ((150, 175), (80, 100), (50, 65), (235, 250))
GREY_SMOKE = ((42, 52), (38, 46), (36, 42), (0, 0))
DEBRIS = ((40, 50), (32, 40), (28, 34), (255, 255))

FX = {
    # roof fire: a bed of rolling fireballs, flame tongues licking 10+ m up, a hot glow and embers thrown into the smoke
    'city_fire': project([
        node('Fireballs', 'fire', every=(4, 6), life=(48, 64), pos=((-3.5, 3.5), (0, 1.5), (-3.5, 3.5)), vel=((-0.01, 0.01), (0.03, 0.06), (-0.01, 0.01)),
             size=((5, 7), (7, 10)), size_speed=10, rot=(-180, 180), c0=((255, 255), (235, 250), (210, 235), (255, 255)), c1=((255, 255), (120, 150), (50, 70), (0, 0)), fade_in=6, fade_out=24),
        node('Tongues', 'flame', bill=YAXIS, every=(5, 7), life=(70, 90), pos=((-3, 3), (0, 1), (-3, 3)), vel=((-0.004, 0.004), (0.01, 0.02), (-0.004, 0.004)),
             size=((7, 9), (9, 12)), size_speed=10, c0=HOT, c1=((255, 255), (150, 180), (70, 100), (0, 0)), flip=1, loop=True, fade_in=12, fade_out=30),
        node('Tongues2', 'fire2', every=(7, 9), life=(40, 56), pos=((-4, 4), (1, 3), (-4, 4)), vel=((-0.01, 0.01), (0.06, 0.1), (-0.01, 0.01)),
             size=((4, 5), (6, 8)), size_speed=10, rot=(-180, 180), c0=HOT, c1=((255, 255), (80, 110), (30, 40), (0, 0)), fade_in=6, fade_out=20),
        node('Glow', 'dot', every=(8, 10), life=(30, 40), pos=((-1, 1), (1, 2), (-1, 1)), size=((18, 20), (20, 24)),
             c0=((255, 255), (120, 150), (40, 60), (70, 100)), c1=((255, 255), (90, 110), (25, 35), (0, 0)), fade_in=8, fade_out=20),
        node('Embers', 'dot', every=(2, 4), life=(70, 110), pos=((-3, 3), (2, 6), (-3, 3)), vel=((-0.04, 0.04), (0.09, 0.2), (-0.04, 0.04)), acc=((0.0004, 0.0008), (-0.0011, -0.0006), (0, 0)),
             size=((0.35, 0.5), (0.12, 0.2)), c0=((255, 255), (210, 240), (120, 170), (255, 255)), c1=EMBER, fade_out=30),
    ], 120),
    # smoke column: billowing puffs lit orange by the fire at the bottom, cooling to grey-black as they rise and drift with the wind
    'city_smoke': project([
        node('Column', 'cloud', blend=BLEND, bill=ROTATED, every=(7, 9), life=(280, 340), pos=((-2.5, 2.5), (2, 4), (-2.5, 2.5)), vel=((0.03, 0.06), (0.1, 0.14), (-0.01, 0.02)),
             size=((6, 8), (22, 28)), size_speed=-20, rot=(-180, 180), spin=(-0.12, 0.12), c0=WARM_SMOKE, c1=GREY_SMOKE, fade_in=24, fade_out=150),
        node('Column2', 'cloud2', blend=BLEND, bill=ROTATED, every=(11, 14), life=(260, 320), delay=5, pos=((-3, 3), (3, 6), (-3, 3)), vel=((0.035, 0.065), (0.09, 0.13), (-0.01, 0.02)),
             size=((7, 9), (24, 30)), size_speed=-20, rot=(-180, 180), spin=(-0.1, 0.1), c0=WARM_SMOKE, c1=GREY_SMOKE, fade_in=24, fade_out=150),
        node('Wisps', 'wisp', blend=BLEND, bill=ROTATED, every=(16, 22), life=(200, 260), pos=((-2, 2), (14, 22), (-2, 2)), vel=((0.05, 0.08), (0.08, 0.11), (-0.01, 0.02)),
             size=((10, 12), (20, 26)), size_speed=-15, rot=(-180, 180), c0=((70, 80), (60, 70), (55, 65), (150, 180)), c1=GREY_SMOKE, fade_in=30, fade_out=120),
    ], 340),
    # a blast in the city: flash, two fireballs that burn out into smoke, a shock ring, a dust ring, flying debris and embers
    'city_blast': project([
        node('Flash', 'flare', count=1, life=(12, 12), size=((14, 14), (40, 40)), size_speed=30, c0=((255, 255), (245, 245), (215, 215), (255, 255)), c1=((255, 255), (150, 150), (60, 60), (0, 0)), fade_out=10),
        node('Fireball', 'blast', blend=BLEND, count=3, every=(1, 3), life=(56, 70), pos=((-2, 2), (0, 2), (-2, 2)), vel=((-0.03, 0.03), (0.03, 0.06), (-0.03, 0.03)),
             size=((12, 15), (18, 22)), size_speed=25, rot=(-180, 180), fade_out=14),
        node('Fireball2', 'blast2', blend=BLEND, count=2, every=(3, 6), life=(60, 76), pos=((-3, 3), (1, 4), (-3, 3)), vel=((-0.03, 0.03), (0.04, 0.07), (-0.03, 0.03)),
             size=((10, 13), (16, 20)), size_speed=25, rot=(-180, 180), fade_out=16),
        node('Shock', 'ring', count=1, life=(18, 18), size=((4, 4), (46, 46)), size_speed=40, c0=((255, 255), (220, 220), (170, 170), (200, 200)), c1=((255, 255), (150, 150), (80, 80), (0, 0)), fade_out=14),
        node('Dust', 'smokering', blend=BLEND, bill=ROTATED, count=2, every=(1, 2), life=(70, 90), rot=(-180, 180), size=((8, 10), (30, 36)), size_speed=30,
             c0=((95, 105), (80, 90), (70, 80), (170, 190)), c1=((60, 70), (55, 62), (50, 58), (0, 0)), fade_out=50),
        node('Debris', 'debris', blend=BLEND, bill=ROTATED, count=10, every=(0, 1), life=(60, 90), vel=((-0.35, 0.35), (0.2, 0.5), (-0.35, 0.35)), acc=((0, 0), (-0.012, -0.008), (0, 0)),
             size=((2, 3), (1.5, 2.5)), rot=(-180, 180), spin=(-6, 6), c0=DEBRIS, c1=DEBRIS[:3] + ((0, 0),), fade_out=20),
        node('Debris2', 'debris2', blend=BLEND, bill=ROTATED, count=8, every=(0, 1), life=(60, 90), vel=((-0.3, 0.3), (0.25, 0.55), (-0.3, 0.3)), acc=((0, 0), (-0.012, -0.008), (0, 0)),
             size=((2, 3), (1.5, 2.5)), rot=(-180, 180), spin=(-6, 6), c0=DEBRIS, c1=DEBRIS[:3] + ((0, 0),), fade_out=20),
        node('Embers', 'dot', count=50, every=(0, 1), life=(50, 100), vel=((-0.45, 0.45), (0.15, 0.6), (-0.45, 0.45)), acc=((0, 0), (-0.011, -0.007), (0, 0)),
             size=((0.6, 0.9), (0.15, 0.3)), c0=((255, 255), (225, 245), (150, 190), (255, 255)), c1=EMBER, fade_out=25),
        node('Cloud', 'blastsmoke', blend=BLEND, bill=ROTATED, count=4, every=(3, 5), life=(150, 200), delay=10, pos=((-3, 3), (2, 5), (-3, 3)), vel=((-0.02, 0.02), (0.07, 0.11), (-0.02, 0.02)),
             size=((12, 15), (24, 30)), size_speed=-25, rot=(-180, 180), spin=(-0.15, 0.15), c0=((200, 220), (150, 170), (130, 150), (240, 250)), c1=((70, 80), (64, 72), (60, 68), (0, 0)), fade_out=90),
    ], 220, False),
    # embers and ash around the camera (the game keeps it on the camera): glowing dots rising on the heat, grey flakes drifting down
    'city_embers': project([
        node('Embers', 'dot', every=(2, 3), life=(140, 220), pos=((-22, 22), (-2, 12), (-22, 22)), vel=((0.01, 0.03), (0.004, 0.02), (-0.01, 0.01)),
             size=((0.16, 0.26), (0.06, 0.12)), c0=((255, 255), (150, 210), (40, 90), (255, 255)), c1=EMBER, fade_in=20, fade_out=60),
        node('Ash', 'debris2', blend=BLEND, bill=ROTATED, every=(3, 5), life=(220, 300), pos=((-22, 22), (2, 16), (-22, 22)), vel=((0.008, 0.02), (-0.025, -0.012), (-0.008, 0.008)),
             size=((0.25, 0.4), (0.25, 0.4)), rot=(-180, 180), spin=(-3, 3), c0=((120, 135), (110, 120), (100, 110), (200, 230)), c1=((90, 100), (85, 95), (80, 90), (0, 0)), fade_in=30, fade_out=60),
    ], 300),
}

if __name__ == '__main__':
    os.makedirs(SRC, exist_ok=True)
    for name, xml in FX.items():
        p = os.path.join(SRC, name + '.efkproj'); open(p, 'w', encoding='utf-8').write(xml)
        r = subprocess.run([EXE, '-cui', '-in', p, '-e', os.path.join(OUT, name + '.efk')], capture_output=True, text=True)
        out = os.path.join(OUT, name + '.efk')
        print(name, 'ok' if os.path.exists(out) else 'FAILED', os.path.getsize(out) if os.path.exists(out) else '', r.stderr.strip()[:200])

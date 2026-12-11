# Work 페이지용 웹 이미지 생성기 — 원본(imgs/pf04~pf07)은 그대로 두고 imgs/web/ 아래에 WebP 를 만든다.
#
# 사용법 (Pillow 필요: python3 -m pip install Pillow)
#   python3 tools/build_web_images.py
#
# 만드는 것
#   imgs/web/pf04/web-design-01.webp …   이전 디자인 포트폴리오(1920×16912 PNG)를 세로 1200px 조각으로 나눈 것
#   imgs/web/pf05|pf07/<영문 폴더>/N.webp 썸네일(1번)과 상세 이미지(2~40번, png 우선 · 없으면 gif → 움직이는 WebP)
#   imgs/web/pf05|pf07/<영문 폴더>/preview/N.webp  움직이는 이미지의 호버 미리보기용 축소본(움직임 유지)
#   imgs/web/pf05|pf07/<영문 폴더>/preview/N-poster.webp  그 첫 프레임 — 축소본을 받는 동안 먼저 보여 줌
#   imgs/web/pf06/<영문 폴더>/…           Website 카드용 card.webp(가로 1200px)와 모달용 원본 크기 WebP
#   scripts/work-images.js                위 파일 목록과 가로·세로 크기 (scripts/work.js 가 읽음)
#
# 새 작업물을 추가하면 아래 FOLDERS 에 '원본 폴더명: 영문 폴더명'을 넣고 다시 실행한다.
# 웹용 경로를 영문으로 두는 이유: 한글 폴더명은 macOS 에서 NFD 로 기록돼 GitHub Pages 에서 NFC 주소와 달라질 수 있음
import json
import os
import shutil
import sys
import unicodedata

from PIL import Image, ImageSequence

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'imgs', 'web')

PNG_QUALITY = 90        # 상세페이지의 작은 글자가 뭉개지지 않는 값
GIF_QUALITY = 90
DETAIL_FIRST, DETAIL_LAST = 2, 40   # scripts/work.js 의 detailFirst · detailLast 와 같은 범위
PDF_TILE_H = 1200       # 첫 조각이 모달 첫 화면을 채우는 높이
WEB_CARD_W = 1200       # Website 카드 표시 너비(약 600px)의 2배
PREVIEW_W = 600         # 썸네일 호버 미리보기(약 290px 표시)의 2배 — 움직이는 이미지만 따로 만듦
PREVIEW_QUALITY = 80

FOLDERS = {
    'pf05': {
        '매일 쓰는 여성청결제': 'gynocure-daily-cleanser',
        '인텐시브 B3 미백크림': 'gynocure-intensive-b3-cream',
        '백합 Y존 이너퍼퓸 미스트': 'gynocure-lily-inner-perfume-mist',
        '베어 필오프 마스크': 'yyylab-bare-peel-off-mask',
        '카르노신 에이알비 에이지디파잉 스피큘 세럼': 'yyylab-carnosine-spicule-serum',
        '더블업 화이트 톤업토닝': 'goldencliff-double-up-toning',
        '카밍 클리어 바디미스트': 'gynocure-calming-clear-body-mist',
        '더미스트 프로': 'yyylab-the-mist-pro',
        '톡스튠': 'bodyfine-toxtune',
        '구원컷': 'kamee-guwoncut',
        '루즈텐': 'lose10-loseten',
    },
    'pf07': {
        'GYNOCURE· 블랙 프라이데이': 'gynocure-black-friday',
        'YYYLAB · 블랙 프라이데이': 'yyylab-black-friday',
        'GYNOCURE· 여름 블랙 프라이데이': 'gynocure-summer-black-friday',
        'GYNOCURE· 한가위 프로모션': 'gynocure-chuseok',
        'GYNOCURE· 상반기 결산 프로모션': 'gynocure-first-half',
        'GYNOCURE· 멤버쉽 프로모션': 'gynocure-membership',
        'GYNOCURE· 임신 준비 응원 프로모션': 'gynocure-pregnancy-prep',
        'GYNOCURE· 체험단 프로모션': 'gynocure-reviewers',
        'BODYFINE · 100원 딜': 'bodyfine-100won-deal',
    },
    'pf06': {
        '자사몰 트리플와이랩': 'yyylab-store',
        '자사몰 지노큐어': 'gynocure-store',
        '아마존 트리플와이랩': 'amazon-yyylab',
        '아마존 바디파인': 'amazon-bodyfine',
        '쇼피파이 지노큐어': 'shopify-gynocure',
    },
}


def nfc(s):
    return unicodedata.normalize('NFC', s)


def find_dir(parent, name):
    """NFC/NFD 어느 쪽으로 저장돼 있어도 실제 폴더 경로를 찾는다."""
    for entry in os.listdir(parent):
        if nfc(entry) == nfc(name):
            return os.path.join(parent, entry)
    raise SystemExit('원본 폴더 없음: ' + os.path.join(parent, name))


def fresh(src, dst):
    return os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src)


def save_still(im, dst, quality=PNG_QUALITY):
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGBA')
    if im.mode == 'RGBA' and im.getchannel('A').getextrema()[0] == 255:
        im = im.convert('RGB')  # 투명한 곳이 없으면 알파 채널을 버려 용량을 줄임
    im.save(dst, 'WEBP', quality=quality, method=6)


def save_anim(src, dst, width=None, quality=GIF_QUALITY):
    im = Image.open(src)
    frames, durations = [], []
    for frame in ImageSequence.Iterator(im):
        f = frame.convert('RGBA')
        if width and f.width > width:
            f = f.resize((width, round(f.height * width / f.width)), Image.LANCZOS)
        frames.append(f)
        durations.append(frame.info.get('duration', im.info.get('duration', 100)) or 100)
    frames[0].save(dst, 'WEBP', save_all=True, append_images=frames[1:], duration=durations,
                   loop=im.info.get('loop', 0), quality=quality, method=4, allow_mixed=True)


def preview_anim(src, dst_dir, num):
    """움직이는 이미지면 미리보기용 축소본을 만들고 그 파일명을, 아니면 None 을 돌려준다."""
    with Image.open(src) as im:
        if getattr(im, 'n_frames', 1) < 2:
            return None
    dst = os.path.join(dst_dir, 'preview', '{}.webp'.format(num))
    poster = os.path.join(dst_dir, 'preview', '{}-poster.webp'.format(num))
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if not fresh(src, dst):
        save_anim(src, dst, PREVIEW_W, PREVIEW_QUALITY)
        print('  ', os.path.relpath(dst, ROOT), '(미리보기)', round(os.path.getsize(dst) / 1e6, 2), 'MB')
    if not fresh(src, poster):
        with Image.open(src) as im:
            first = im.convert('RGBA')
            first = first.resize((PREVIEW_W, round(first.height * PREVIEW_W / first.width)), Image.LANCZOS)
            save_still(first, poster, PREVIEW_QUALITY)
    return ['preview/{}.webp'.format(num), 'preview/{}-poster.webp'.format(num)]


def convert(src, dst):
    """src 를 dst(.webp)로 변환하고 (파일명, 가로, 세로)를 돌려준다.
    움직이는 GIF 가 WebP 로 바꿔도 줄지 않으면 원본 GIF 를 그대로 복사해 쓴다."""
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    gif_copy = os.path.splitext(dst)[0] + '.gif'
    if fresh(src, gif_copy):
        dst = gif_copy
    elif not fresh(src, dst):
        im = Image.open(src)
        if getattr(im, 'n_frames', 1) > 1:
            save_anim(src, dst)
            if os.path.getsize(dst) >= os.path.getsize(src):
                os.remove(dst)
                shutil.copyfile(src, gif_copy)
                dst = gif_copy
        else:
            save_still(im, dst)
        print('  ', os.path.relpath(dst, ROOT), round(os.path.getsize(src) / 1e6, 2), '→',
              round(os.path.getsize(dst) / 1e6, 2), 'MB')
    with Image.open(dst) as out:
        return [os.path.basename(dst)] + list(out.size)


def build_detail(group, manifest):
    src_root = os.path.join(ROOT, 'imgs', group)
    for ko, slug in FOLDERS[group].items():
        src_dir = find_dir(src_root, ko)
        rel = 'imgs/web/{}/{}'.format(group, slug)
        dst_dir = os.path.join(ROOT, rel)
        names = {nfc(n): n for n in os.listdir(src_dir)}
        thumb = convert(os.path.join(src_dir, names['1.png']), os.path.join(dst_dir, '1.webp'))
        files = []
        for num in range(DETAIL_FIRST, DETAIL_LAST + 1):
            for ext in ('png', 'gif'):  # scripts/work.js 와 같은 우선순위
                name = '{}.{}'.format(num, ext)
                if name in names:
                    src = os.path.join(src_dir, names[name])
                    entry = convert(src, os.path.join(dst_dir, '{}.webp'.format(num)))
                    preview = preview_anim(src, dst_dir, num)
                    if preview:
                        entry += preview  # [파일명, 가로, 세로, 미리보기 축소본, 그 첫 프레임]
                    files.append(entry)
                    break
        manifest['folders'][rel] = {'thumb': thumb, 'files': files}


def build_web(manifest):
    src_root = os.path.join(ROOT, 'imgs', 'pf06')
    for ko, slug in FOLDERS['pf06'].items():
        src_dir = find_dir(src_root, ko)
        rel = 'imgs/web/pf06/{}'.format(slug)
        dst_dir = os.path.join(ROOT, rel)
        os.makedirs(dst_dir, exist_ok=True)
        for name in sorted(os.listdir(src_dir)):
            if not name.lower().endswith('.png'):
                continue
            base = os.path.splitext(name)[0]
            out_name, w, h = convert(os.path.join(src_dir, name), os.path.join(dst_dir, base + '.webp'))
            manifest['sizes'][rel + '/' + out_name] = [w, h]
            if base == 'Main_page':
                card = os.path.join(dst_dir, 'card.webp')
                if not fresh(os.path.join(src_dir, name), card):
                    with Image.open(os.path.join(src_dir, name)) as im:
                        ratio = WEB_CARD_W / im.width
                        save_still(im.resize((WEB_CARD_W, round(im.height * ratio)), Image.LANCZOS), card, 85)
                with Image.open(card) as c:
                    manifest['sizes'][rel + '/card.webp'] = list(c.size)


def build_pdf(manifest):
    src = os.path.join(ROOT, 'imgs', 'pf04', 'web design.png')
    dst_dir = os.path.join(OUT, 'pf04')
    os.makedirs(dst_dir, exist_ok=True)
    tiles = []
    with Image.open(src) as im:
        im.load()
        for i, top in enumerate(range(0, im.height, PDF_TILE_H)):
            name = 'web-design-{:02d}.webp'.format(i + 1)
            dst = os.path.join(dst_dir, name)
            box = (0, top, im.width, min(top + PDF_TILE_H, im.height))
            if not fresh(src, dst):
                save_still(im.crop(box), dst)
            tiles.append(['imgs/web/pf04/' + name, im.width, box[3] - box[1]])
    manifest['pdf'] = tiles


def main():
    manifest = {'folders': {}, 'sizes': {}, 'pdf': []}
    for group in ('pf05', 'pf07'):
        print(group)
        build_detail(group, manifest)
    print('pf06')
    build_web(manifest)
    print('pf04')
    build_pdf(manifest)
    js = ('// tools/build_web_images.py 가 만든 파일 — 직접 고치지 말고 스크립트를 다시 실행할 것\n'
          'var workImages = ' + json.dumps(manifest, ensure_ascii=False, separators=(',', ':')) + ';\n')
    with open(os.path.join(ROOT, 'scripts', 'work-images.js'), 'w', encoding='utf-8') as f:
        f.write(js)
    print('scripts/work-images.js 작성')


if __name__ == '__main__':
    sys.exit(main())

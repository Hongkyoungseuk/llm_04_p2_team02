"""새 지원 후보를 찾아 팀 표(list.csv)와 같은 칸으로 저장합니다. 파이썬만 있으면 됩니다.

  python3 collect.py --list 팀저장소/data/list.csv --source 팀저장소/mvp/v0.2/app/web/data/benefits.json [--check 5]
"""
import argparse, csv, json, re, urllib.request

def key(name):
    """이름 비교용: 띄어쓰기, 기호, 괄호 속 글, 연도를 뺍니다."""
    return re.sub(r'\([^)]*\)|20\d\d년?|[^가-힣A-Za-z0-9]', '', name)

def age(item):
    lo, hi = item.get('min'), item.get('max')
    if lo is not None and hi is not None: return f'{lo}~{hi}세'
    if lo is not None: return f'{lo}세 이상'
    if hi is not None: return f'{hi}세 이하'
    return '원자료에 없음'

def check(item):
    """공식 페이지를 한 번 열어 이름이 있는지 봅니다. 막히면 우회하지 않고 사람에게 넘깁니다."""
    try:
        req = urllib.request.Request(item['url'], headers={'User-Agent': 'Mozilla/5.0 (compatible; weekly-check)'})
        page = urllib.request.urlopen(req, timeout=15).read().decode('utf-8', 'replace')
    except Exception:
        return '확인 필요: 페이지를 열지 못함'
    return '페이지에 이름 있음(금액·날짜는 미확인)' if key(item['name']) in key(page) else '확인 필요: 페이지에서 이름을 못 찾음'

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--list', required=True)
    p.add_argument('--source', required=True)
    p.add_argument('--out', default='output/candidates.csv')
    p.add_argument('--all', action='store_true', help='전국 지원까지 넣기 (기본은 광주만)')
    p.add_argument('--check', type=int, default=0, help='앞에서 몇 건의 공식 페이지를 열어 볼지')
    a = p.parse_args()

    with open(a.list, encoding='utf-8-sig', newline='') as f:
        reader = csv.DictReader(f)
        head, rows = reader.fieldnames, list(reader)
    with open(a.source, encoding='utf-8') as f:
        source = json.load(f)
    have = [key(r['지원']) for r in rows]
    number = max(int(r['번호']) for r in rows)

    out, same = [], 0
    for item in source['items']:
        if not a.all and item.get('local') != 1: continue
        k = key(item['name'])
        if any(k == h or (min(len(k), len(h)) >= 6 and (k in h or h in k)) for h in have):
            same += 1
            continue
        number += 1
        result = check(item) if len(out) < a.check else '아직 안 열어 봄'
        row = dict.fromkeys(head, '원자료에 없음')
        row.update({
            '번호': number, '시기': '정하지 않음', '분야': '혜택', '세부 분야': '없음',
            '지원': item['name'], '운영': '구' if item.get('gu') else '시' if item.get('local') else '정부',
            '지역': item.get('gu') or ('5개 구' if item.get('local') else '전국'),
            '나이': age(item), '그 밖의 조건': item.get('for') or '원자료에 없음',
            '받는 것': item.get('get') or '원자료에 없음', '신청 시기': item.get('when') or '원자료에 없음',
            '상태': '확인 필요', '확인 수준': '공식',
            '공고 확인': f"미확인. {source['updatedAt']} 보조금24 자료. 자동 점검: {result}",
            '함께 받을 수 없는 번호': '', '공고 문장': '', '링크': item['url'],
        })
        out.append({'승인': '', **row})

    with open(a.out, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, ['승인', *head])
        w.writeheader()
        w.writerows(out)
    print(f"자료 날짜 {source['updatedAt']}: 새 후보 {len(out)}건, 팀 표와 겹침 {same}건 → {a.out}")

main()

"""후보 파일에서 '승인' 칸에 O를 적은 줄만 팀 표 끝에 더합니다.

  python3 approve.py --list 팀저장소/data/list.csv --candidates output/candidates.csv
"""
import argparse, csv, io

p = argparse.ArgumentParser()
p.add_argument('--list', required=True)
p.add_argument('--candidates', default='output/candidates.csv')
a = p.parse_args()

with open(a.list, 'rb') as f:
    raw = f.read()
rows = list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'), newline='')))
head = list(rows[0])
number = max(int(r['번호']) for r in rows)
names, links = {r['지원'] for r in rows}, {r['링크'] for r in rows}
with open(a.candidates, encoding='utf-8-sig', newline='') as f:
    picked = [r for r in csv.DictReader(f) if r['승인'].strip().upper() == 'O']
picked = [r for r in picked if not (r['지원'] in names and r['링크'] in links)]

newline = '\r\n' if b'\r\n' in raw else '\n'
with open(a.list, 'a', encoding='utf-8', newline='') as f:
    if raw and not raw.endswith(b'\n'): f.write(newline)
    w = csv.DictWriter(f, head, extrasaction='ignore', lineterminator=newline)
    for r in picked:
        number += 1
        w.writerow({**r, '번호': number})
print(f'{len(picked)}건을 {a.list} 끝에 더했습니다.')

# 광클 새 지원 자동 수집 (1단계)

`python3 auto.py --team <팀 저장소 폴더>` 한 번으로 새 후보를 받아 `결과/candidates.csv`에 씁니다. 팀 저장소는 읽기만 합니다.

- 필요한 것: 공공데이터포털 "대한민국 공공서비스(혜택) 정보" 인증키. https://www.data.go.kr/data/15113968/openapi.do
- 키 넣는 곳: 클라우드 환경 설정 → Network secrets. 허용 주소 `api.odcloud.kr`, 머리글 `Authorization`, Prefix `Infuser`
- 한계: 값은 보조금24 자료이고 공고 원문 대조가 아닙니다. 중복 표시는 이름이 다르면 놓칩니다(12/31 시험: 손으로 찾은 12건 중 6건).
- 실제 키로는 아직 돌려 보지 않았습니다(가짜 응답으로만 시험).

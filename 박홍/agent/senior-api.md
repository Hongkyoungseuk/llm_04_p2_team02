# 노인복지 자료를 얻을 수 있는 API 조사

- 조사일: 2026-12-28
- 담당: 박홍 (노인복지 분야)
- 수집자: Claude (AI). 팀원 확인 전입니다.
- 이어지는 문서: [senior-agent.md](senior-agent.md) (설계)
- 앞선 조사: [research.md](research.md), [노인복지_지원.csv](노인복지_지원.csv) (지원 43건)
- **인증키가 없어 API를 실제로 호출하지는 못했습니다.** 공식 설명 페이지를 읽고, API의 원본 누리집(정부24, 복지로)에서 43건을 하나씩 찾아봤습니다.

## 1. 결론

1. **우리 43건 중 35건은 정부24나 복지로에 있습니다.** 두 누리집의 자료를 주는 API가 있어서, API로도 받을 수 있을 것으로 봅니다.
2. **두 API면 됩니다.** 정부24 API(33건)를 먼저 쓰고, 복지로의 지자체 API로 빈 곳을 채웁니다.
3. **"몇 년을 살아야 하는지"는 따로 나오지 않습니다.** 지원대상 문장 안에 글로만 적혀 있어서, 사람이 읽거나 AI가 뽑은 뒤 사람이 확인해야 합니다.
4. **광주와 옛 전남이 섞여 나옵니다.** 시 지원은 문의 전화가 062인지 061인지 꼭 봐야 합니다.
5. 12월 30일 시연은 지금 있는 표로 하고, API는 **"내용이 바뀌었는지 확인하는 일"**에 쓰는 것을 제안합니다.

## 2. 신청할 API

| 순서 | API | 43건 중 | 하루 한도 | 신청 | 우리 팀 상태 |
| --- | --- | --- | --- | --- | --- |
| 1 | [행정안전부 공공서비스(혜택) 정보](https://www.data.go.kr/data/15113968/openapi.do) (정부24) | **33건** | 10,000번 | 자동승인, 무료 | **안시현 님이 승인받아 호출해 봄** |
| 2 | [한국사회보장정보원 지자체복지서비스](https://www.data.go.kr/data/15108347/openapi.do) (복지로) | **14건** (이 중 2건은 정부24에 없음) | 1,000번 | 자동승인, 무료 | 신청한 사람 없음 |
| 3 (예비) | [한국사회보장정보원 중앙부처복지서비스](https://www.data.go.kr/data/15090532/openapi.do) (복지로) | 13건 (모두 정부24에도 있음) | **100번** | 자동승인, 무료 | 신청한 사람 없음 |

- 한도는 개발용 계정 기준입니다.
- 3번은 노년 지원이 130건인데 하루 100번이라, 상세 내용을 모두 받는 데 이틀이 걸립니다. 지금은 신청하지 않아도 됩니다.
- "신청한 사람 없음"은 팀 저장소에 적힌 내용 기준입니다.

### 주는 내용

| 필요한 것 | 1. 정부24 | 2. 복지로 지자체 |
| --- | --- | --- |
| 지원대상, 내용, 신청방법 | 있음 | 있음 |
| 신청기한 | 있음 | 시행 시작일과 종료일 |
| **나이** | **숫자로 있음** (시작 나이, 끝 나이) | 결과에는 글로만. 찾을 때 나이를 넣을 수 있음 |
| 소득 | 중위소득 5구간 | 글로만 있음 |
| 보훈, 장애, 질환, 1인 가구 | 표시 칸이 있음 | 가구상황 이름 (보훈, 장애, 저소득 등) |
| **살아야 하는 기간** | **칸이 없음** ("신규전입" 표시만 있음) | **칸이 없음** |
| 장기요양 등급, 기초연금 수급 | 칸이 없음 | 칸이 없음 |
| 마지막으로 고친 날 | 있음 | 있음 |
| 시·구로 찾기 | **안 됨.** 전체를 받아 기관 이름으로 골라야 함 | **됨** (시도명, 시군구명) |
| 형식 | JSON, XML | XML만 |

## 3. 부르는 주소

`인증키` 자리에 본인 키를 넣습니다. 키는 깃허브, 채팅, 화면 코드에 넣지 않습니다.

**1번 정부24**

```text
목록      https://api.odcloud.kr/api/gov24/v3/serviceList?page=1&perPage=100&serviceKey=인증키
상세      https://api.odcloud.kr/api/gov24/v3/serviceDetail?page=1&perPage=100&serviceKey=인증키
지원조건  https://api.odcloud.kr/api/gov24/v3/supportConditions?page=1&perPage=100&serviceKey=인증키
```

- 이름으로 찾기: `cond[서비스명::LIKE]=기초연금`
- 며칠 뒤 바뀐 것만 찾기: `cond[수정일시::GTE]=날짜` (날짜 쓰는 법은 호출해서 확인)
- 나이는 지원조건의 `JA0110`(시작), `JA0111`(끝)입니다. 보훈은 `JA0329`, 질환은 `JA0330`, 1인 가구는 `JA0404`입니다.
- 우리 표의 주소에 있는 `svcSeq` 번호가 API의 상세조회 주소에도 들어 있어, 그 번호로 43건과 맞출 수 있습니다. (안시현 님의 호출 결과에서 확인)

**2번 복지로 지자체**

```text
목록  https://apis.data.go.kr/B554287/LocalGovernmentWelfareInformations/LcgvWelfarelist?serviceKey=인증키&ctpvNm=전남광주통합특별시&sggNm=남구&age=65&numOfRows=100
상세  https://apis.data.go.kr/B554287/LocalGovernmentWelfareInformations/LcgvWelfaredetailed?serviceKey=인증키&servId=WLF00001614
```

- 시 이름은 복지로 화면에서 쓰는 이름입니다. API에서도 새 이름을 쓰는지는 첫 호출 때 확인해야 합니다.
- "노년"만 고르는 코드는 공식 페이지에 붙은 코드표에 있습니다. 파일을 내려받지 않아 아직 보지 못했습니다.
- 복지로 화면에서 광주와 노년으로 찾으면 지자체 지원이 **158건**이고, 그중 시와 5개 구 것은 **30건**입니다. 나머지 128건은 옛 전남 시·군 것입니다.

## 4. 43건이 어디에 있나

정부24 33건, 복지로 27건, 둘 중 한 곳이라도 있는 것 35건, 둘 다 없는 것 8건입니다.

| 번호 | 지원 | 지역 | 정부24 | 복지로 | 메모 |
| --- | --- | --- | --- | --- | --- |
| 노01 | 기초연금 | 전국 | [72548](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=72548) | [WLF00001164](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001164&wlfareInfoReldBztpCd=01) |  |
| 노02 | 휴대전화 요금 감면 (기초연금 수급자) | 전국 | [2110213](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2110213) | [WLF00003257](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00003257&wlfareInfoReldBztpCd=01) |  |
| 노03 | 저소득 세대 건강보험료 지원 | 5개 구 | [1001488](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=1001488) | [WLF00003807](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00003807&wlfareInfoReldBztpCd=02) |  |
| 노04 | 난방연료 바우처 (연탄, 등유) | 5개 구 | [1001711](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=1001711) | 없음 | 복지로에는 나라의 연탄쿠폰만 있음 |
| 노05 | 국민연금 노후긴급자금 (빌리는 돈) | 전국 | [760851](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=760851) | [WLF00003241](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00003241&wlfareInfoReldBztpCd=01) |  |
| 노06 | 주택연금 (집을 담보로 받는 연금) | 전국 | [999081](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=999081) | [WLF00001108](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001108&wlfareInfoReldBztpCd=01) |  |
| 노07 | 광주다움 통합돌봄 | 5개 구 | [2110167](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2110167) | [WLF00005102](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00005102&wlfareInfoReldBztpCd=02) |  |
| 노08 | 의료·요양 통합돌봄 | 전국 | 없음 | 없음 | 둘 다 없음. 보건복지부 누리집에서 확인 |
| 노09 | 노인맞춤돌봄서비스 | 전국 | [757126](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=757126) | [WLF00003191](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00003191&wlfareInfoReldBztpCd=01) |  |
| 노10 | 노인장기요양보험 | 전국 | [999256](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=999256) | [WLF00001170](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001170&wlfareInfoReldBztpCd=01) | 복지로에는 급여별로 여러 건으로 나뉨 |
| 노11 | 응급안전안심서비스 | 전국 | [16171](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=16171) | [WLF00001093](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001093&wlfareInfoReldBztpCd=01) |  |
| 노12 | 어르신 무료 급식·식사 배달 | 5개 구 | [1005978](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=1005978) | [WLF00001426](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001426&wlfareInfoReldBztpCd=02) |  |
| 노13 | 서구 천원국시 | 서구 | 없음 | 없음 | 둘 다 없음. 서구청 누리집에서 확인 |
| 노14 | 광산구 천원한끼 식당 | 광산구 | [2130717](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2130717) | 없음 |  |
| 노15 | 치매 검진 | 전국 | [2157716](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2157716) | [WLF00005004](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00005004&wlfareInfoReldBztpCd=01) |  |
| 노16 | 치매 치료비 지원 | 5개 구 | [2170957](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2170957) | [WLF00006024](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00006024&wlfareInfoReldBztpCd=02) |  |
| 노17 | 독감 예방접종 | 전국 | [749131](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=749131) | [WLF00003213](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00003213&wlfareInfoReldBztpCd=01) |  |
| 노18 | 폐렴구균 예방접종 | 전국 | [746536](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=746536) | [WLF00003242](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00003242&wlfareInfoReldBztpCd=01) |  |
| 노19 | 대상포진 예방접종 | 5개 구 | 없음 | 없음 | 정부24에 있는 것은 **옛 전남 22개 시·군용** (문의 061) |
| 노20 | 무릎 인공관절 수술비 | 전국 | [701257](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=701257) | [WLF00001179](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001179&wlfareInfoReldBztpCd=01) |  |
| 노21 | 눈 검진·백내장 등 수술비 | 전국 | [2156718](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2156718) | [WLF00001115](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001115&wlfareInfoReldBztpCd=01) |  |
| 노22 | 틀니·임플란트 건강보험 | 전국 | 없음 | 없음 | 의료급여를 받는 사람용만 있음. 건강보험용은 없음 |
| 노23 | 보건소 방문 건강관리 | 전국 | [999137](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=999137) | 없음 | 복지로에는 통합건강증진사업이라는 큰 이름만 있음 |
| 노24 | 어르신교통카드 (지하철 무료) | 5개 구 | [2105839](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2105839) | 없음 |  |
| 노25 | 버스비 환급 (광주 G-패스) | 5개 구 | [2152924](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2152924) | [WLF00006162](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00006162&wlfareInfoReldBztpCd=02) |  |
| 노26 | 서구 천원택시 (병원 갈 때) | 서구 | [2173718](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2173718) | 없음 |  |
| 노27 | 남구 천원택시 (병원 갈 때) | 남구 | 없음 | [WLF00006639](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00006639&wlfareInfoReldBztpCd=02) | **복지로에서 공식 안내를 새로 찾음** (7번) |
| 노28 | 광산구 천원택시 (농촌 마을) | 광산구 | 없음 | 없음 | 둘 다 없음. 기사로만 확인 |
| 노29 | 기차 경로 할인 | 전국 | [2000946](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2000946) | 없음 |  |
| 노30 | 노인 일자리 | 전국 | [577852](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=577852) | [WLF00001155](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001155&wlfareInfoReldBztpCd=01) |  |
| 노31 | 빛고을노인건강타운 | 5개 구 | 없음 | 없음 | 시설이라 없음. 노인복지관 파일에 있음 |
| 노32 | 효령노인복지타운 | 5개 구 | 없음 | 없음 | 시설이라 없음. 노인복지관 파일에 있음 |
| 노33 | 노인복지관 | 5개 구 | 없음 | 없음 | 시설이라 없음. 노인복지관 파일에 있음 |
| 노34 | 광산구 체육센터 요금 감면 | 광산구 | [2000130](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2000130) | 없음 |  |
| 노35 | 서구 효드림수당 | 서구 | [1001568](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=1001568) | [WLF00004550](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00004550&wlfareInfoReldBztpCd=02) |  |
| 노36 | 남구 장수효도수당 | 남구 | [1006214](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=1006214) | [WLF00001614](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001614&wlfareInfoReldBztpCd=02) | 복지로에는 노37과 한 건으로 묶여 있음 |
| 노37 | 남구 장수축하금 (100세, 110세) | 남구 | [1005003](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=1005003) | [WLF00001614](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001614&wlfareInfoReldBztpCd=02) | 복지로에는 노36과 한 건으로 묶여 있음 |
| 노38 | 북구 100세 축하 선물 | 북구 | 없음 | [WLF00005927](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00005927&wlfareInfoReldBztpCd=02) | **복지로에서 공식 안내를 새로 찾음** (7번) |
| 노39 | 광산구 100세 축하 물품 | 광산구 | [2187418](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=2187418) | [WLF00005560](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00005560&wlfareInfoReldBztpCd=02) |  |
| 노40 | 참전유공자 명예수당 | 5개 구 | [1001451](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=1001451) | [WLF00001597](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001597&wlfareInfoReldBztpCd=02) | 복지로에는 노41과 한 건으로 묶여 있음 |
| 노41 | 보훈 명예수당 | 5개 구 | [1001709](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=1001709) | [WLF00001597](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001597&wlfareInfoReldBztpCd=02) | 복지로에는 노40과 한 건으로 묶여 있음 |
| 노42 | 성인용 보행기 구입비 | 광주 적용 확인 필요 | [1002996](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=1002996) | [WLF00002309](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00002309&wlfareInfoReldBztpCd=02) | 문의 061, 근거가 전라남도 조례임. 광주는 아닐 가능성이 큼 |
| 노43 | 혼자 사는 어르신 말벗 (어르신지킴이단) | 광주 적용 확인 필요 | [1004438](https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?bnefType=tot&svcSeq=1004438) | 없음 | 문의 061. 광주는 아닐 가능성이 큼 |

"없음"은 이름으로 검색해서 나오지 않았다는 뜻입니다. 다른 이름으로 올라 있을 수도 있습니다.

## 5. 시설과 일자리 자료

지원 제도가 아니라 **"어디로 가면 되나"**에 답할 때 씁니다.

| 자료 | 쓸 곳 | 광주 5개 구가 있나 | 쓰는 방법 |
| --- | --- | --- | --- |
| [전국치매센터 표준데이터](https://www.data.go.kr/data/15021138/standard.do) | 치매안심센터 주소, 전화 | **5개 구 모두** (2026년 9~12월 등록) | API, 하루 10,000번 |
| [전국무료급식소 표준데이터](https://www.data.go.kr/data/15013107/standard.do) | 급식 장소, 요일, 대상 | 4개 구 (**동구 없음**). 서구는 7곳 | API, 하루 10,000번 |
| [전국마을회관·경로당 표준데이터](https://www.data.go.kr/data/15114136/standard.do) | 가까운 경로당 | 4개 구 (**동구 없음**) | API, 하루 10,000번 |
| [노인복지관 운영현황](https://www.data.go.kr/data/3041908/fileData.do) | 노인복지관, 건강타운, 효령타운 | 시와 구 합쳐 10곳 (2025년 11월) | 파일. 노31, 노32, 노33에 씀 |
| [노인일자리 수행기관 현황](https://www.data.go.kr/data/15002110/fileData.do) | 시니어클럽 등 일자리 기관 연락처 | 광주 (2025년 6월) | 파일 |
| [장기요양기관 검색](https://www.data.go.kr/data/15059029/openapi.do), [시설별 상세](https://www.data.go.kr/data/15058856/openapi.do) | 요양원, 방문요양 기관, 정원과 현원 | 전국. 광주의 새 지역 코드는 확인 필요 | API, 하루 10,000번 |
| [노인 구인정보](https://www.data.go.kr/data/15015153/openapi.do) | 민간 일자리 공고 | 전국. 광주 건수 확인 못 함 | API, 하루 10,000번 |

### 예비이거나 쓰지 않을 것

| 자료 | 판단 |
| --- | --- |
| [사회복지시설정보서비스](https://www.data.go.kr/data/15001848/openapi.do) | 예비. 시설 전체를 구별로 찾을 수 있음 |
| [응급안전안심 운영기관](https://www.data.go.kr/data/15098764/openapi.do) | 예비. **심의를 거쳐 승인**하고 1년에 한 번 고침 |
| [법제처 자치법규(조례) API](https://open.law.go.kr/LSO/openApi/guideList.do) | 다음 단계. 살아야 하는 기간의 근거를 볼 수 있음. 따로 가입하고 **컴퓨터의 IP 주소와 도메인을 등록**해야 함 |
| [동구 경로당현황](https://www.data.go.kr/data/15106974/fileData.do) | 주의. **경로당 대표자 칸이 있음.** 쓴다면 그 칸을 빼고 저장 |
| [어르신 종합 복지시설](https://www.data.go.kr/data/15102882/openapi.do) | 쓰지 않기. 제공기관은 통합특별시지만 설명에 **전라남도 자료**라고 되어 있음 |

## 6. 꼭 조심할 것

1. **062와 061 보기.** 복지로에서 노년으로 찾은 "시" 지원 15건 중 문의가 062(광주)인 것은 8건, 061(옛 전남)인 것은 5건, 번호를 못 읽은 것은 2건이었습니다. 이름만 보면 구별이 안 됩니다.
2. **경기도 광주시 빼기.** "광주"로만 찾으면 경기도 광주시 자료가 함께 나옵니다. "전남광주통합특별시"로 찾아야 합니다.
3. **살아야 하는 기간은 문장에서 읽기.** 예: "현재 광산구에 3년 이상 계속하여 주민등록을 두고"(노39). 뽑은 값은 사람이 확인합니다.
4. **기간이 안 적혀 있어도 "조건 없음"은 아님.** 서로 다른 안내가 있을 수 있으니 "확인 필요"로 둡니다.
5. **사람 이름은 저장하지 않기.** 복지관장, 경로당 대표자, 시설 대표자 칸은 뺍니다.
6. **인증키는 저장소에 올리지 않기.** 팀 저장소는 누구나 볼 수 있습니다.

### API로 안 되는 것

- 둘 다 없는 8건 중 시설 3건(노31, 노32, 노33)은 파일로 채웁니다. 남은 5건(노08, 노13, 노19, 노22, 노28)은 누리집이나 전화로 확인해야 합니다. 이 중 노08, 노13, 노22는 누리집 화면을 자동으로 비교할 수 있습니다. ([누리집 조사](senior-web.md))
- 이사 뒤에도 돌봄이 이어지는지, 올해 예산이 남았는지는 전화로만 알 수 있습니다.
- 2027년 기준이 언제 들어오는지는 알 수 없습니다.

## 7. 조사하다 새로 찾은 것

### 우리 표에서 고친 것 (2026-12-29)

기사로만 확인했던 2건의 **공식 안내**를 복지로에서 찾아 [지원 43건 표](노인복지_지원.csv)에 반영했습니다.

| 번호 | 새로 확인한 내용 | 출처 |
| --- | --- | --- |
| 노27 남구 천원택시 | 65세 이상, 장기요양 1~5등급이나 인지지원등급, 또는 치매 검사 대상자. **한 달 2번(편도)**, 한 번에 광주 2만 원·화순전남대병원 3만 원까지, 본인 부담 1,000원. 동 주민센터 방문. 062-607-4061 | [복지로](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00006639&wlfareInfoReldBztpCd=02) (2026-07-23 수정) |
| 노38 북구 100세 축하 선물 | 북구에 1년 이상 산 만 100세. 50만 원 상당 물품. 동 행정복지센터 방문. **062-410-8401** | [복지로](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00005927&wlfareInfoReldBztpCd=02) (2026-12-04 수정) |

노39 광산구 100세 축하 물품은 기사로 알았던 "3년 이상 거주"를 공식 안내로 확인했고, 문의 번호(062-960-4153)와 물품 종류(안마기, 온수매트 중 1개)를 더했습니다. ([복지로](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00005560&wlfareInfoReldBztpCd=02))

### 표에 없던 지원 (넣을지 정해야 함)

| 지원 | 지역 | 내용 | 확인 |
| --- | --- | --- | --- |
| [효출동대](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00001257&wlfareInfoReldBztpCd=02) | 동구 | 혼자 사는 어르신 등의 작은 집수리, 무거운 짐 옮기기, 관공서 갈 때 차량. 기초생활수급자·차상위·기초연금 수급자. 062-232-4950 | 상세 읽음 |
| [안전지팡이 지원](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00006038&wlfareInfoReldBztpCd=02) | 서구 | 65세 이상 기초생활수급자·차상위 중 거동이 불편한 사람. 최대 6만 원. **결정 전에 산 것은 안 됨** | 상세 읽음 |
| [요실금 치료지원](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00006291&wlfareInfoReldBztpCd=01) | 전국 | 60세 이상 저소득 | 대상만 읽음 |
| [치매안심재산관리서비스 시범사업](https://www.bokjiro.go.kr/ssis-tbu/twataa/wlfareInfo/moveTWAT52011M.do?wlfareInfoId=WLF00006303&wlfareInfoReldBztpCd=01) | 전국 | 재산 관리가 위험한 치매 환자 등, 기초연금 수급권자. 1355 | 대상만 읽음 |
| 구별 치매검사비 추가 지원 | 서구, 남구, 북구, 광산구 | 나라의 치매 검진(노15)에 구가 더해 주는 것으로 보임 | 이름과 전화만 |
| 전기요금 할인, TV수신료 면제, 재난적의료비, 장기요양 본인부담금 감경, 가족요양비 | 전국 | 금융·혜택 분야와 겹칠 수 있음 | 이름만 |

## 8. 에이전트에 넣는 방법 (제안)

```text
[매일 한 번, 수집]  API 1번과 2번 호출 → 광주 것만 고르기 (062, 5개 구)
[비교]              고친 날짜가 우리 표의 확인일보다 늦으면 "바뀜"으로 표시
[사람]              바뀐 문장을 읽고 표를 고침. 살아야 하는 기간은 사람이 확인
[답변]              규칙이 표로 판정하고 AI는 설명만
```

- 이용자가 물을 때마다 API를 부르지 않습니다. 느리고, 사람이 확인하지 않은 내용이 나갈 수 있습니다.
- 팀이 정한 "판정은 규칙, 설명은 AI, 바뀐 내용은 사람이 승인"과 같습니다.
- 2번은 광주 노년 지원 30건의 상세를 매일 받아도 하루 40번 안쪽이라 한도(1,000번) 안입니다.

## 9. 할 일

- [ ] 박홍: 공공데이터포털에 로그인해 **2번(지자체복지서비스) 활용신청**
- [ ] 안시현 님께: 1번 호출 방법 받기. 키는 각자 신청하는 것이 안전함 (자동승인)
- [ ] 첫 호출 때 확인: 시 이름 표기, 광주 건수, 43건의 번호가 맞는지
- [ ] 팀에서 정하기: 표에 없던 지원을 넣을지, 전기요금 할인 같은 것은 어느 분야가 맡을지

## 10. 확인 수준

| 내용 | 어떻게 확인했나 |
| --- | --- |
| API의 항목, 한도, 승인 방식 | 공공데이터포털 공식 페이지를 읽음 |
| 인증키가 꼭 필요한지 | 키 없이 불러 봄. 정부24, 복지로 2종, 구인정보, 치매센터 모두 거절됨 |
| 43건이 있는지 | 정부24와 복지로 **누리집 화면**에서 검색. API 결과는 아님 |
| 정부24 자료가 API로 나오는지 | [정부24 안내 페이지](https://plus.gov.kr/portal/publicsrvcutlzopenapi/)에 오픈 API로 제공한다고 적혀 있음 |
| 표준데이터의 광주 자료 | 제공기관 목록에서 확인. 내용은 서구 급식소, 광산구·서구 치매안심센터만 봄 |
| 조례 API의 IP 등록 | 공식 예시 주소를 열었더니 등록하라는 안내가 나옴 |
| 파일 안의 내용 | 내려받지 않음. 설명 페이지의 칸 이름만 봄 |

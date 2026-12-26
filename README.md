# 📦 택배 검수왕 (Parcel Inspector)

벨트로 들어온 3D 상자를 직접 돌려 보며 진짜 파손과 멀쩡한 함정을 구별하고, 통과·재포장·반품 도장을 찍는 검수 게임입니다. 도장마다 60·80·95% 확신도를 걸고, 정산에서 "80%라고 한 것 중 실제로 맞은 비율"을 확인합니다. API 키 없이 끝까지 플레이할 수 있습니다.

**바로 플레이:** https://djai32521.github.io/Parcel_Inspector/
**데모 모드(AI 검수원 대결과 총평을 사전 준비된 예시로 체험):** https://djai32521.github.io/Parcel_Inspector/?demo

![택배 검수왕 게임 화면](docs/game_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 📦 돌려 보는 3D 상자 | 마우스나 손가락으로 끌어 여섯 면을 확인합니다. 찌그러짐과 들뜬 테이프는 그림이 아니라 실제로 변형된 모양입니다 |
| 🔍 파손 7종 | 찌그러짐, 찢어짐, 테이프 뜯김, 젖음, 송장 불일치, 충격 감지, 봉인 훼손. 자리를 눌러 근거를 표시합니다 |
| 🎭 함정 6종 | 인쇄 무늬, 덧댄 테이프, 그림자, 재사용 상자, 일반 상자의 빨간 감지, 비뚤게 붙은 봉인. 모두 보고 구별할 수 있습니다 |
| 🎯 확신도 걸기 | 60%는 +60/−30, 80%는 +80/−80, 95%는 +95/−190. 자신을 정확히 알수록 점수가 오릅니다 |
| 📅 근무 6일 | 날마다 새 파손과 새 함정이 하나씩 늘고, 별 3개 조건과 하루 정산이 있습니다. 마지막 날을 마치면 임명장을 받습니다 |
| ♾️ 무한 근무 | 모든 규칙이 한꺼번에 나옵니다. 세 번 틀리거나 시간이 끝나면 퇴근, 최고 기록이 남습니다 |
| 📊 확신도 기록 | 확신도별 실제 정답률을 쌓아서 과신인지 신중한 편인지 알려 줍니다 |
| 🤖 AI 검수원 대결 | 키가 있으면 Gemini가 상자 사진 두 장을 보고 판정·확신도·이유를 구조화 출력으로 답합니다. 키가 없으면 사전 준비된 예시와 겨룹니다 |

## 플레이 방법

1. 상자를 끌어서 돌립니다. 오른쪽 전개도에 지금까지 본 면이 채워집니다.
2. 파손을 찾으면 그 자리를 짧게 눌러 동그라미로 표시합니다. 다시 누르면 지워집니다.
3. 확신도를 고르고 도장을 찍습니다. 여러 파손이 겹치면 더 무거운 쪽(반품 > 재포장 > 통과)입니다.

| 조작 | 마우스·터치 | 키보드 |
|---|---|---|
| 돌리기 | 끌기 | 방향키 |
| 뒤집기 | 뒤집기 버튼 | F |
| 표시 | 짧게 누르기 | – |
| 확대 | 휠, 두 손가락 | – |
| 확신도 60 / 80 / 95 | 버튼 | Z / X / C |
| 통과 / 재포장 / 반품 | 버튼 | 1 / 2 / 3 |
| 다음 상자 | 다음 상자 버튼 | Enter |

## Gemini API 키 (선택)

[Google AI Studio](https://aistudio.google.com/apikey)에서 키를 만들어 앱의 **API 키** 창에 붙여 넣습니다. 키는 이 브라우저의 localStorage에만 저장되고 Google Gemini API로만 전송됩니다. 기본 모델은 `gemini-4-neon`이며 창에서 바꿀 수 있습니다.

## 로컬 실행

```bash
git clone https://github.com/djai32521/Parcel_Inspector.git
cd Parcel_Inspector
npx serve .        # 또는 python -m http.server 8080
```

## 파일 구조

```
index.html   화면 구조와 메타 정보
logic.js     파손·함정 규칙, 근무일 구성, 확신도 정산과 별 조건
parcel.js    상자 그림(면 6장)과 찌그러짐·들뜸 변형, 표시와 도장 자국
scene.js     three.js 작업대, 돌리기, 도장 연출, AI에게 보낼 사진
app.js       화면 흐름, 입력, 정산, AI 검수원 대결
core.js      공통: 언어, Gemini REST 호출, 키 대화상자, WebAudio 효과음
i18n.js      한국어/영어 문구
styles.css   화면 모양(데스크톱, 세로·가로 휴대폰)
```

상자, 업체, 송장은 모두 가상입니다. 송장에는 구역·번호·품목만 있고 개인정보 칸이 없습니다.

## 라이선스

MIT (three.js 0.160은 CDN에서 불러오며 MIT 라이선스입니다)

---

**Parcel Inspector** is a 3D inspection game: turn each parcel, tell real damage from harmless decoys, and stamp Pass, Repack or Return while staking 60, 80 or 95% confidence. The report shows how often you were right at each level. Works without an API key; with one, Gemini judges the same parcels from photos. Korean and English.

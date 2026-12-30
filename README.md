# REWARDPICK · 리워드픽 — 마감 전에, 챙겨볼 것들

> 10분 컷 리워드 설문 · 카피/네이밍 · 소액 공모전을 직접 찾아 골라 올리는 블랙&화이트 패션 에디토리얼 큐레이션
> GitHub Pages: https://ddicoaus6-code.github.io/reward-pick/

매일 오전 8시 30분 `공모전·리워드 데일리 서치` 정기 작업이 `data.json`만 갱신해 커밋·푸시하면
원픽 스포트라이트 · 에디터 픽 3건 · 아카이브 리스트 · 현황 숫자가 자동으로 다시 계산됩니다.
(`data.json` 스키마는 초기 버전과 100% 동일합니다.)

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 홈페이지 뼈대 — 미니멀 헤더(CI·NAV·검색), 스플릿 히어로, 오늘의 원픽 스포트라이트, 에디터 픽, 아카이브(탭·정렬·리스트), 브랜드 저널, 푸터 |
| `styles.css` | 블랙&화이트 에디토리얼 디자인 시스템 (Pretendard + Nanum Myeongjo, 1px 헤어라인, 모바일·태블릿·데스크톱 반응형) |
| `app.js` | `data.json` 로드, D-Day 자동 계산, 원픽·에디터 픽 선정, 탭·검색·정렬·마감 임박 필터 |
| `data.json` | **매일 갱신하는 공고 데이터** (아래 스키마) |
| `assets/logo.svg` · `assets/logo-white.svg` | REWARDPICK CI 가로 락업 (라이트 / 리버스) |
| `assets/ci-preview.html` | CI 단독 프리뷰 보드 — 심볼, 파비콘 사이즈, 컬러, 타이포그래피 |
| `assets/img/*.jpg` | 공모전 에디토리얼 흑백 비주얼 — 카테고리 기본 썸네일(`edit-survey.jpg`·`edit-copy.jpg`·`edit-video.jpg`), 공고별 픽 썸네일(`pick-*.jpg`), 히어로(`hero-edit.jpg`), OG 대표 커버(`og-cover.jpg` 1200×630), 저널(`journal.jpg`) |
| `favicon.svg` | 별을 품은 R 모노그램 파비콘 |
| `.nojekyll` | GitHub Pages Jekyll 처리 생략 |

## CI — THE PICK MARK

- **심볼**: `#0A0A0A` 블랙 스퀘어 위, 기하학적 `R` 모노그램의 카운터(속공간)에 날카로운 4각 별 하나. "좋은 공고를 찍어 고른다(Pick)"는 뜻과 리워드(별)를 동시에 담았습니다.
- **워드마크**: 자간을 넓힌 대문자 `REWARDPICK` + 작은 `리워드픽` 서브라인.
- **컬러**: Ink `#0A0A0A` · Paper `#FFFFFF` · Bone `#F7F7F5` · Hairline `#E5E5E3` · Accent `#A31D1D` (마감 임박에만 절제해서 사용).
- **타이포**: 디스플레이 `Nanum Myeongjo` (세리프) / 본문·라벨 `Pretendard` (산스).
- 인라인 심볼은 `assets/ci-preview.html` 또는 `index.html`의 `<svg class="brand-mark">` 참고.

## 화면 구성

1. **스티키 헤더** — ① 블랙 스퀘어 심볼 + `REWARDPICK` 워드마크 ② `EDITOR'S PICK · 10-MIN REWARD · COPY & NAMING · AI & VIDEO · JOURNAL` 네비 ③ 검색 아이콘. 스크롤 시 하단 헤어라인이 블랙으로 바뀝니다. 모바일에서는 풀스크린 블랙 메뉴 + 검색 패널.
2. **스플릿 에디토리얼 히어로** — 왼쪽 `TODAY'S EDIT — 2026.12.19 토요일` · `마감 전에, 챙겨볼 것들.` 세리프 타이틀 · 직각 블랙 CTA · 4칸 인덱스(진행 중·오늘 마감·3일 내 마감·최대 상금) / 오른쪽 4:5 흑백 무드 컷(풀블리드).
3. **오늘의 원픽 스포트라이트** — 블랙 밴드 위 오늘의 대표 공고. 카테고리·D-Day·제목·보상·소요/대상/주최/마감·바로가기.
4. **EDITOR'S PICK (3열)** — 카테고리별 이미지 + `카테고리 · D-Day` / 제목 / 보상 / 한 줄 정보 / `~ 마감 · VIEW →`. 둥근 카드·배지·워터마크 없음.
5. **ARCHIVE / 전체 아카이브** — 언더라인형 카테고리 탭(개수 표시) + `□ 3일 내 마감만` 체크형 필터 + 정렬 select + **헤어라인 에디토리얼 리스트 행**(카테고리 · 제목/주최/메모/태그 · 보상/소요·대상 · D-Day/마감일 · `VIEW →`). 모바일에서는 자동으로 2단 스택.
6. **BRAND JOURNAL** — 블랙 섹션. `제롬의 room`(이미지 피처) + `자취·생활꿀템 노트`(블로그스팟·티스토리) 헤어라인 리스트.
7. **푸터** — Bone 배경. CI 락업, 소개, `UPDATED — YYYY.MM.DD · EVERY DAY 08:30 KST`, BROWSE / CHANNEL / NOTICE, 저작권·제휴 고지, `CI PREVIEW` 링크.

## data.json 스키마

```json
{
  "updated": "2026-12-19",
  "updatedAt": "2026-12-19T04:00:00+09:00",
  "source": "공모전·리워드 데일리 서치 (매일 08:30 자동 갱신)",
  "items": [
    {
      "id": "yangdong-slogan-202612",
      "title": "양동시장 브랜드 슬로건 공모전",
      "category": "copy",
      "due": "2026-12-21",
      "duration": "5분",
      "target": "전 국민 누구나 (1인 1작품)",
      "reward": "최우수 온누리상품권 5만원 외 12명 (총 20만원)",
      "rewardValue": 50000,
      "host": "전남광주통합특별시 서구 · 양동백년시장",
      "link": "https://moaform.com/q/7dfcsK",
      "linkLabel": "접수 폼 열기",
      "image": "assets/img/pick-yangdong-slogan.jpg",
      "note": "온라인 폼으로 접수하고, 폼에 들어가면 봇 확인이 1분쯤 걸려요. 발표는 12/24예요.",
      "tags": ["슬로건", "온누리상품권", "무로그인"]
    }
  ]
}
```

- `category` — `survey`(10분 컷 설문) · `copy`(카피·네이밍) · `video`(AI·영상·디자인) 중 하나
- `due` — 마감일 `YYYY-MM-DD` (한국 시간 기준). **지난 날짜는 사이트에서 자동으로 숨겨집니다.**
- `duration` / `target` / `host` — 리스트·카드에 표시되는 소요시간·대상·주최
- `reward` — 보상 요약. `rewardValue` — 대표 1인 상금(원, 숫자). 없으면 `null` (최대 상금 계산에 사용)
- `link` — 접수처·공고 URL (실제 확인된 URL만! 추측 금지)
- `linkLabel` — 버튼 문구 (예: `접수 폼 열기`, `공고 보기`)
- `image` — *(선택)* 에디터 픽 카드 썸네일 경로 (예: `assets/img/pick-yangdong-slogan.jpg`, 895×1120 흑백). 없으면 카테고리 기본 썸네일(`edit-survey.jpg`·`edit-copy.jpg`·`edit-video.jpg`)이 자동으로 쓰입니다.
- `note` — 한 줄 참고사항, `tags` — 검색에 잡히는 키워드(리스트 행에 최대 4개, `/`로 구분한 텍스트로 표시)

### 갱신 방법 (데일리 서치 실행 시)

1. `scheduled-actions/🏆-공모전-리워드-데일리-서치/notes.md`의 최신 항목을 위 스키마로 `data.json`에 반영 (마감 지난 항목은 삭제).
2. `updated`를 오늘 날짜로 바꾸고, 같은 폴더에서:
   ```bash
   git add data.json && git commit -m "data: YYYY-MM-DD 공모전·리워드 갱신" && git push
   ```
3. GitHub Pages가 1~2분 안에 반영합니다.

## 수익화(스폰서) 위치

점선 `ad-slot` 자리표시자는 없습니다. 아래 두 곳에 **네이티브 스폰서 항목**을 자연스럽게 넣을 수 있습니다.

- **BRAND JOURNAL 그리드** — `index.html`의 `<!-- 스폰서·제휴 카드 자리 … -->` 주석 아래에 `.journal-feature` 또는 `.journal-list li`와 같은 마크업으로 항목을 추가하면 같은 톤으로 나옵니다.
- **섹션 사이** — 필요 시 `.section` 사이에 한 줄을 추가하면 됩니다. (현재는 자리표시자 없음)

## 로컬 확인

```bash
cd work/reward-site
python3 -m http.server 8000   # → http://localhost:8000
```

CI 프리뷰: `http://localhost:8000/assets/ci-preview.html`

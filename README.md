# 10분 컷 리워드 — 공모전·리워드 큐레이션 사이트

> 오늘 10분이면 끝나는 리워드 설문 · 카피/네이밍 · 소액 공모전 모음
> GitHub Pages: https://ddicoaus6-code.github.io/reward-pick/

매일 오전 8시 30분 `공모전·리워드 데일리 서치` 정기 작업이 `data.json`만 갱신해 커밋·푸시하면
사이트의 목록·D-Day 배지·요약 카드가 자동으로 다시 계산됩니다.

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 페이지 뼈대 (히어로, 요약 카드, 검색·필터, 목록, 사이드바, 광고 슬롯) |
| `styles.css` | 디자인 (라이트/다크 모드, 모바일·PC 반응형) |
| `app.js` | `data.json` 로드, D-Day 자동 계산, 필터·검색·정렬 |
| `data.json` | **매일 갱신하는 공고 데이터** (아래 스키마) |
| `favicon.svg` | 파비콘 |
| `.nojekyll` | GitHub Pages Jekyll 처리 생략 |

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
      "note": "온라인 폼 접수 · 봇 확인 60~90초 소요 · 발표 12/24",
      "tags": ["슬로건", "온누리상품권", "무로그인"]
    }
  ]
}
```

- `category` — `survey`(⚡ 오늘/곧 마감 설문) · `copy`(✍️ 카피·네이밍) · `video`(🎬 AI·영상·디자인) 중 하나
- `due` — 마감일 `YYYY-MM-DD` (한국 시간 기준). **지난 날짜는 사이트에서 자동으로 숨겨집니다.**
- `duration` / `target` / `host` — 카드에 표시되는 소요시간·대상·주최
- `reward` — 보상 요약. `rewardValue` — 대표 1인 상금(원, 숫자). 없으면 `null` (요약 카드 "최대 상금" 계산에 사용)
- `link` — 접수처·공고 URL (실제 확인된 URL만! 추측 금지)
- `linkLabel` — 버튼 문구 (예: `접수 폼 열기`, `공고 보기`)
- `note` — 한 줄 참고사항, `tags` — 검색에 잡히는 키워드

### 갱신 방법 (데일리 서치 실행 시)

1. `scheduled-actions/🏆-공모전-리워드-데일리-서치/notes.md`의 최신 항목을 위 스키마로 `data.json`에 반영 (마감 지난 항목은 삭제).
2. `updated`를 오늘 날짜로 바꾸고, 같은 폴더에서:
   ```bash
   git add data.json && git commit -m "data: YYYY-MM-DD 공모전·리워드 갱신" && git push
   ```
3. GitHub Pages가 1~2분 안에 반영합니다.

## 광고·제휴 배너 붙이는 곳

`index.html`에서 아래 `ad-slot` 요소를 애드센스/쿠팡 파트너스 배너로 교체하면 됩니다.

- 상단 배너: `#ad-top`
- 목록 중간(6번째 카드 앞, `app.js`의 `makeAdSlot`): `.ad-slot-infeed`
- 사이드바: `#ad-side`

## 로컬 확인

```bash
cd work/reward-site
python3 -m http.server 8000   # → http://localhost:8000
```

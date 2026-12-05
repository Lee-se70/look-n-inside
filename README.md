# Look n Inside — 브랜드 페이지

이상은(한국강사연합회 대표) 강사의 브랜드 허브. Threads 프로필 링크(`@tr.sangeun`)가
교보문고 도서 페이지로 바로 가던 동선을, 강의·교구·자격증 과정 문의까지 이어지는 한 페이지로 바꾸기 위해 만들었다.

- 정적 사이트: `index.html` + `styles.css` + `app.js` (빌드 없음)
- 문의 API: `api/inquiry.js` (Vercel 서버리스 함수, Node 런타임)
- DB: Supabase `inquiries` 테이블 (`supabase_schema.sql`)

## 디자인

크림 로즈 & 더스티 플럼 · 골드 매거진형(시안 2). `styles.css` 최상단 `:root` 변수로 전체 색이 바뀐다.

| 토큰 | 값 | 쓰임 |
| --- | --- | --- |
| `--paper` / `--paper-2` | `#FDF8F7` / `#FBF2F3` | 바탕 / 틴트 섹션 |
| `--plum` / `--plum-d` | `#4B3040` / `#38232F` | 본문 / 제목·밴드 |
| `--rose` | `#EAD3CE` | 하이라이트·표지 |
| `--gold` / `--gold-ink` | `#A8834F` / `#8A6A3C` | 장식 / 작은 글씨 |
| 서체 | Noto Serif KR(제목) · Cormorant Garamond(디스플레이) · Pretendard(본문) | |

## 페이지 구성

| # | 섹션 | 내용 |
| --- | --- | --- |
| — | Hero | 잡지 커버 히어로 + 지표 4개 + 인용 밴드 |
| 01 | `#about` | 소개 · 걸어온 길 · Look/Inside 두 원 도표(Fig. 01) |
| 02 | `#programs` | Look · Inside · Bridge 3축 카드 + 자체 제작 교구 |
| 03 | `#certifications` | 자격증 과정 3개 카드 + 안내(커리큘럼 업데이트 예정) |
| 04 | `#record` | 235회·104곳·5분야·20여 종, 분야별 차트, 대표 출강처 |
| 05 | `#book` | 『아로마테라피 첫 걸음』 · 교보문고 링크 |
| 06 | `#contact` | 문의 폼(문의 유형에 `자격증 과정` 포함) |

## 폴더 구조

```
look-n-inside/
├─ index.html            # 전체 페이지 (히어로 → 01~06 → 푸터)
├─ styles.css            # 디자인 (크림 로즈 · 더스티 플럼 · 골드, 반응형)
├─ app.js                # 스크롤 리빌·숫자 카운트·모바일 메뉴·문의 폼
├─ api/inquiry.js        # POST /api/inquiry → Supabase insert
├─ supabase_schema.sql   # 테이블·RLS·권한 (신규 설치용)
├─ supabase_migration_2026-12-05_certification.sql  # 기존 테이블에 자격증 유형 추가
├─ vercel.json           # 캐시·보안 헤더
├─ assets/
│  ├─ portrait-cover.webp  # 표지 원형 컷 (로즈 톤)
│  ├─ portrait-big.webp    # 프로필 사진 (서명·소개 카드)
│  ├─ portrait.png         # 예비 84×84 프로필
│  ├─ book-cover.png       # 『아로마테라피 첫 걸음』 표지 (교보문고)
│  └─ og.png               # 공유 카드 1200×630
└─ README.md
```

## 1. Supabase 준비

1. https://supabase.com 에서 프로젝트를 만든다 (무료 플랜으로 충분).
2. **SQL Editor** 를 열고 `supabase_schema.sql` 내용을 그대로 실행한다.
3. **Project Settings → API** 에서 두 값을 복사한다.
   - Project URL → `SUPABASE_URL`
   - `anon` `public` key → `SUPABASE_ANON_KEY`

> 이미 테이블을 만들어 둔 프로젝트라면, 문의 유형에 `certification`(자격증 과정)이 추가된 뒤로는
> `supabase_migration_2026-12-05_certification.sql` 을 SQL Editor 에서 한 번 실행해야 한다.
> 실행하지 않으면 자격증 과정 문의만 CHECK 제약에 걸려 저장되지 않고 메일 보내기로 떨어진다.

> ⚠️ `service_role` 키는 절대 프런트나 Vercel 환경변수에 넣지 않는다. 사이트는 anon key 로 INSERT 만 한다.
> RLS 정책상 anon 은 SELECT 권한이 없어, 키가 공개되어도 문의 내용은 읽히지 않는다.

## 2. Vercel 배포

```bash
npm i -g vercel      # 최초 1회
cd projects/look-n-inside
vercel               # 프리뷰 배포 (질문에는 기본값으로 답하면 된다)
vercel --prod        # 운영 배포
```

또는 GitHub 저장소를 Vercel에 연결해 두면 `main` 브랜치 push 마다 자동 배포된다.

Vercel 프로젝트 → **Settings → Environment Variables** 에 추가:

| Name | Value |
| --- | --- |
| `SUPABASE_URL` | `https://xxxx.supabase.co` |
| `SUPABASE_ANON_KEY` | anon public key |

환경변수를 추가한 뒤에는 **Redeploy** 를 한 번 해야 함수에 반영된다.
Framework Preset 은 `Other`, Build Command 는 비워 두면 된다(정적 파일 그대로 배포).

## 3. 환경변수가 없을 때의 동작

`api/inquiry.js` 는 `SUPABASE_URL` / `SUPABASE_ANON_KEY` 가 없으면 `503 { code: "not_configured" }`
를 돌려준다. 그러면 `app.js` 가 자동으로

1. 안내 문구를 띄우고
2. 입력 내용을 그대로 담은 `mailto:2sangeun@kakao.com` 링크를 만들어 "메일로 보내기" 버튼을 보여 준다.

즉 Supabase를 아직 붙이지 않아도 문의는 메일로 받을 수 있고, 나중에 환경변수만 넣으면
폼이 DB 저장으로 바뀐다. 네트워크 오류·저장 실패 때도 같은 fallback이 동작한다.

## 4. 로컬에서 확인

```bash
cd projects/look-n-inside
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080
```

`python3 -m http.server` 는 `/api/inquiry` 를 실행하지 않으므로, 이때 문의 전송은
"저장소 미연결 → 메일로 보내기" 경로로 떨어진다(의도된 fallback 확인용).
API까지 로컬에서 보려면 `vercel dev`.

## 5. 자주 고치는 곳

| 내용 | 위치 |
| --- | --- |
| 문의 수신 메일 | `app.js` 상단 `var EMAIL`, `index.html` 의 `mailto:` 링크 |
| 실적 숫자 | `index.html` `.stats`·`.index` 의 `data-count`, `.chart` 의 `--w`/`.bar-value` |
| 프로그램 카드 | `index.html` `<section id="programs">` |
| 자격증 과정 카드 | `index.html` `<section id="certifications">` — `.cert` 3장 |
| 색·타이포 | `styles.css` 최상단 `:root` 변수 |
| 도서 링크 | `index.html` `<section id="book">` 의 교보문고 URL |
| 공유 카드 이미지 | `assets/og.png` (1200×630) · `index.html` 의 `og:image` |

## 6. 배포 후 할 일

1. `index.html` 의 `og:image` 가 배포 주소의 절대 URL 인지 확인한다
   (`https://look-n-inside.vercel.app/assets/og.png`) — 상대 경로는 일부 공유 미리보기에서 무시된다.
2. Threads 프로필 링크를 배포 주소로 바꾸고, 링크 문구를 "강의·교구 문의"로 지정한다.
3. Supabase `inquiries` 테이블에 테스트 1건을 넣어 실제 저장을 확인한다.
4. Vercel → Settings → Environment Variables 에 두 값을 넣은 뒤 Redeploy 한다.

## 7. 운영 메모

- 실적 수치는 2026-12-02 캘린더 집계(235회·104개 기관) 기준이다. 연말에 한 번 갱신한다.
- 문의 폼은 개인정보 수집 동의 체크를 받고, 수집 목적·파기 문구를 함께 표시한다.
- 스팸 방지는 hidden honeypot 필드(`website`)로 처리했다. 스팸이 늘면 Vercel Firewall
  또는 Cloudflare Turnstile 을 `/api/inquiry` 앞에 붙인다.
- `api/inquiry.js` 는 같은 출처에서만 호출되므로 CORS 헤더를 열지 않았다.

# CupFit — 카페 생산·발주 비서

판매 기록과 레시피로 **내일 굽기 수량**과 **오늘 밤 발주량**을 계산해 주는 모바일 웹앱입니다.
숫자 계산은 모두 Python(pandas)이 하고, AI(LLM)는 아직 쓰지 않습니다.

## 처음 한 번만: 준비

PowerShell을 열고 아래를 순서대로 붙여넣으세요.

```powershell
# 1) 백엔드 패키지 설치 (Python 가상환경 = 이 프로젝트 전용 파이썬 상자)
cd C:\Users\User\cupfit\backend
C:\Users\User\AppData\Local\Programs\Python\Python312\python.exe -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt

# 2) 프론트 패키지 설치
cd C:\Users\User\cupfit\frontend
npm install
```

(이미 설치돼 있으면 건너뛰어도 됩니다.)

## 매번: 실행하기

터미널 창 **두 개**가 필요해요.

```powershell
# 창 1 — 백엔드 (계산·DB)
cd C:\Users\User\cupfit\backend
.venv\Scripts\python -m uvicorn app.main:app --reload
```

```powershell
# 창 2 — 프론트 (화면)
cd C:\Users\User\cupfit\frontend
npm run dev
```

브라우저에서 **http://localhost:5173** 을 여세요. 휴대폰 화면처럼 보려면 F12 → 휴대폰 아이콘(기기 모드)을 누르세요.
API를 직접 눌러보고 싶으면 **http://localhost:8000/docs** 를 여세요.

## 테스트

```powershell
cd C:\Users\User\cupfit\backend;  .venv\Scripts\python -m pytest
cd C:\Users\User\cupfit\frontend; npm test
```

## 가짜 판매 엑셀

`sample_data/sales_4weeks.xlsx` — 어제까지 4주(28일)치, 메뉴 7개, 주말에 더 많이 팔리는 패턴.
다시 만들기:

```powershell
cd C:\Users\User\cupfit\backend
.venv\Scripts\python -m scripts.make_sample_sales            # 마지막 날짜 = 어제
.venv\Scripts\python -m scripts.make_sample_sales --end 2026-12-20
```

## 화면 주소

| 주소 | 화면 | 하단 탭 |
|---|---|---|
| `/start` | 시작 화면 (01) | 숨김 |
| `/onboarding/menu` → `/onboarding/upload` | 메뉴 고르기 → 판매 엑셀 올리기 | 숨김 |
| `/home` `/forecast` `/order` `/stock` `/menu` | 홈 · 예측 · 발주 · 재고 · 메뉴 | 보임 |
| `/menu/번호` | 메뉴 레시피 | 보임 (메뉴 탭 초록) |
| `/promo` | 남은 재고 홍보글 | 보임 (홈 탭 초록) |

앱을 새로 열거나 새로고침하면 **어느 주소든 항상 시작 화면(01)부터** 나와요. 01을 누르면 온보딩을 끝낸 사람은 `/home`, 아직이면 `/onboarding/menu` 로 가요(온보딩 완료는 브라우저 localStorage에 기억). 01은 한 번 지나가면 같은 방문 중에는 다시 나오지 않아요.

## 처음부터 다시 해보고 싶을 때

- **시작 화면만 다시 보기**: 새로고침(F5)
- **완전히 처음 상태로**: 백엔드를 끄고 `backend\cupfit.db` 를 지운 뒤 다시 켜기
  (서버에 고른 메뉴가 없으면 앱이 '온보딩 완료' 기억도 자동으로 지우고 메뉴 고르기로 보내요)

## 하루 사용 흐름

1. 마감 후 **재고** 탭에서 남은 디저트·재료 개수 입력 (−/+)
2. **홈**에서 내일 굽기 추천 확인 → "모두 채택"
3. **발주** 탭에서 거래처별 주문 메시지 복사 → 카톡에 붙여넣기
4. 다음 날 POS 판매 엑셀을 홈 아래 "판매 엑셀 올리기"로 올리기 → "어제 추천 vs 실제"에 반영

## 계산 방법

| 무엇 | 어떻게 |
|---|---|
| 내일 예측 | 같은 요일 최근 4주 판매 평균(반올림). 범위 = 그 4일 중 최소~최대 |
| 굽기 추천 | 예측값 그대로 (남은 디저트는 "먼저 팔기"로 따로 안내) |
| 필요 재료 | Σ(메뉴 예측 × 레시피 1회 사용량 ÷ 1회 만드는 개수) → 포장 단위로 올림 |
| 주문량 | max(0, 필요 포장 수 − 마감 재고 포장 수) |
| 원두(주 1회 거래처) | 7일치 필요량 기준, "N일 뒤 소진 예상" 표시 |
| 정확도 | 최근 7영업일을 그날 기준으로 다시 예측해 본 결과: 100 × (1 − 오차 합 ÷ 실제 합) |

## 시작 화면 크기 맞춤 검사

시작 화면(/start)이 휴대폰·태블릿·PC 크기에서 스크롤 없이 꽉 차고 버튼이 다 보이는지, 이 컴퓨터의 Edge(또는 Chrome)로 실제로 그려서 재요.

```powershell
cd C:\Users\User\cupfit\frontend
npm run dev            # 다른 창에서 켜 두기
npm run test:layout
```

검사 크기: 360×640, 390×844, 430×932, 844×390(가로), 1024×768, 1440×900, 1920×1080, PC 속 '모바일' 휴대폰 프레임.
브라우저에서 http://localhost:5173/e2e/start-layout.html 을 열어도 결과가 보여요.

## 배포: 백엔드 (Render)

`render.yaml`에 백엔드(FastAPI)와 PostgreSQL DB 설정이 들어 있어요.

1. https://render.com 에 GitHub 계정으로 가입해요.
2. **New → Blueprint**를 누르고 `ryugawon/cupfit` 저장소를 골라 **Apply**를 눌러요. 그러면 `cupfit-api`(서버)와 `cupfit-db`(DB)가 만들어져요.
3. 배포가 끝나면 `https://cupfit-api-xxxx.onrender.com` 같은 서버 주소가 생겨요. 뒤에 `/api/health`를 붙여 열었을 때 `{"ok":true}`가 나오면 성공이에요.
4. 지금 서버 주소는 **https://cupfit-api.onrender.com** 이고, `.github/workflows/deploy-pages.yml`에 적혀 있어요. 주소가 바뀌면 그 파일을 고치거나 저장소 **Settings → Secrets and variables → Actions → Variables**에 `VITE_API_URL`을 넣어요(이 값이 우선해요).

- 무료 서버는 15분 동안 아무도 안 쓰면 잠들어요. 다음 접속 때 깨어나는 데 1분쯤 걸려요. 그동안 화면에는 "서버를 깨우는 중이에요"라고 나와요.
- 무료 DB는 만든 지 30일 뒤에 만료돼요. 계속 쓰려면 유료로 바꾸거나 다른 무료 PostgreSQL(예: Neon)로 옮기고 `DATABASE_URL`만 바꾸면 돼요.
- 로그인 기능이 없어서, 사이트에 들어오는 **모든 사람이 같은 가게 데이터 하나를 함께** 써요.

## 배포: GitHub Pages (프론트엔드만)

주소: https://ryugawon.github.io/cupfit/

- `main` 브랜치에 올리면(push) `.github/workflows/deploy-pages.yml`이 자동으로 테스트 → 빌드 → 배포해요. 진행 상황은 저장소의 **Actions** 탭에서 봐요.
- **처음 한 번만**: 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 바꿔 주세요.
- 앱이 `/cupfit/` 아래에 있어서 빌드할 때 경로(base)를 `/cupfit/`로 맞춰요 (`vite.config.ts`). 개발 서버는 그대로 `http://localhost:5173/`.
- 새로고침 404 방지: 빌드 결과의 `index.html`을 `404.html`로 복사해 둬요. GitHub Pages가 없는 주소에 `404.html`을 보여주면 그 안의 앱이 주소를 읽어 맞는 화면을 그려요.
- 백엔드가 없으면 **샘플 카페(하윤커피)**로 보여요. 백엔드를 올리면 **Settings → Secrets and variables → Actions → Variables**에 `VITE_API_URL`을 추가하고, 백엔드의 `CORS_ORIGINS`에 `https://ryugawon.github.io`를 넣어요.

## 배포: GitHub + Vercel (프론트엔드만)

### Vercel 설정값

| 항목 | 값 |
|---|---|
| Root Directory (프론트엔드 폴더) | `frontend` |
| Framework Preset | `Vite` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` (기본값) |
| Environment Variable (필수) | `VITE_BASE_PATH` = `/` (기본값 `/cupfit/`은 GitHub Pages용) |
| Environment Variable (선택) | `VITE_API_URL` = 백엔드 주소 (끝에 `/` 없이) |

- `frontend/vercel.json`이 모든 주소를 `index.html`로 보내서, `/home` 같은 주소에서 새로고침해도 404가 나지 않아요.
- `VITE_API_URL`을 비워두거나 백엔드에 연결되지 않으면 **샘플 카페(하윤커피)** 데이터로 보여요. 홈 맨 위에 "서버에 연결되지 않아 샘플 카페로 보는 중이에요"라고 표시되고, 저장 기능은 동작하지 않아요.
- `VITE_`로 시작하는 값은 화면 코드에 그대로 들어가 누구나 볼 수 있어요. API 키 같은 비밀 값은 넣지 마세요.

### 샘플 데이터 다시 만들기

샘플 화면 데이터(`frontend/src/demo/sample-snapshot.json`)는 백엔드가 계산한 값을 저장해 둔 거예요. 날짜가 만든 날 기준으로 고정되니, 새 날짜로 바꾸려면 다시 만들고 커밋하세요.

```powershell
cd C:\Users\User\cupfit\backend
.venv\Scripts\python -m scripts.export_demo_snapshot
```

### 나중에 백엔드도 올리면

1. 백엔드를 올린 곳의 환경변수에 `CORS_ORIGINS=https://내-프론트-주소.vercel.app` 를 넣어요 (프론트 주소에서 오는 요청만 허용).
2. Vercel 환경변수 `VITE_API_URL`에 백엔드 주소를 넣고 다시 배포해요.

## PostgreSQL로 옮기기 (나중에)

1. `pip install "psycopg[binary]"`
2. 프로젝트 맨 위 `.env`에 `DATABASE_URL=postgresql+psycopg://사용자:비밀번호@localhost:5432/cupfit`
3. 백엔드를 다시 켜면 Alembic이 같은 표 구조를 자동으로 만들어요.

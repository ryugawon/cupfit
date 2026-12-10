# CupFit — 카페 사장님용 생산·발주 비서

## 꼭 지킬 규칙
- **항상 한국어로 답하기.** 코드 주석, 커밋 메시지, 화면 문구도 한국어로 쓴다. (변수·함수 이름은 영어)
- **초보자도 이해할 수 있게 설명하기.** 사용자는 프로그래밍 초보자다. 새 개념·명령어가 나오면 한두 문장으로 "왜 하는지"를 함께 설명하고, 직접 실행할 명령어는 그대로 복사할 수 있게 보여준다.
- **API 키·비밀번호는 `.env`에만 저장하기.** 코드나 다른 파일에 직접 쓰지 않는다. `.env`는 git에 올리지 않고(.gitignore), 어떤 값이 필요한지는 `.env.example`에 빈 값으로 적어둔다.

## 개발 원칙
- **숫자 계산은 전부 Python(pandas) 코드로 한다.** 예측·발주량·재고 계산을 LLM에게 맡기지 않는다.
- **LLM 기능은 지금 만들지 않는다.** 나중에 "브리핑 문장 쓰기" 용도로만 붙일 예정이다.
- **한 번에 한 단계씩.** `docs/PLAN.md`의 단계 순서대로 진행하고, 한 단계가 끝나면(테스트 통과 + 화면 확인) 사용자에게 보여준 뒤 다음 단계로 넘어간다.
- **화면은 `docs/screens/`의 시안 이미지를 따른다.** 화면을 만들기 전에 해당 시안을 먼저 열어본다.
- 계산 로직은 `backend/app/services/`에 **DB와 상관없는 순수 함수**로 두고, pytest로 테스트한다.
- DB는 SQLite로 시작하되 SQLAlchemy + Alembic을 써서, `.env`의 `DATABASE_URL`만 바꾸면 PostgreSQL로 옮길 수 있게 한다. SQLite 전용 문법은 쓰지 않는다.

## 기술 스택
- 프론트: React + Vite + TypeScript (모바일 화면 기준, 폭 약 390px)
- 백엔드: Python 3.12 + FastAPI + pandas + SQLAlchemy 2.0 + Alembic
- 테스트: pytest(백엔드), Vitest + Testing Library(프론트)

## 도메인 약속 (계산 기준)
- 재료 단위: 무게 g, 액체 ml, 낱개 개. 재료마다 **포장 단위**가 있다(우유 1L 팩, 버터 450g, 원두 1kg 봉).
- 레시피는 **"1회 만들 때 사용량 + 1회 만드는 개수"**로 저장한다(휘낭시에 12개에 버터 180g). 1개당 사용량 = 사용량 ÷ 개수.
- 날짜는 `YYYY-MM-DD` 형식, 하루 기준은 한국 시간(Asia/Seoul).
- 판매 예측 기본값: **같은 요일 최근 4주 평균**, 범위는 그 값들의 **최소~최대**. 영업일에 기록이 없는 메뉴는 0, 판매 기록이 아예 없는 날은 휴무일로 보고 뺀다.
- 굽기 추천 = 예측값 (남은 디저트는 빼지 않고 "먼저 팔기"로 따로 안내).
- 필요 재료량 = Σ(메뉴별 예측 수량 × 1개당 재료량) → 포장 단위로 나눠 **올림**.
- 주문량(포장 개수) = max(0, 필요 포장 수 − 현재 재고 포장 수).
- 현재 재고 = 가장 최근 마감 재고 입력값. 재료 재고는 포장 개수로 센다.
- 화면 05(홍보글), 10(카카오 알림톡)은 이번 범위가 아니다. 자세한 범위는 `docs/PLAN.md` 참고.

## 폴더 구조
```
backend/    FastAPI 서버 (app/routers = API 주소, app/services = 계산 로직, tests = pytest)
frontend/   React 앱 (src/pages = 화면, src/components = 공통 부품, src/api = 서버 호출)
sample_data/ 테스트용 가짜 판매 엑셀
docs/       PLAN.md(단계별 계획), screens/(화면 시안)
```

## 자주 쓰는 명령어 (PowerShell)
- 백엔드 실행: `cd backend` → `.venv\Scripts\python -m uvicorn app.main:app --reload` (http://localhost:8000/docs)
- 프론트 실행: `cd frontend` → `npm run dev` (http://localhost:5173)
- 백엔드 테스트: `cd backend` → `.venv\Scripts\python -m pytest`
- 프론트 테스트: `cd frontend` → `npm test` / 타입 검사·빌드: `npm run build`
- 시작 화면 크기 맞춤 검사(실제 Edge로 7가지 화면 크기 측정, 개발 서버를 켠 상태에서): `cd frontend` → `npm run test:layout`
- 가짜 판매 엑셀 다시 만들기: `cd backend` → `.venv\Scripts\python -m scripts.make_sample_sales`
- 샘플 화면 데이터(프론트만 배포할 때 쓰는 JSON) 다시 만들기: `cd backend` → `.venv\Scripts\python -m scripts.export_demo_snapshot`
- 표 구조를 바꾼 뒤: `cd backend` → `.venv\Scripts\alembic revision --autogenerate -m "설명"` (서버를 켜면 자동 적용)

## 알아둘 점
- 배포: 프론트엔드만 GitHub Pages (https://ryugawon.github.io/cupfit/, `main`에 push하면 `.github/workflows/deploy-pages.yml`이 배포). 빌드 base는 `/cupfit/`이라 이미지·주소는 `import.meta.env.BASE_URL`을 붙여 쓴다. Vercel도 가능 (Root `frontend`, Build `npm run build`, Output `dist`, `VITE_BASE_PATH=/`). 백엔드 주소는 `VITE_API_URL`, 연결이 안 되면 `src/demo/sample-snapshot.json`(백엔드가 계산해 둔 값)으로 보여준다. 브라우저에서 숫자를 새로 계산하지 않는다.
- 실행 중인 Vite/uvicorn이 파일을 반쯤 쓰인 상태로 읽을 수 있으니, 큰 파일은 임시 파일에 쓴 뒤 한 번에 바꿔치기한다.
- 이 PC는 `python` 명령이 PATH에 없다. 가상환경의 `backend\.venv\Scripts\python`을 직접 쓴다.
- `alembic.ini`에는 한글을 쓰지 않는다 (Windows 기본 인코딩 cp949로 읽혀서 오류가 난다).
- 터미널에서 파이썬 출력 한글이 깨지면 `PYTHONUTF8=1`을 붙인다.
- 테스트는 '오늘'을 2026-12-11(금)로 고정한다 (`tests/conftest.py`). 실제 앱은 한국 시간 오늘을 쓰고, `.env`의 `CUPFIT_TODAY`로 바꿀 수 있다.

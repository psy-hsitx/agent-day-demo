# 구성

## 스택
- Next.js 16.5.1(App Router), TypeScript 6.0.3, React 19.3.1. 화면은 기존 `ui/` 디자인 라이브러리(`@repo/ui`)를 사용한다.
- Yarn workspaces: `app/`, `ui/`. 챗봇은 Copilot SDK 2.0.13과 JSON Render 0.24.0을 사용한다.

## 폴더
| 폴더 | 내용 |
|---|---|
| `app/` | 대시보드, 조치 저장, 챗봇·표 페이지 API |
| `ui/` | 디자인 라이브러리: 컴포넌트, 테마, 토큰 |
| `data/` | 데이터 파일(시작할 때 DB로 적재) |
| `db/init/` | DB 테이블 정의·적재 SQL |
| `mocks/api/` | WireMock 매핑(외부 API mock) |
| `scripts/demo.sh` | mock과 앱 실행 |

## 서비스 (`compose.yaml`)
| 서비스 | 이미지 | 포트 | 지금 | 나중에 |
|---|---|---|---|---|
| db | postgres:17.12 | 5432 (로컬 전용) | CSV 배치와 입력한 조치를 저장하는 시연 DB | |
| api | wiremock/wiremock:3.13.2 | 8080 (로컬 전용) | 시연용 품질 기준 API (`GET /quality-standards`) | 사내 품질 기준 API |

## 환경변수 (`app/.env.example`)
| 이름 | mock 값 | 뜻 |
|---|---|---|
| DATABASE_URL | postgres://app:app@localhost:5432/app | 시연 DB 읽기와 조치 저장 |
| API_BASE_URL | http://localhost:8080 | 모의 품질 기준 API 주소 |
| READONLY_DATABASE_URL | postgres://app_readonly:app_readonly@localhost:5432/app | 챗봇용 읽기 전용 DB 주소. 배치 번호·불량률·품질 점수·생산량과 조치의 배치 번호·상태만 조회 |
| GENERATIVE_UI_MODEL | `claude-haiku-5.5` (Codespace 토큰에서 접근 가능한 모델) | 표·숫자 응답에 쓰는 모델 |
| COPILOT_GITHUB_TOKEN 또는 GITHUB_TOKEN | Codespace 제공, 값 비공개 | Copilot 요청 권한이 있어야 질문에 답할 수 있다. 권한이나 연결에 문제가 있어도 다른 기능은 동작한다. |
| DEMO_DEV_ORIGIN | 시연 스크립트가 Codespace 이름·포트 전달 도메인으로 설정 | 해당 Codespace 주소에서 화면 스크립트를 불러올 수 있도록 허용 |

시연 지표와 개별 배치 위험 기준은 `mocks/api/__files/quality-standards.json`에 있다. 배치 목록과 챗봇 표는 20행씩 표시한다. 챗봇 표의 조회 번호는 30분 뒤 또는 앱을 재시작하면 만료된다.

Copilot에는 질문, 최근 질문 최대 6개, 조회 가능한 열의 이름과 조회 결과 번호만 전달한다. 배치의 실제 수치, 표 내용과 조치 원문은 보내지 않는다.

## 실행
Codespace에서 `bash scripts/demo.sh`로 DB·품질 기준 대역과 앱을 시작한다. 처음 시작할 때 DB에 `data/manufacturing_defect_dataset.csv`를 적재한다. 앱은 포트 3000이며 `.scratch/app.log`에서 시작 로그를 확인한다. 앱 포트는 Codespace에서 비공개로 연다.

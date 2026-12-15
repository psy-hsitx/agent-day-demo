# 구성

아래는 승인 대기 중인 구현 계획이다.

## 스택
- Next.js 16.5.1(App Router), TypeScript 6.0.3, React 19.3.1. 화면은 기존 `ui/` 디자인 라이브러리(`@repo/ui`)를 사용한다.
- yarn workspaces: `app/`, `ui/`

## 폴더
| 폴더 | 내용 |
|---|---|
| `app/` | Next.js 앱 |
| `ui/` | 디자인 라이브러리: 컴포넌트, 테마, 토큰 |
| `data/` | 데이터 파일(시작할 때 DB로 적재) |
| `db/init/` | DB 테이블 정의·적재 SQL |
| `mocks/api/` | WireMock 매핑(외부 API mock) |
| `scripts/demo.sh` | mock과 앱 실행 |

## 서비스 (`compose.yaml`)
| 서비스 | 이미지 | 포트 | 지금 | 나중에 |
|---|---|---|---|---|
| db | postgres:17.12 | 5432 | mock DB | |
| api | wiremock/wiremock:3.13.2 | 8080 | 시연용 품질 기준 API (`GET /quality-standards`) | 사내 품질 기준 API |

## 환경변수 (`app/.env.example`)
| 이름 | mock 값 | 뜻 |
|---|---|---|
| DATABASE_URL | postgres://app:app@localhost:5432/app | 시연 DB 읽기와 조치 저장 |
| API_BASE_URL | http://localhost:8080 | 모의 품질 기준 API 주소 |
| READONLY_DATABASE_URL | postgres://app_readonly:app_readonly@localhost:5432/app | 챗봇용 읽기 전용 DB 주소. 조치 원문 읽기와 모든 쓰기는 불가 |
| GENERATIVE_UI_MODEL | `claude-haiku-5.5` (Codespace 토큰에서 접근 가능한 모델) | 표·숫자 응답에 쓰는 모델 |
| COPILOT_GITHUB_TOKEN 또는 GITHUB_TOKEN | Codespace 제공, 값 비공개 | 챗봇의 Copilot 연결에 사용. 별도 발급 불필요 |

## 실행
구현 후 `bash scripts/demo.sh`로 DB·품질 기준 대역과 앱을 시작한다. 앱은 포트 3000이며 `.scratch/app.log`에서 시작 로그를 확인한다.

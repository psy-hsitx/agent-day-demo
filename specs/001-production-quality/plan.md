# 구현 계획: 생산 품질 대시보드

**브랜치**: `proto/production-quality` | **날짜**: 2026-12-15 | **명세**: [spec.md](spec.md)

## 요약

한 화면에서 품질 요약과 배치 목록을 보여 준다. 담당자는 위험 배치를 골라 이유를 보고 시정조치를 등록하거나 고친다. 오른쪽 아래 챗봇은 같은 배치 데이터로 답하되 조치 원문에는 접근하지 않는다. 지표와 위험 조건은 코드에 다시 적지 않고, 모의 API의 검증된 정의를 대시보드와 챗봇이 함께 사용한다.

## 기술 구성

| 항목 | 계획 |
|---|---|
| 플랫폼 | 기존 Codespace 안의 웹 앱. Node.js 22 이상, Yarn workspaces, Next.js 16.5.1 App Router, TypeScript 6.0.3 |
| 의존성 | 기존 React 19.3.1, pg 8.23.1 및 Zod 4.6.7. 챗봇은 `@json-render/core` 및 `@json-render/react` 0.24.0과 Codespace 런타임 프로토콜에 맞는 `@microsoft/copilot-sdk` 2.0.13 사용 |
| 저장소 | PostgreSQL 17.12에 원본 17개 열과 시정조치 기록. WireMock 3.13.2가 품질 기준 제공 |
| 화면 | 기존 `@repo/ui` 카드·표·배지·폼·버튼과 토큰. 화면과 챗봇 표를 한 페이지 20행으로 제한. 1280px·390px에서 페이지 전체가 가로로 밀리거나 기능이 가려지지 않도록 배치 |
| 범위 | 3,240개 배치, 단일 대시보드, 배치당 조치 한 건. 로그인 연동·이메일·엑셀 다운로드 제외 |
| 검증 | 새 테스트 스위트 없이 빌드·타입·린트와 [시연 확인 절차](quickstart.md)로 검증 |

## 헌장 확인

설계 전후 확인: 승인 전에는 계획 자료만 변경한다. 기존 앱을 확장하고 실제 사내 기준 시스템 대신 WireMock을 사용한다. 화면은 기존 디자인 시스템으로 구성하며, 파일에서 확인할 수 없는 원본 값과 의미를 추가하지 않는다. 챗봇은 읽기 전용 DB 계정과 승인된 데이터 도구만 사용한다. 예외 없음.

## 구조

```text
specs/001-production-quality/
  spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
  contracts/interfaces.md
app/src/
  app/                      대시보드, 폼 저장, 챗봇 및 표 페이지 API
  config/env.ts             DB, 모의 품질 기준, Copilot 설정
  lib/                      집계 및 위험 조건, 시정조치, 챗봇 읽기 및 화면 생성
ui/src/components/          기존 UI와 새 챗봇·응답 블록
data/                       제공된 원본 CSV
db/init/                    읽기 전용 계정, 테이블 정의 및 CSV 적재
mocks/api/                  품질 기준 WireMock 응답 및 매핑
scripts/demo.sh              대역과 앱 실행
```

### 작은 화면과 저장 동작

- 요약 카드 아래 배치 목록과 위험 필터를 둔다. 페이지를 이동해도 필터를 유지한다. 좁은 화면에서는 요약 카드와 선택한 조치 양식을 세로로 배치한다.
- 위험 이유를 색에만 맡기지 않고 텍스트로 표시한다. 측정값은 소수 둘째 자리까지 표시하되 비교는 반올림 전 값으로 한다.
- 처음 열 때 양식의 기본 상태는 `등록`이다. 승인 단계 없이 세 상태를 선택할 수 있고 삭제 기능은 없다. 저장이 실패하면 입력을 유지하고 실패를 알린다.
- 품질 기준 오류는 화면에 표시하고 새 수치나 위험 판정을 추측하지 않는다. 조치 저장은 실패했을 때 성공으로 표시하지 않는다.

자세한 근거는 [research.md](research.md), 데이터는 [data-model.md](data-model.md), 경계와 오류는 [인터페이스 계약](contracts/interfaces.md)을 참조한다.

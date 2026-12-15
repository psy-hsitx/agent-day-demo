---
description: "생산 품질 대시보드 구현 작업"
---

# 구현 작업: 생산 품질 대시보드

**입력**: [명세](spec.md), [계획](plan.md), [설계 근거](research.md), [데이터 모델](data-model.md), [인터페이스 계약](contracts/interfaces.md), [시연 확인](quickstart.md)

**시작 조건**: Q-002 계획 승인. `[P]`는 선행 조건을 충족한 뒤 같은 단계의 다른 파일 작업과 동시에 진행할 수 있음을 뜻한다.

## 1단계: 실행 설정

- [ ] T001 `compose.yaml`과 `scripts/demo.sh`에서 PostgreSQL·WireMock의 준비 확인, 원본 CSV 마운트, Codespace 앱 실행을 구성한다.
- [ ] T002 [P] `app/.env.example`과 `app/src/config/env.ts`에 모의 기준 URL, 앱 및 챗봇 DB 연결, Codespace Copilot 모델 설정을 정의한다. 챗봇 설정 누락을 챗봇에서만 오류로 알린다.

## 2단계: 공통 기반

- [ ] T003 `db/init/000-readonly-role.sql`, `db/init/001-schema.sql`에 읽기 전용 역할과 권한, 테이블 및 제약을 정의한다. [데이터 모델의 배치 열](data-model.md#postgresql): `production_batches.batch_id`, `production_batches.production_volume`, `production_batches.production_cost`, `production_batches.supplier_quality`, `production_batches.delivery_delay`, `production_batches.defect_rate`, `production_batches.quality_score`, `production_batches.maintenance_hours`, `production_batches.downtime_percentage`, `production_batches.inventory_turnover`, `production_batches.stockout_rate`, `production_batches.worker_productivity`, `production_batches.safety_incidents`, `production_batches.energy_consumption`, `production_batches.energy_efficiency`, `production_batches.additive_process_time`, `production_batches.additive_material_cost`, `production_batches.defect_status`. [데이터 모델의 조치 열](data-model.md#postgresql): `corrective_actions.batch_id`, `corrective_actions.problem_text`, `corrective_actions.action_text`, `corrective_actions.status`.
- [ ] T004 `db/init/002-load.sql`에서 `data/manufacturing_defect_dataset.csv`의 17개 열을 `COPY`로 적재한다. `psql`에서 3,240행과 고유 배치 번호를 확인한다.
- [ ] T005 [P] `mocks/api/mappings/quality-standards.json`과 `mocks/api/__files/quality-standards.json`에 계약과 Q-001의 지표·위험 조건을 구현한다.
- [ ] T006 [P] `app/src/lib/quality-standards.ts`에서 API 응답과 허용 연산·열·조건을 검증하고 `app/src/lib/quality-query.ts`에서 목록·요약·챗봇이 공유할 위험 조건을 생성한다.

## 3단계: US1 품질 현황 (P1, 최소 시연)

**독립 확인**: CSV에서 별도로 계산한 지표 세 개와 화면 표시가 일치하며, 지원하지 않는 집계가 계산되지 않는다.

- [ ] T007 [US1] `app/src/lib/quality-summary.ts`에서 검증된 정의에 따라 DB 평균·개수·합계를 구하고 반올림 전 값으로 경고를 판정한다.
- [ ] T008 [P] [US1] `app/src/components/quality-summary.tsx`에 이름·값·단위·기준·경고 및 기준 오류를 디자인 시스템 카드로 표현한다.
- [ ] T009 [US1] `app/src/app/page.tsx`에서 기준을 읽고 요약을 표시하며 빈 결과와 실패를 알린다.

## 4단계: US2 위험 배치 (P1)

**독립 확인**: 위험만 켜면 조건에 맞는 행과 위험 이유만 나오고 페이지를 넘겨도 필터가 유지된다.

- [ ] T010 [US2] `app/src/lib/production-batches.ts`에서 배치·조치 상태를 조회하고 위험 필터, 실패 처리 및 고정 순서의 페이지 결과를 구현한다.
- [ ] T011 [P] [US2] `app/src/components/batch-list.tsx`에서 목록, 위험 이유, 필터와 페이지 버튼을 구현한다. `ui/src/components/table/pagination.tsx`를 재사용할 때 필터 유지와 다음 페이지 이동을 보장한다.
- [ ] T012 [US2] `app/src/app/page.tsx`에서 배치 목록과 주소의 필터·페이지를 연결한다.

## 5단계: US3 시정조치 (P2)

**독립 확인**: 배치에 조치를 저장하고 수정한 뒤 새로고침해 변경된 한 건을 확인한다.

- [ ] T013 [US3] `app/src/lib/corrective-actions.ts`와 `app/src/app/actions.ts`에서 [조치 제약](data-model.md#postgresql) `corrective_actions.batch_id`, `corrective_actions.problem_text`, `corrective_actions.action_text`, `corrective_actions.status`를 적용해 한 건을 조회·등록·수정하고 저장 오류를 반환한다.
- [ ] T014 [P] [US3] `app/src/components/corrective-action-form.tsx`에서 디자인 시스템 양식과 저장 결과를 표시한다.
- [ ] T015 [US3] `app/src/app/page.tsx`와 `app/src/components/batch-list.tsx`에서 선택한 배치의 양식을 연결하고 저장 후 같은 배치의 상태를 갱신한다.

## 6단계: US4 데이터 챗봇 (P3)

**독립 확인**: 위험 배치 개수와 미완료 배치 표가 DB와 일치하고 두 번째 표 페이지가 첫 페이지와 다르며 조치 원문은 읽지 못한다.

- [ ] T016 [US4] `app/package.json`, `ui/package.json`, `app/next.config.mjs`에 계획의 SDK 및 렌더러 버전을 고정하고 SDK 서버 실행을 설정한다.
- [ ] T017 [P] [US4] `app/src/lib/readonly-db.ts`, `app/src/lib/saved-queries.ts`, `app/src/lib/ui-notes.ts`에서 별도 풀·읽기 전용 조회·쿼리 ID 저장·품질 의미를 구성한다. 승인한 필드와 매개변수만 사용하고 위험 로직은 공통 모듈을 따른다.
- [ ] T018 [P] [US4] `ui/src/components/generative-catalog/index.ts`, `ui/src/components/generative-view/index.tsx`, `ui/src/components/chat-widget/index.tsx`에 허용된 화면 블록, 표 페이지 버튼, 오른쪽 아래 채팅을 구현한다.
- [ ] T019 [US4] `app/src/lib/generate-ui.ts`와 `app/src/app/api/chat/route.ts`에서 배치 조회 도구만 연결하고 최근 질문을 반영한다. 응답 화면을 검증하고 모델의 숫자 대신 DB 결과를 붙인다.
- [ ] T020 [US4] `app/src/app/api/rows/route.ts`에서 유효한 질의 ID와 페이지를 받아 DB 페이지를 제공한다. `app/src/app/layout.tsx`에서 채팅을 연결한다.

## 7단계: 검증과 인계

- [ ] T021 [P] `docs/ARCHITECTURE.md`와 `docs/FEATURE_MAP.md`를 실제 실행 설정과 구현된 흐름에 맞춘다.
- [ ] T022 `specs/001-production-quality/quickstart.md`에 따라 Codespace에서 빌드·타입·린트를 확인하고 서비스, 원본 데이터, 4개 기능, 화면 너비, 챗봇 읽기 권한을 시연한다.
- [ ] T023 구현 브랜치를 커밋·푸시한 뒤 병합하지 않은 검토용 PR을 열고 `.scratch/handback.md`로 인계한다.

## 순서와 병렬 작업

실행 설정 → 공통 기반 → US1 요약 → US2 목록 → US3 조치 → US4 챗봇 → 검증과 인계 순서다. US2는 공통 위험 조건이 필요하며 US3는 목록에서 배치를 고른다. US4는 두 테이블과 공통 위험 조건을 사용한다.

| 사용자 이야기 | 병렬 작업 예 |
|---|---|
| US1 | 집계 쿼리(T007)와 카드(T008)를 같은 계약으로 만든 뒤 페이지에서 연결 |
| US2 | 목록 질의(T010)와 표·필터(T011)를 따로 만든 뒤 페이지에 연결 |
| US3 | 저장 로직(T013)과 양식(T014)을 확정된 입력 구조로 따로 만든 뒤 연결 |
| US4 | 버전 고정 후 읽기 경계(T017)와 표시 블록(T018)을 따로 만든 뒤 API에 연결 |

첫 시연은 품질 요약부터 확인하고 나머지 기능을 순서대로 붙인다. 한 번의 승인된 구현 작업 안에서 네 기능을 모두 마무리한다.

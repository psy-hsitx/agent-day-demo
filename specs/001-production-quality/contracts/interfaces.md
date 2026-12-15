# 화면 및 API 계약

## 모의 품질 기준

`GET /quality-standards`는 `kpis`와 `batchRiskRules`를 반환한다.

- `kpis[]`: `id`, `name`, `operation` (`average`, `count`, `sum`), `target`, `unit`, `warning: { comparator, threshold }`. 집계 대상은 명시적으로 허용한 품질 수치 열 또는 배치 집합이다. `average`와 `sum`은 수치 열만, `count`는 배치 수나 위험 배치 수를 받는다.
- `batchRiskRules[]`: `field`, `comparator`, `threshold`, `reason`. `field`는 `defect_rate` 또는 `quality_score`; `comparator`는 `gte` 또는 `lt`이며 위험 조건 중 하나라도 참이면 위험이다.
- 초기 시연 정의: 평균 `defect_rate` `gte 4` (개/1,000개), 평균 `quality_score` `lt 70` (점), 위험 배치 수 `gte 1` (건). 배치 위험 조건은 `defect_rate gte 4` 또는 `quality_score lt 70`.
- 지원하지 않는 집계나 잘못된 조건은 계산하지 않고 기준 오류를 표시한다. 모의 API에 연결할 수 없을 때도 기준 없이 계산하지 않는다.

## 담당자 화면

- `GET /`: 요약과 배치 목록. `risk=1`은 위험만, `page`는 1부터 시작한다. 배치 번호 순서로 표시하고 위험 이유·불량률·품질 점수·조치 상태를 제공한다.
- 선택한 배치의 양식은 문제, 조치, 상태를 받는다. 요청에서 넘긴 배치 번호와 입력을 서버가 검증한 후 그 배치의 기록 하나만 저장한다. 존재하지 않는 배치, 잘못된 값, DB 오류는 저장 실패를 표시한다.

## 챗봇

- `POST /api/chat`: `{ question, history }`를 검증하며 최근 질문은 최대 6개까지 받는다. 서버가 승인된 질의 도구로 읽은 결과를 검증된 화면 정의로 반환한다. 빈 목록·지원하지 않는 질문은 명시하고 연결 실패에는 오류를 알린다.
- 응답 블록: Stack, Card, Metric, Badge, Text, DataTable. 표는 모델이 준 SQL을 브라우저로 보내지 않고 서버에서 보관하는 질의 ID만 받는다.
- `GET /api/rows?id=…&page=…`: 표의 `rows`, 전체 `total`, 조회한 `page`를 반환한다. `page`는 1부터 시작하며 한 페이지 최대 20행이다. 잘못된 인수는 400, 만료 또는 누락된 ID는 404로 응답한다.
- 모델 도구는 배치 품질 수치·위험과 시정조치 건수·진행 상태만 읽는다. 원문과 연락처, 비밀 값은 보낼 수 없고, 쓰기 도구는 없다.

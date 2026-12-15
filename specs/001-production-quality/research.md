# 설계 결정

| 결정 | 근거 | 다른 방법 |
|---|---|---|
| 기존 App Router 서버 화면과 `pg` 풀을 사용한다. 목록의 필터·페이지는 주소에 유지하고 SQL에서 고정 순서로 페이지를 가져온다. | [Next.js 데이터 조회](https://nextjs.org/docs/app/getting-started/fetching-data). 서버가 DB 값으로 화면을 만들고, 기존 `ui/`의 표·페이지 버튼을 재사용할 수 있다. | 3,240행을 브라우저에 전송해 필터링하면 서버와 브라우저 판정이 따로 생긴다. |
| 기존 WireMock에 기준 정의를 추가한다. 스키마로 연산·대상·조건을 검증한 다음 검증된 열·연산만 SQL에 매핑하고 값은 매개변수로 바인딩한다. | [WireMock Docker](https://wiremock.org/docs/standalone/docker/), [node-postgres 매개변수](https://node-postgres.com/features/queries). 하나의 배치 위험 조건을 목록과 지표와 챗봇이 공유한다. | 화면 코드마다 기준을 직접 적으면 모의 API 정의 변경을 따르지 못한다. |
| 챗봇 DB 계정에 배치의 허용 열과 시정조치의 배치 번호·상태에만 읽기 권한을 준다. 읽기 전용 트랜잭션, 문장 시간 제한과 제한된 질의 도구를 함께 쓴다. | [PostgreSQL 권한](https://www.postgresql.org/docs/17/sql-grant.html), [읽기 전용 트랜잭션](https://www.postgresql.org/docs/17/sql-set-transaction.html). 조치 원문을 생성 모델에 전달할 수 없게 한다. | 공용 앱 계정이나 임의 SQL을 모델에 허용하는 대신 검증된 선택지로 질의를 구성한다. |
| Copilot SDK에서 품질 읽기 도구만 열고 JSON Render를 기존 UI 블록에 연결한다. 결과를 화면에 붙일 때 숫자와 표는 검증된 DB 결과로 채우며, 표는 저장된 질의 ID로 페이지를 불러온다. | [Copilot SDK 도구 구성](https://github.com/microsoft/copilot-sdk/blob/main/docs/features/changing-tools.md), [JSON Render](https://github.com/vercel-labs/json-render). 대화 맥락에 맞는 표·숫자 응답이 가능하되 DB 값을 모델이 임의로 바꿀 수 없다. | 원시 표 전체를 모델에 보내거나 브라우저에 SQL을 넘기지 않는다. 주소로도 조치 원문을 조회할 수 없다. |

배치 요약 값은 원본에서 독립 집계한 평균 불량률 약 2.75개/1,000개, 평균 품질 점수 약 80.13점, 위험 배치 1,338건이다. 이는 검증용 기대값이지 앱에 넣을 상수가 아니다.

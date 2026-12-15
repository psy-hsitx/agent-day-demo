# 데이터 모델

## PostgreSQL

**`production_batches`** — CSV 한 행당 한 레코드. `batch_id`는 적재 순서대로 부여하는 정수 기본 키다. 원본 열 17개를 이름만 snake_case로 바꿔 저장하고 값은 반올림하지 않는다. 데이터 사전이 없는 열의 뜻이나 단위는 추가하지 않는다.

| 타입 | CSV 열 |
|---|---|
| `integer NOT NULL` | `ProductionVolume`, `DeliveryDelay`, `MaintenanceHours`, `SafetyIncidents`, `DefectStatus` |
| `numeric NOT NULL` | `ProductionCost`, `SupplierQuality`, `DefectRate`, `QualityScore`, `DowntimePercentage`, `InventoryTurnover`, `StockoutRate`, `WorkerProductivity`, `EnergyConsumption`, `EnergyEfficiency`, `AdditiveProcessTime`, `AdditiveMaterialCost` |

**`corrective_actions`** — `batch_id`는 기본 키이자 `production_batches`를 참조하는 외래 키이다. 배치가 없으면 저장하지 않는다. `problem_text`, `action_text`는 공백만으로 저장할 수 없는 텍스트, `status`는 `registered`, `in_progress`, `completed` 중 하나다. 연결된 조치가 없으면 `미등록`으로 표시하되 이 값을 DB에 조치로 저장하지 않는다. 챗봇 읽기 계정은 이 표의 `batch_id`, `status`만 읽는다.

## 품질 기준 정의

모의 API가 이름, 연산, 대상 항목, 단위, 경고 기준을 포함한 요약 지표와 개별 배치의 위험 조건을 반환한다. 위험과 경고는 판정값으로 DB에 따로 저장하지 않는다. 비교 연산과 지표의 대상은 [인터페이스 계약](contracts/interfaces.md)에 따라 검증한다.

export const uiNotes = [
  'A batch is one CSV row; batch_id is its assigned number. There is no date or line.',
  'defect_rate is defects per 1,000 items, never percent. quality_score is points. production_volume is items.',
  'riskOnly uses the current approved mock standards: any active rule makes the batch risky. Do not reinterpret risk or use DefectStatus.',
  'One corrective action per batch. registered = 등록, in_progress = 진행 중, completed = 완료; no_record = 미등록.',
  'not_completed includes unregistered batches. any_record means only batches with a recorded corrective action.',
  'Count corrective actions with filters.actionStatus = any_record or a specific requested status.',
  'Action or problem text, date, and line are not accessible. Do not infer them.',
];

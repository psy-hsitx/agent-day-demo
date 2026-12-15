# Codespace 시연 확인

계획 승인 후 구현이 끝난 상태에서 실행한다. Codespace의 Docker, Node.js, Yarn 및 기존 Copilot 인증을 사용한다. 별도 키를 요청하지 않는다.

```sh
bash scripts/demo.sh
docker compose ps
yarn build
yarn check-types
yarn lint
curl -fsS http://localhost:3000/
curl -fsS http://localhost:8080/quality-standards
docker compose exec -T db psql -U app -d app -c 'SELECT count(*) FROM production_batches'
```

1. **F-01 품질 요약**: 3,240행, 평균 불량률 약 2.75개/1,000개, 평균 품질 점수 약 80.13점, 위험 배치 1,338건이다. 위험 배치 수만 경고다. `psql`에서 원본 열로 각각 대조한다. 별도의 시연 확인에서 API에 지원하지 않는 집계를 돌려주면 계산 오류가 표시되는지 본 뒤 기준을 복구한다.
2. **F-02 배치 목록**: 위험만 켜고 다음 페이지에서도 필터가 유지되는지 확인한다. 불량률 4 이상 또는 품질 점수 70 미만인 배치만 남고 그 이유가 보인다. 1280px와 390px에서 목록·조치·챗봇을 각각 연다.
3. **F-03 시정조치**: 시연용 문제와 조치를 입력하고 등록한다. 같은 배치를 열어 조치 내용과 상태를 수정한다. 새로고침과 DB 조회 후에 수정된 한 건이 같은 배치에 남는지 확인한다.
4. **F-04 챗봇**: `/api/chat`에서 “위험 배치는 몇 건이야?”와 “조치가 완료되지 않은 위험 배치를 표로 보여 줘”를 각각 질문한다. `psql` 결과와 숫자를 대조하고 `/api/rows`로 다음 페이지가 다른 행을 주는지 확인한다. 조치 원문은 받지 않는다.
5. **DB 권한**: `app_readonly`로 각 테이블의 승인된 열만 읽히고 조치 원문 및 쓰기 명령이 거부되는지 확인한다. 시연 중 추가한 임시 조치는 검증 후 앱 DB 계정으로 정리한다.

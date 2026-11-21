-- url_reputation 한 행(URL당 1행)에 1차·URL 모델·JS(deep)·클로킹 결과를 모두 저장한다.
-- 001 다음에 자동 실행된다(볼륨이 비어 있을 때). 이미 만들어진 DB에는 한 번 직접 실행한다:
--   Get-Content db/init/002_url_reputation_all_results.sql | docker compose exec -T mysql sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'
--
-- 악성 여부 칼럼: NULL = 아직 검사 안 함(또는 판정 불가), 0 = 정상, 1 = 악성
-- is_malicious = 아래 4개 중 하나라도 1이면 1

ALTER TABLE url_reputation
    MODIFY result_json JSON NULL COMMENT '1차(외부 API) 응답 전체. 추가검사만 먼저 들어온 URL이면 NULL',
    ADD COLUMN api_malicious       TINYINT(1) NULL COMMENT '1차 외부 API 악성 여부' AFTER recheck_required,
    ADD COLUMN url_model_malicious TINYINT(1) NULL COMMENT 'URL 모델: 입력 URL 또는 리다이렉트 후 최종 URL 피싱' AFTER api_malicious,
    ADD COLUMN deep_malicious      TINYINT(1) NULL COMMENT 'JS 정적 suspicious 또는 JS 동적 phishing' AFTER url_model_malicious,
    ADD COLUMN cloaking_malicious  TINYINT(1) NULL COMMENT '클로킹 verdict = difference' AFTER deep_malicious,
    ADD COLUMN url_model_json      JSON       NULL COMMENT '{"input": 입력 URL 결과, "final": 최종 URL 결과}' AFTER result_json,
    ADD COLUMN deep_json           JSON       NULL COMMENT 'deep 결과 (URL 모델 부분 제외: 방문, JS 정적, JS 동적)' AFTER url_model_json,
    ADD COLUMN cloaking_json       JSON       NULL COMMENT '클로킹 결과 전체' AFTER deep_json;

-- 기존 행: 지금까지의 is_malicious는 1차(외부 API) 판정뿐이므로 api_malicious로 옮긴다
UPDATE url_reputation
SET api_malicious = is_malicious
WHERE result_json IS NOT NULL AND api_malicious IS NULL;

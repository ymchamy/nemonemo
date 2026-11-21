-- mysql 컨테이너가 처음 생성될 때(볼륨이 비어 있을 때)만 자동 실행된다.
-- 이미 만들어진 DB에 반영하려면 직접 실행하거나 볼륨을 지우고 다시 올린다.

CREATE TABLE IF NOT EXISTS url_reputation (
    id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    url              VARCHAR(2048)   NOT NULL,
    url_hash         CHAR(64)        NOT NULL,              -- SHA-256(url)
    is_malicious     TINYINT(1)      NOT NULL,              -- 1 = 악성, 0 = 정상
    threat_type      VARCHAR(100)    NULL,                  -- 탐지된 위협 유형 (정상이면 NULL)
    source           VARCHAR(100)    NOT NULL,              -- 탐지한 검사 출처
    result_json      JSON            NOT NULL,              -- /api/scan 응답 전체
    checked_at       DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- UTC
    recheck_required TINYINT(1)      NOT NULL,              -- 1 = 재검사, 0 = 저장된 결과 사용
    PRIMARY KEY (id),
    UNIQUE KEY uq_url_hash (url_hash),
    KEY idx_recheck (is_malicious, recheck_required, checked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

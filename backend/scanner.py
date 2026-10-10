from dataclasses import dataclass
from typing import Optional


class ScanUnavailable(Exception):
    pass


@dataclass(frozen=True)
class ScanResult:
    is_malicious: bool
    threat_type: Optional[str]
    source: str


def inspect_url(url: str) -> ScanResult:
    # 검사 엔진을 결정한 뒤 이 함수 내부를 구현합니다.
    #
    # 검사 성공 시 반환할 형태:
    # ScanResult(
    #     is_malicious=실제_검사_결과,
    #     threat_type=실제_위협_종류_또는_None,
    #     source="실제_검사_엔진_이름",
    # )
    #
    # 외부 API 실패나 시간 초과는 ScanUnavailable로 변환합니다.
    raise ScanUnavailable("검사 엔진이 아직 연결되지 않았습니다.")
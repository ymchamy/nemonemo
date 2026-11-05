"""Offline URL lexical features; Python 3.10+, standard library only.

Usage:
    python url_string_features.py --input dataset_B_05_2020.csv --output url_lexical.csv

Import:
    from url_string_features import extract_features, FEATURE_COLUMNS
    features = extract_features("https://example.com/login?id=123")

Only the source CSV's url and status columns are read as data. Every lex_ feature
is recalculated from url. There is no HTTP, DNS, WHOIS, external vocabulary,
Public Suffix List, label-based fitting, or percent-decoding of the whole URL.
The schema intentionally differs from dataset_B's original feature definitions.
"""

import argparse
import csv
import hashlib
import ipaddress
import json
import math
import re
from collections import Counter
from itertools import groupby
from pathlib import Path
from urllib.parse import SplitResult, urlsplit

SCHEMA_VERSION = "url-lexical-v1"
SYMBOLS = {
    "dot": ".", "hyphen": "-", "at": "@", "question": "?",
    "ampersand": "&", "pipe": "|", "equal": "=", "underscore": "_",
    "tilde": "~", "percent": "%", "slash": "/", "star": "*",
    "colon": ":", "comma": ",", "semicolon": ";", "dollar": "$",
    "space": " ", "backslash": "\\", "hash": "#", "plus": "+",
}
TOKEN_PATTERN = re.compile(r"[A-Za-z0-9]+")
PERCENT_PATTERN = re.compile(r"%[0-9A-Fa-f]{2}")
SCHEME_PATTERN = re.compile(r"^[A-Za-z][A-Za-z0-9+.-]*:")


def _ratio(numerator, denominator):
    return numerator / denominator if denominator else 0.0


def _entropy(value):
    counts = Counter(value)
    return -sum((n / len(value)) * math.log2(n / len(value))
                for n in counts.values()) if value else 0.0


def _max_run(value):
    return max((sum(1 for _ in group) for _, group in groupby(value)), default=0)


def _parse(url):
    # Parsing may normalize scheme/hostname casing and discard leading controls;
    # raw-string features always use the unchanged original input.
    candidate = url.lstrip("".join(chr(i) for i in range(33)))
    scheme_match = SCHEME_PATTERN.match(candidate)
    # Host:port strings are common without a scheme. Do not mistake their host
    # for a scheme; other explicit schemes such as mailto: retain their meaning.
    host_port = re.match(r"^[^/?#:@]+:[0-9]+(?:[/?#]|$)", candidate)
    dotted_host_port = re.match(r"^(?:[^/?#:@]+\.[^/?#:@]+|localhost):[^/]*", candidate, re.I)
    userinfo = re.match(r"^[^/?#:@]+:[^/?#@]*@[^/?#]+", candidate)
    opaque_scheme = bool(scheme_match and scheme_match[0][:-1].lower() in {
        "mailto", "data", "tel", "urn", "javascript", "about", "file",
    })
    # With no ://, dotted-host:port and user:pass@host are treated as bare
    # authorities, except for the explicitly preserved URI schemes above.
    explicit_hierarchical_scheme = re.match(r"^[A-Za-z][A-Za-z0-9+.-]*://", candidate)
    bare_authority = not explicit_hierarchical_scheme and not opaque_scheme and (
        host_port or dotted_host_port or userinfo
    )
    if not candidate.startswith("//") and (not scheme_match or bare_authority):
        candidate = "//" + candidate
    try:
        parsed = urlsplit(candidate)
        hostname = parsed.hostname or ""
    except ValueError:
        return SplitResult("", "", "", "", ""), "", 1
    return parsed, hostname, 0


def _extract(url):
    if not isinstance(url, str):
        raise TypeError("url must be a string; missing values must be handled explicitly")
    values, descriptions = {}, {}

    def add(name, value, description):
        key = "lex_" + name
        values[key] = value
        descriptions[key] = description

    parsed, hostname, parse_error = _parse(url)
    components = {
        "url": url, "hostname": hostname, "path": parsed.path,
        "query": parsed.query, "fragment": parsed.fragment,
    }
    for name, value in components.items():
        add(name + "_length", len(value), name + "의 문자 수(바이트 수 아님)")
    for name, symbol in SYMBOLS.items():
        add("count_" + name, url.count(symbol), "URL 원문에서 " + repr(symbol) + " 문자 개수")

    digit_count = sum("0" <= c <= "9" for c in url)
    upper_count = sum("A" <= c <= "Z" for c in url)
    non_ascii = sum(ord(c) > 127 for c in url)
    host_digits = sum("0" <= c <= "9" for c in hostname)
    add("url_digit_count", digit_count, "URL 원문의 ASCII 숫자 개수")
    add("url_digit_ratio", _ratio(digit_count, len(url)), "URL 원문의 ASCII 숫자 비율")
    add("hostname_digit_ratio", _ratio(host_digits, len(hostname)), "호스트의 ASCII 숫자 비율")
    add("url_uppercase_ratio", _ratio(upper_count, len(url)), "URL 원문의 ASCII 대문자 비율")
    add("url_non_ascii_ratio", _ratio(non_ascii, len(url)), "URL 원문의 비ASCII 문자 비율")
    add("url_whitespace_count", sum(c.isspace() for c in url), "URL 원문의 공백류 문자 개수")
    add("has_control_char", int(any(ord(c) < 32 or ord(c) == 127 for c in url)), "ASCII 제어문자 존재 여부")

    add("parse_error", parse_error, "URL 구조 분석 실패 여부; 실패하면 구조 기반 특징은 빈 값 기준")
    add("has_hostname", int(bool(hostname)), "파싱한 hostname 존재 여부; DNS 유효성 검사 아님")
    add("is_http", int(parsed.scheme == "http"), "명시된 스킴이 http인지 여부")
    add("is_https", int(parsed.scheme == "https"), "명시된 스킴이 https인지 여부; 인증서 검증 아님")
    add("has_userinfo", int("@" in parsed.netloc), "authority 안에 사용자 정보 구분자 @ 존재 여부")
    authority_host = parsed.netloc.rsplit("@", 1)[-1]
    if authority_host.startswith("["):
        has_port = bool(re.search(r"\]:", authority_host))
    else:
        has_port = ":" in authority_host
    invalid_port = 0
    try:
        port = parsed.port
        invalid_port = int(has_port and port is None)
    except ValueError:
        invalid_port = 1
    add("has_explicit_port", int(has_port), "호스트 뒤 포트 구분자 존재 여부; IPv6 내부 콜론 제외")
    add("invalid_port", invalid_port, "명시된 포트가 비어 있거나 정수 0~65535가 아닌 경우")
    add("has_query", int("?" in url.split("#", 1)[0]), "fragment 앞에 쿼리 구분자 ? 존재 여부")
    add("has_fragment", int("#" in url), "fragment 구분자 # 존재 여부")

    ip_version = 0
    try:
        ip_version = ipaddress.ip_address(hostname).version
    except ValueError:
        pass
    add("hostname_is_ipv4", int(ip_version == 4), "호스트가 표준 IPv4 리터럴인지 여부; 조회 없음")
    add("hostname_is_ipv6", int(ip_version == 6), "호스트가 표준 IPv6 리터럴인지 여부; 조회 없음")
    labels = [part for part in hostname.split(".") if part]
    add("hostname_label_count", len(labels), "점으로 나눈 비어 있지 않은 호스트 요소 수; 서브도메인 수 아님")
    add("hostname_hyphen_count", hostname.count("-"), "호스트의 하이픈 개수")
    add("hostname_has_empty_label", int(".." in hostname or hostname.startswith(".")), "호스트 중간/선두의 빈 점 구분 요소 존재 여부")
    add("hostname_trailing_dot", int(hostname.endswith(".")), "호스트가 점으로 끝나는지 여부")
    add("has_punycode_label", int(any(part.startswith("xn--") for part in labels)), "호스트 요소가 xn--로 시작하는지 여부; IDNA 검증 아님")
    add("path_segment_count", sum(bool(part) for part in parsed.path.split("/")), "비어 있지 않은 슬래시 구분 경로 요소 수")
    add("query_part_count", sum(bool(part) for part in parsed.query.split("&")), "비어 있지 않은 & 구분 쿼리 조각 수; 중복 키 보존")
    add("path_has_extension", int(bool(re.search(r"\.[A-Za-z0-9]+$", parsed.path.rsplit("/", 1)[-1]))), "마지막 경로 요소가 점+ASCII 영숫자 확장자로 끝나는지 여부")

    escapes = PERCENT_PATTERN.findall(url)
    add("percent_escape_count", len(escapes), "유효한 %HH 표기의 개수; 전체 URL은 디코딩하지 않음")
    add("invalid_percent_count", url.count("%") - len(escapes), "% 뒤에 16진수 두 자리가 없는 표기의 개수")
    delimiters = "/?:@&=#\\"
    add("encoded_delimiter_count", sum(chr(int(item[1:], 16)) in delimiters for item in escapes), "1회 디코딩 시 / ? : @ & = # 또는 역슬래시가 되는 %HH 개수")

    for name in ("url", "hostname", "path"):
        tokens = TOKEN_PATTERN.findall(components[name])
        lengths = [len(token) for token in tokens]
        prefix = name + "_token_"
        add(prefix + "count", len(lengths), name + "의 ASCII 영숫자 연속 토큰 수")
        add(prefix + "min_length", min(lengths, default=0), name + "의 최소 토큰 길이; 토큰이 없으면 0")
        add(prefix + "max_length", max(lengths, default=0), name + "의 최대 토큰 길이; 토큰이 없으면 0")
        add(prefix + "mean_length", _ratio(sum(lengths), len(lengths)), name + "의 평균 토큰 길이; 토큰이 없으면 0")

    for name in ("url", "hostname"):
        value = components[name]
        add(name + "_max_char_run", _max_run(value), name + "에서 동일 문자의 최대 연속 길이; 대소문자 구분")
        add(name + "_entropy", _entropy(value), name + " 문자 빈도의 Shannon 엔트로피(log2); 대소문자 구분")
    add("url_unique_char_ratio", _ratio(len(set(url)), len(url)), "URL 원문 고유 문자 수 / 전체 문자 수")
    return values, descriptions


def extract_features(url):
    """Return ordered numeric features. No network, file reads, or label access."""
    return _extract(url)[0]


FEATURE_DESCRIPTIONS = _extract("")[1]
FEATURE_COLUMNS = tuple(FEATURE_DESCRIPTIONS)


def build_csv(input_path, output_path):
    """Preserve row order, raw URLs, labels, and duplicates; write a new CSV."""
    input_path, output_path = Path(input_path), Path(output_path)
    if input_path.resolve() == output_path.resolve():
        raise ValueError("Input and output paths must be different")
    label_counts = Counter()
    unique_urls = set()
    first_values = None
    varying_features = set()
    parse_error_rows = empty_urls = invalid_port_rows = row_count = 0
    with input_path.open("r", encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        if not reader.fieldnames or not {"url", "status"}.issubset(reader.fieldnames):
            raise ValueError("Input CSV must contain url and status columns")
        with output_path.open("x", encoding="utf-8-sig", newline="") as destination:
            writer = csv.DictWriter(destination, fieldnames=["url", *FEATURE_COLUMNS, "status"])
            writer.writeheader()
            for row_number, row in enumerate(reader, start=2):
                url, status = row.get("url"), row.get("status")
                if url is None or status is None or None in row:
                    raise ValueError(f"Malformed CSV row {row_number}")
                features = extract_features(url)
                if first_values is None:
                    first_values = features
                varying_features.update(name for name in FEATURE_COLUMNS
                                        if features[name] != first_values[name])
                writer.writerow({"url": url, **features, "status": status})
                row_count += 1
                label_counts[status] += 1
                unique_urls.add(url)
                parse_error_rows += features["lex_parse_error"]
                invalid_port_rows += features["lex_invalid_port"]
                empty_urls += int(not url)
    return {
        "schema_version": SCHEMA_VERSION,
        "rows": row_count,
        "feature_count": len(FEATURE_COLUMNS),
        "column_count": len(FEATURE_COLUMNS) + 2,
        "label_counts": dict(label_counts),
        "duplicate_url_rows": row_count - len(unique_urls),
        "parse_error_rows": parse_error_rows,
        "invalid_port_rows": invalid_port_rows,
        "empty_url_rows": empty_urls,
        "constant_features": [name for name in FEATURE_COLUMNS
                              if first_values is not None and name not in varying_features],
        "source_sha256": hashlib.sha256(input_path.read_bytes()).hexdigest(),
        "output_sha256": hashlib.sha256(output_path.read_bytes()).hexdigest(),
        "features": FEATURE_DESCRIPTIONS,
        "notes": [
            "X는 lex_ 열만 사용하고, y는 status를 사용합니다. url은 원문 확인용입니다.",
            "기존 CSV 수치 특징은 사용하지 않았습니다. 이 버전의 추출기를 학습과 추론에 동일하게 사용하세요.",
            "외부 사전, Public Suffix List, 웹페이지, DNS, WHOIS를 사용하지 않습니다.",
            "URL을 percent-decode하지 않습니다. 토큰은 [A-Za-z0-9]+이며 URL 토큰에는 스킴도 포함됩니다.",
            "구조 분석에는 urllib.parse를 사용합니다. 스킴 없는 URL에는 파싱용 //만 덧붙입니다.",
            "스킴이 모호하면 :// 없는 dotted-host:port 및 user:pass@host를 호스트로 봅니다. mailto/data/tel/urn/javascript/about/file 스킴은 보존합니다.",
            "구조 파싱 실패 시 원문 특징은 유지하고 구조 특징은 빈 값 기준으로 계산하며 lex_parse_error=1입니다.",
            "빈 문자열은 0/빈 값 기반 특징으로 보존합니다. None 등 문자열 외 입력은 거부합니다.",
            "도메인 등록 경계, 정확한 서브도메인 개수, 브랜드 여부, 위험 TLD 여부는 계산하지 않습니다.",
            "레이블 매핑, 정규화, 학습/평가 분할은 하지 않았으며 원본 행 순서와 중복을 보존합니다.",
            "constant_features는 이 CSV에서 값이 일정한 열입니다. 모델 학습 시 상수 열 제거 여부는 학습 데이터에서 결정하세요.",
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    metadata_path = args.output.with_suffix(".metadata.json")
    if args.output.exists() or metadata_path.exists():
        parser.error("Output already exists; choose a new output path")
    summary = build_csv(args.input, args.output)
    with metadata_path.open("x", encoding="utf-8") as target:
        json.dump(summary, target, ensure_ascii=False, indent=2)
    print(json.dumps({key: value for key, value in summary.items() if key not in {"features", "notes"}}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

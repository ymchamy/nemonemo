"""Offline, standard-library PSL grouping for dataset partitioning.

This is a pure parser, not a DNS, ownership, or security lookup. The supplied
Public Suffix List must have a complete ICANN section. PRIVATE rules are
intentionally ignored: tenants such as a.github.io and b.github.io share the
github.io group, conservatively preventing shared-platform leakage.

Format: https://github.com/publicsuffix/list/wiki/Format
Hostname normalization uses Python's built-in IDNA 2003 codec, lowercase, and
removal of one terminal DNS root dot. It is not browser/WHATWG URL parsing or
IDNA 2008 validation. Underscores are accepted in hostname labels for existing
dataset compatibility; this parser does not certify DNS hostname syntax.
"""

import hashlib
import ipaddress
import re
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlsplit


PARSER_VERSION = "icann-psl-grouping-v1"
BEGIN_ICANN = "// ===BEGIN ICANN DOMAINS==="
END_ICANN = "// ===END ICANN DOMAINS==="
BEGIN_PRIVATE = "// ===BEGIN PRIVATE DOMAINS==="
LABEL_PATTERN = re.compile(r"^[a-z0-9_-]+$")


def _ascii_hostname(host):
    """Normalize labels without resolving the host or validating ownership."""
    try:
        normalized = host.encode("idna").decode("ascii").lower()
    except UnicodeError as exc:
        raise ValueError("Hostname cannot be normalized with the IDNA codec") from exc
    if normalized.endswith("."):
        normalized = normalized[:-1]
    if not normalized:
        raise ValueError("Hostname is empty")
    return normalized


def _domain_labels(host):
    labels = tuple(host.split("."))
    if any(not label or not LABEL_PATTERN.fullmatch(label) or len(label) > 63 for label in labels):
        raise ValueError("Hostname contains an empty or unsupported label")
    if len(host) > 253:
        raise ValueError("Hostname exceeds 253 characters")
    return labels


class RegisteredDomainResolver:
    """Resolve absolute HTTP(S) URLs to ICANN registrable-domain group keys.

    group_key(url) returns a lowercase ASCII registrable domain or
    ``ip:<canonical IPv4/IPv6 address>``. Malformed URLs, invalid ports,
    unsupported hostnames, and hosts with no label above their public suffix
    raise ValueError rather than silently receiving an incorrect group.
    """

    def __init__(self, psl_path):
        self.psl_path = Path(psl_path)
        raw = self.psl_path.read_bytes()
        self.source_sha256 = hashlib.sha256(raw).hexdigest()
        try:
            lines = raw.decode("utf-8-sig").splitlines()
        except UnicodeError as exc:
            raise ValueError("PSL must be UTF-8 text") from exc
        exact, wildcard, exceptions = set(), set(), set()
        inside = began = ended = False
        for number, line in enumerate(lines, start=1):
            stripped = line.strip()
            if stripped == BEGIN_ICANN:
                if began:
                    raise ValueError("PSL contains multiple ICANN sections")
                inside = began = True
                continue
            if stripped == END_ICANN:
                if not inside:
                    raise ValueError("PSL has an unmatched ICANN end marker")
                inside, ended = False, True
                continue
            if stripped == BEGIN_PRIVATE and inside:
                raise ValueError("PSL ICANN section is not closed before PRIVATE")
            if not inside or not stripped or stripped.startswith("//"):
                continue
            rule = stripped.split()[0]
            try:
                if rule == "*":
                    wildcard.add(())
                elif rule.startswith("*."):
                    wildcard.add(_domain_labels(_ascii_hostname(rule[2:])))
                elif rule.startswith("!"):
                    labels = _domain_labels(_ascii_hostname(rule[1:]))
                    if len(labels) < 2:
                        raise ValueError("Exception must contain at least two labels")
                    exceptions.add(labels)
                else:
                    exact.add(_domain_labels(_ascii_hostname(rule)))
            except ValueError as exc:
                raise ValueError(f"Invalid PSL rule on line {number}") from exc
        if not began or not ended or not (exact or wildcard or exceptions):
            raise ValueError("PSL must contain a complete, nonempty ICANN section")
        self.exact_rules = frozenset(exact)
        self.wildcard_rules = frozenset(wildcard)
        self.exception_rules = frozenset(exceptions)
        self.metadata = {
            "parser_version": PARSER_VERSION,
            "psl_path": str(self.psl_path.resolve()),
            "psl_sha256": self.source_sha256,
            "psl_bytes": len(raw),
            "sections_used": ["ICANN"],
            "private_rules_ignored": True,
            "exact_rule_count": len(exact),
            "wildcard_rule_count": len(wildcard),
            "exception_rule_count": len(exceptions),
            "default_rule": "*",
            "idna_normalization": "Python standard-library IDNA 2003 codec",
            "trailing_root_dot": "One terminal dot removed for grouping",
            "hostname_underscore_policy": "Accepted for dataset compatibility; no DNS syntax certification",
            "lookup": "Pure local PSL parser; no network, DNS, or ownership verification",
        }

    @lru_cache(maxsize=100000)
    def _registered_domain(self, hostname):
        labels = _domain_labels(hostname)
        # PSL default '*' matches one label even for an unknown suffix.
        suffix_length = 1
        exception_length = 0
        for index in range(len(labels)):
            suffix = labels[index:]
            if suffix in self.exception_rules:
                exception_length = max(exception_length, len(suffix))
            if suffix in self.exact_rules:
                suffix_length = max(suffix_length, len(suffix))
            # A wildcard consumes one label to the left of its stored suffix;
            # it does not imply a match for that suffix on its own.
            if index > 0 and suffix in self.wildcard_rules:
                suffix_length = max(suffix_length, len(suffix) + 1)
        if exception_length:
            suffix_length = exception_length - 1
        if len(labels) <= suffix_length:
            raise ValueError("Hostname has no registrable label above its public suffix")
        return ".".join(labels[-(suffix_length + 1):])

    def group_key(self, url):
        if not isinstance(url, str):
            raise TypeError("url must be a string")
        if not url or url != url.strip() or any(ord(char) < 32 or ord(char) == 127 for char in url):
            raise ValueError("URL is empty or contains outer whitespace/control characters")
        try:
            parsed = urlsplit(url)
            if parsed.scheme.lower() not in ("http", "https") or not parsed.netloc or not parsed.hostname:
                raise ValueError("Expected an absolute HTTP(S) URL with a hostname")
            # Accessing .port validates numeric syntax and its allowed range.
            parsed.port
            authority_host = parsed.netloc.rsplit("@", 1)[-1]
            if authority_host.endswith(":"):
                raise ValueError("URL has an empty port")
            hostname = _ascii_hostname(parsed.hostname)
        except (ValueError, UnicodeError) as exc:
            raise ValueError("Cannot derive a hostname from the URL") from exc
        if "%" in hostname:
            raise ValueError("Percent-escaped hostnames and scoped IP literals are unsupported")
        try:
            address = ipaddress.ip_address(hostname)
        except ValueError:
            # Reject malformed dotted IPv4 literals rather than calling the
            # last two numeric components a registrable DNS domain.
            if re.fullmatch(r"[0-9]+(?:\.[0-9]+){3}", hostname):
                raise ValueError("Invalid dotted IPv4 literal")
        else:
            return "ip:" + address.compressed.lower()
        return self._registered_domain(hostname)

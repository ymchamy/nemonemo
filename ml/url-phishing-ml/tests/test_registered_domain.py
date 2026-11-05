"""PSL algorithm tests using a small local ICANN/PRIVATE fixture."""

import hashlib
import tempfile
import unittest
from pathlib import Path

from src.data.registered_domain import RegisteredDomainResolver


PSL = """// Fixture uses the official list's section markers.
// ===BEGIN ICANN DOMAINS===
com
uk
co.uk
io
ru
cn
公司.cn
ck
*.ck
!www.ck
jp
*.kawasaki.jp
!city.kawasaki.jp
foo
*.bar.foo
deep.bar.foo
// ===END ICANN DOMAINS===
// ===BEGIN PRIVATE DOMAINS===
github.io
blogspot.com
// ===END PRIVATE DOMAINS===
"""


class RegisteredDomainTests(unittest.TestCase):
    def setUp(self):
        root = Path(__file__).resolve().parent
        temporary = tempfile.TemporaryDirectory(dir=root)
        self.directory = Path(temporary.name).resolve()
        self.assertTrue(self.directory.is_relative_to(root))
        self.addCleanup(temporary.cleanup)
        self.path = self.directory / "psl.dat"
        self.path.write_text(PSL, encoding="utf-8")
        self.resolver = RegisteredDomainResolver(self.path)

    def test_normal_and_multilevel_suffixes(self):
        cases = {"https://www.example.com/path": "example.com",
                 "http://a.b.example.co.uk:8080/a?x=1": "example.co.uk",
                 "https://user:password@a.example.com/": "example.com"}
        for url, expected in cases.items():
            with self.subTest(url=url):
                self.assertEqual(self.resolver.group_key(url), expected)

    def test_private_rules_ignored_for_conservative_grouping(self):
        for host in ("alice.github.io", "bob.github.io", "github.io"):
            self.assertEqual(self.resolver.group_key("https://" + host), "github.io")
        self.assertEqual(self.resolver.group_key("https://alice.blogspot.com"), "blogspot.com")

    def test_wildcard_and_exception(self):
        cases = {"https://a.b.ck": "a.b.ck", "https://www.ck": "www.ck",
                 "https://a.www.ck": "www.ck", "https://foo.city.kawasaki.jp": "city.kawasaki.jp",
                 "https://a.b.kawasaki.jp": "a.b.kawasaki.jp"}
        for url, expected in cases.items():
            with self.subTest(url=url):
                self.assertEqual(self.resolver.group_key(url), expected)
        with self.assertRaises(ValueError):
            self.resolver.group_key("https://b.ck")

    def test_longest_match_and_wildcard_does_not_imply_base(self):
        self.assertEqual(self.resolver.group_key("https://a.deep.bar.foo"), "a.deep.bar.foo")
        self.assertEqual(self.resolver.group_key("https://bar.foo"), "bar.foo")
        self.assertEqual(self.resolver.group_key("https://a.b.bar.foo"), "a.b.bar.foo")

    def test_unknown_tld_uses_default_rule(self):
        self.assertEqual(self.resolver.group_key("https://a.example.unknown-tld"), "example.unknown-tld")

    def test_case_trailing_dot_and_idna(self):
        self.assertEqual(self.resolver.group_key("HTTPS://WWW.Example.COM./a"), "example.com")
        self.assertEqual(self.resolver.group_key("https://www.bücher.com"), "xn--bcher-kva.com")
        self.assertEqual(self.resolver.group_key("https://WWW.XN--BCHER-KVA.COM"), "xn--bcher-kva.com")
        self.assertEqual(self.resolver.group_key("https://www.食狮.公司.cn"), "xn--85x722f.xn--55qx5d.cn")
        self.assertEqual(self.resolver.group_key("https://www。example。com。"), "example.com")

    def test_existing_underscore_subdomain_compatibility(self):
        self.assertEqual(self.resolver.group_key("http://universal_en_ru.academic.ru/a"), "academic.ru")

    def test_ip_addresses_have_separate_canonical_keys(self):
        self.assertEqual(self.resolver.group_key("http://192.0.2.1:8080/a"), "ip:192.0.2.1")
        self.assertEqual(self.resolver.group_key("https://[2001:0DB8:0:0:0:0:0:1]:443/a"), "ip:2001:db8::1")
        self.assertEqual(self.resolver.group_key("https://192.0.2.1./a"), "ip:192.0.2.1")

    def test_url_errors_fail_fast(self):
        invalid = ["", "example.com/path", "mailto:person@example.com", "https:///path",
                   "https://example.com:bad", "https://example.com:", "https://example.com:65536",
                   "https://[broken]/a", "https://exa mple.com", "https://example..com",
                   " https://example.com", "https://example.com\n", "https://exa\tmple.com",
                   "https://example.com..", "https://localhost", "https://co.uk",
                   "http://999.0.0.1", "https://[fe80::1%25eth0]/", "https://ex%61mple.com/"]
        for url in invalid:
            with self.subTest(url=url), self.assertRaises(ValueError):
                self.resolver.group_key(url)
        with self.assertRaises(TypeError):
            self.resolver.group_key(None)

    def test_metadata_hash_and_icann_section_counts(self):
        self.assertEqual(self.resolver.source_sha256, hashlib.sha256(self.path.read_bytes()).hexdigest())
        self.assertEqual(self.resolver.metadata["sections_used"], ["ICANN"])
        self.assertTrue(self.resolver.metadata["private_rules_ignored"])
        self.assertEqual(self.resolver.metadata["wildcard_rule_count"], 3)
        self.assertEqual(self.resolver.metadata["exception_rule_count"], 2)

    def test_bad_or_partial_psl_rejected(self):
        cases = ["com\n", "// ===BEGIN ICANN DOMAINS===\ncom\n",
                 "// ===BEGIN ICANN DOMAINS===\n// ===END ICANN DOMAINS===\n",
                 "// ===BEGIN ICANN DOMAINS===\nfoo.*.com\n// ===END ICANN DOMAINS===\n",
                 "// ===BEGIN ICANN DOMAINS===\ncom\n// ===BEGIN PRIVATE DOMAINS===\n"]
        for index, content in enumerate(cases):
            path = self.directory / (str(index) + ".dat")
            path.write_text(content, encoding="utf-8")
            with self.subTest(content=content), self.assertRaises(ValueError):
                RegisteredDomainResolver(path)

    def test_rule_comments_stop_at_first_whitespace(self):
        path = self.directory / "comments.dat"
        path.write_text("// ===BEGIN ICANN DOMAINS===\ncom // comment\nuk\nco.uk\tannotation\n// ===END ICANN DOMAINS===\n", encoding="utf-8")
        resolver = RegisteredDomainResolver(path)
        self.assertEqual(resolver.group_key("https://a.example.co.uk"), "example.co.uk")


if __name__ == "__main__":
    unittest.main()

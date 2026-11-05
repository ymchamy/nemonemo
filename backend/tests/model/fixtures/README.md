# Frozen URL model verification fixtures

These fixtures come from `url_model_frozen.zip`, release
`20261105T080332_635688Z_4a9f7672` (HGB31, threshold 0.5).

- `frozen_model.json` records deployment metadata and checksums from the release.
- `smoke_cases.json` preserves the release's 12 synthetic verification cases and expected outputs.
- `feature_source_sha256` is the original byte checksum; `feature_source_lf_sha256`
  normalizes CRLF to LF so Git checkouts on Windows and Linux validate the same source.

The integration test requires the original model at `backend/models/url_model.pkl`
and the pinned Python 3.11 inference dependencies. Training data, runtime binaries,
and the complete local training ZIP are not required.

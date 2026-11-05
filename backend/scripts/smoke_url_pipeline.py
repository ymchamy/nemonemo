"""Run inside flask: real API reputation -> queued URL model -> Redis result.

Uses example.com only. Reads authentication from the container environment and
never prints API keys or provider raw responses. External APIs may use credits.
"""
import json
import os
import time

import requests


def main():
    base = "http://127.0.0.1:5000"
    headers = {"X-API-Key": os.environ.get("API_KEY", "")}
    url = "https://example.com/"
    first = requests.post(base + "/api/scan", json={"url": url}, headers=headers, timeout=115)
    first.raise_for_status()
    data = first.json()
    print(json.dumps({"step": "api_scan", "status": data["status"], "url": data["url"],
                      "providers": {key: value["status"] for key, value in data["results"].items()}}), flush=True)
    queued = requests.post(base + "/api/scan/url-model", json={"url": data["url"]}, headers=headers, timeout=15)
    queued.raise_for_status()
    ticket = queued.json()
    assert queued.status_code == 202 and ticket["url"] == url
    deadline = time.monotonic() + 60
    while time.monotonic() < deadline:
        response = requests.get(base + "/api/scan/" + ticket["scan_id"], headers=headers, timeout=10)
        response.raise_for_status()
        result = response.json()
        if result["status"] == "done":
            model = result["result"]["url_model"]
            assert model["status"] == "ok", model
            assert result["result"]["url"] == url
            assert model["feature_count"] == 71 and model["threshold"] == 0.8
            assert model["phishing"] == (model["score"] >= model["threshold"])
            print(json.dumps({"step": "url_model", **result}), flush=True)
            return
        time.sleep(0.5)
    raise TimeoutError("URL model scan did not finish")


if __name__ == "__main__":
    main()

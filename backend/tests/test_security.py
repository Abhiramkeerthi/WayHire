"""SSRF protection for the portfolio analyzer."""
import requests

from app.services.analyzers import portfolio
from app.services.analyzers.portfolio import PortfolioAnalyzer, fetch_public_page


class FakeResponse:
    def __init__(self, status=200, location=None, body=b"<html><title>x</title>projects contact</html>"):
        self.status_code = status
        self.headers = {"Location": location} if location else {}
        self.is_redirect = status in (301, 302, 303, 307, 308) and bool(location)
        self.is_permanent_redirect = status in (301, 308)
        self.text = body.decode()
        self.raw = type("R", (), {"read": lambda s, n, decode_content=True: body})()

    def close(self):
        pass


def test_redirect_to_private_host_is_blocked(monkeypatch):
    monkeypatch.setattr(portfolio, "is_public_host", lambda h: h != "internal.local")
    seen = []

    def fake_get(url, **kw):
        seen.append(url)
        assert kw["allow_redirects"] is False
        return FakeResponse(302, "http://internal.local/admin")

    monkeypatch.setattr(requests, "get", fake_get)
    result = PortfolioAnalyzer().analyze("https://me.github.io")
    assert not result.accessible
    assert seen == ["https://me.github.io"]  # the private hop was never requested


def test_non_http_redirect_is_blocked(monkeypatch):
    monkeypatch.setattr(portfolio, "is_public_host", lambda h: True)
    monkeypatch.setattr(requests, "get", lambda url, **kw: FakeResponse(302, "file:///etc/passwd"))
    assert not PortfolioAnalyzer().analyze("https://me.github.io").accessible


def test_safe_page_is_fetched(monkeypatch):
    monkeypatch.setattr(portfolio, "is_public_host", lambda h: True)
    monkeypatch.setattr(requests, "get", lambda url, **kw: FakeResponse())
    assert fetch_public_page("https://me.dev").status_code == 200
    assert PortfolioAnalyzer().analyze("https://me.dev").accessible

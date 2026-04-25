from app import app
from banker import analyze_banker
from graph import analyze_wait_for_graph
from sample_data import SCENARIOS


def test_banker_returns_safe_sequence_for_baseline():
    payload = SCENARIOS[0]["payload"]
    result = analyze_banker(
        payload["processes"],
        payload["available"],
        payload["max_need"],
        payload["allocation"],
    )

    assert result["safe"] is True
    assert len(result["sequence"]) == len(payload["processes"])


def test_graph_detects_cycle():
    payload = SCENARIOS[2]["payload"]
    result = analyze_wait_for_graph(payload["graph"])

    assert result["deadlock"] is True
    assert result["cycles"]


def test_api_analyze_returns_summary():
    client = app.test_client()
    response = client.post("/api/analyze", json=SCENARIOS[1]["payload"])

    assert response.status_code == 200
    data = response.get_json()
    assert data["ok"] is True
    assert data["summary"]["safe_state"] is False


def test_api_rejects_invalid_payload():
    client = app.test_client()
    response = client.post("/api/analyze", json={"processes": ["P0"]})

    assert response.status_code == 400
    assert response.get_json()["ok"] is False

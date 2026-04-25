from flask import Flask, jsonify, render_template, request

from banker import analyze_banker
from graph import analyze_wait_for_graph
from sample_data import SCENARIOS
from validation import ValidationError, validate_analysis_payload

app = Flask(__name__)


@app.route("/")
def home():
    return render_template("index.html", scenarios=SCENARIOS)


@app.get("/api/scenarios")
def get_scenarios():
    return jsonify({"scenarios": SCENARIOS})


@app.post("/api/analyze")
def analyze():
    payload = request.get_json(silent=True) or {}

    try:
        normalized = validate_analysis_payload(payload)
    except ValidationError as exc:
        return jsonify({"ok": False, "error": str(exc)}), 400

    banker_result = analyze_banker(
        normalized["processes"],
        normalized["available"],
        normalized["max_need"],
        normalized["allocation"],
    )
    graph_result = analyze_wait_for_graph(normalized["graph"])

    summary = {
        "process_count": len(normalized["processes"]),
        "resource_types": len(normalized["available"]),
        "safe_state": banker_result["safe"],
        "deadlock_detected": graph_result["deadlock"],
        "risk_level": build_risk_level(banker_result["safe"], graph_result["deadlock"]),
    }

    insights = build_insights(banker_result, graph_result)

    return jsonify(
        {
            "ok": True,
            "input": normalized,
            "banker": banker_result,
            "graph": graph_result,
            "summary": summary,
            "insights": insights,
        }
    )


def build_risk_level(is_safe, has_deadlock):
    if has_deadlock:
        return "critical"
    if not is_safe:
        return "high"
    return "low"


def build_insights(banker_result, graph_result):
    insights = []

    if banker_result["safe"]:
        insights.append(
            "The system is in a safe state. A complete execution order exists without forcing a deadlock."
        )
    else:
        blocked = ", ".join(banker_result["blocked_processes"]) or "multiple processes"
        insights.append(
            f"The system is unsafe. {blocked} cannot be scheduled with the currently available resources."
        )

    if graph_result["deadlock"]:
        cycles = [" -> ".join(cycle) for cycle in graph_result["cycles"]]
        insights.append(
            "A cycle exists in the wait-for graph, which indicates a deadlock among: "
            + "; ".join(cycles)
            + "."
        )
    else:
        insights.append("The wait-for graph is acyclic, so no deadlock cycle is present.")

    return insights


if __name__ == "__main__":
    app.run(debug=True)

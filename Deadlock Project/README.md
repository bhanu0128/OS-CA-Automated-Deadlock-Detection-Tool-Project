# Deadlock Intelligence Studio

Deadlock Intelligence Studio is an interactive Flask application for demonstrating two classic operating systems concepts:

- Banker's Algorithm for safe-state analysis
- Wait-for graph cycle detection for deadlock discovery

Instead of a single hardcoded button, the project now works as a mini analysis studio with live-editable matrices, scenario presets, explanation panels, and a polished presentation layer suitable for class demos and portfolio use.

## Highlights

- Interactive process and resource editor
- Dynamic allocation, max-need, and need-matrix views
- Wait-for graph editor with cycle reporting
- Scenario library for safe, unsafe, and deadlocked states
- Explainable output with safe sequence and scheduling timeline
- Input validation with helpful API errors
- Basic automated tests for core analysis logic

## Project Structure

```text
Deadlock Project/
|-- app.py
|-- banker.py
|-- graph.py
|-- sample_data.py
|-- validation.py
|-- templates/
|   `-- index.html
|-- static/
|   |-- style.css
|   `-- script.js
`-- tests/
    `-- test_analysis.py
```

## Run Locally

```bash
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000/` in your browser.

## Demo Talking Points

- Compare a safe system against an unsafe allocation state.
- Show how the Banker analysis can fail even when the graph has no cycle.
- Demonstrate a real deadlock cycle in the wait-for graph.
- Explain how resource release changes the `work` vector step by step.

## Resume-Ready Description

Built an interactive deadlock analysis web app using Flask, JavaScript, and graph/resource allocation algorithms, featuring Banker's Algorithm simulation, wait-for graph cycle detection, custom scenario modeling, and a presentation-focused dashboard for explainable operating systems demonstrations.

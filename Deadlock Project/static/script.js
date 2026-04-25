const state = {
    scenarios: window.__SCENARIOS__ || [],
    current: null,
    initialScenarioId: "safe-baseline",
};

document.addEventListener("DOMContentLoaded", () => {
    bindControls();
    loadScenario(state.initialScenarioId);
});

function bindControls() {
    document.getElementById("analyzeButton").addEventListener("click", analyzeCurrentInput);
    document.getElementById("resetButton").addEventListener("click", () => loadScenario(state.initialScenarioId));
    document.getElementById("addProcessButton").addEventListener("click", addProcess);
    document.getElementById("addResourceButton").addEventListener("click", addResource);
}

function loadScenario(scenarioId) {
    const scenario = state.scenarios.find((item) => item.id === scenarioId) || state.scenarios[0];
    state.current = JSON.parse(JSON.stringify(scenario.payload));
    renderScenarioGrid(scenario.id);
    renderEditor();
    clearResults();
}

function renderScenarioGrid(activeId) {
    const html = state.scenarios.map((scenario) => `
        <article class="scenario-card">
            <p class="section-kicker">Scenario</p>
            <h3>${escapeHtml(scenario.title)}</h3>
            <p>${escapeHtml(scenario.tagline)}</p>
            <button type="button" onclick="loadScenario('${scenario.id}')">
                ${scenario.id === activeId ? "Loaded" : "Load Scenario"}
            </button>
        </article>
    `).join("");
    document.getElementById("scenarioGrid").innerHTML = html;
}

function renderEditor() {
    document.getElementById("processNamesInput").value = state.current.processes.join(", ");
    document.getElementById("availableInput").value = state.current.available.join(", ");
    renderMatrix("allocationMatrix", state.current.allocation, "allocation");
    renderMatrix("maxNeedMatrix", state.current.max_need, "max_need");
    renderGraphEditor();
    attachEditorEvents();
}

function renderMatrix(targetId, matrix, matrixName) {
    const processes = state.current.processes;
    const resourceHeaders = state.current.available.map((_, index) => `R${index}`);
    const headerHtml = resourceHeaders.map((label) => `<th>${label}</th>`).join("");

    const rows = matrix.map((row, rowIndex) => `
        <tr>
            <th>${escapeHtml(processes[rowIndex])}</th>
            ${row.map((value, colIndex) => `
                <td>
                    <input
                        type="number"
                        min="0"
                        data-matrix="${matrixName}"
                        data-row="${rowIndex}"
                        data-col="${colIndex}"
                        value="${value}"
                    >
                </td>
            `).join("")}
        </tr>
    `).join("");

    document.getElementById(targetId).innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Process</th>
                    ${headerHtml}
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
    `;
}

function renderGraphEditor() {
    const rows = state.current.processes.map((process) => `
        <div class="graph-row">
            <strong>${escapeHtml(process)}</strong>
            <label>
                <input
                    type="text"
                    data-graph-node="${process}"
                    value="${(state.current.graph[process] || []).join(", ")}"
                    placeholder="Example: P1, P3"
                >
            </label>
        </div>
    `).join("");

    document.getElementById("graphEditor").innerHTML = rows;
}

function attachEditorEvents() {
    document.getElementById("processNamesInput").onchange = updateProcessNames;
    document.getElementById("availableInput").onchange = updateAvailableResources;

    document.querySelectorAll("[data-matrix]").forEach((input) => {
        input.addEventListener("change", (event) => {
            const { matrix, row, col } = event.target.dataset;
            state.current[matrix][Number(row)][Number(col)] = sanitizeNumber(event.target.value);
        });
    });

    document.querySelectorAll("[data-graph-node]").forEach((input) => {
        input.addEventListener("change", (event) => {
            const node = event.target.dataset.graphNode;
            state.current.graph[node] = event.target.value
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean);
        });
    });
}

function updateProcessNames(event) {
    const names = event.target.value.split(",").map((item) => item.trim()).filter(Boolean);
    if (!names.length) {
        return;
    }

    const previousNames = state.current.processes;
    const oldGraph = state.current.graph;

    state.current.processes = names;
    state.current.allocation = resizeMatrix(state.current.allocation, names.length, state.current.available.length);
    state.current.max_need = resizeMatrix(state.current.max_need, names.length, state.current.available.length);

    state.current.graph = {};
    names.forEach((name, index) => {
        const previousName = previousNames[index];
        state.current.graph[name] = previousName && oldGraph[previousName] ? oldGraph[previousName] : [];
    });

    renderEditor();
}

function updateAvailableResources(event) {
    const resources = event.target.value.split(",").map((item) => sanitizeNumber(item));
    if (!resources.length) {
        return;
    }

    state.current.available = resources;
    state.current.allocation = resizeMatrix(state.current.allocation, state.current.processes.length, resources.length);
    state.current.max_need = resizeMatrix(state.current.max_need, state.current.processes.length, resources.length);
    renderEditor();
}

function addProcess() {
    const nextIndex = state.current.processes.length;
    const processName = `P${nextIndex}`;
    state.current.processes.push(processName);
    state.current.allocation.push(new Array(state.current.available.length).fill(0));
    state.current.max_need.push(new Array(state.current.available.length).fill(0));
    state.current.graph[processName] = [];
    renderEditor();
}

function addResource() {
    state.current.available.push(0);
    state.current.allocation = resizeMatrix(state.current.allocation, state.current.processes.length, state.current.available.length);
    state.current.max_need = resizeMatrix(state.current.max_need, state.current.processes.length, state.current.available.length);
    renderEditor();
}

function resizeMatrix(matrix, targetRows, targetColumns) {
    const output = [];
    for (let row = 0; row < targetRows; row += 1) {
        const sourceRow = matrix[row] || [];
        const nextRow = [];
        for (let col = 0; col < targetColumns; col += 1) {
            nextRow.push(sourceRow[col] ?? 0);
        }
        output.push(nextRow);
    }
    return output;
}

async function analyzeCurrentInput() {
    syncEditorState();

    const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(state.current),
    });

    const result = await response.json();
    if (!response.ok) {
        renderError(result.error || "Analysis failed.");
        return;
    }

    renderResults(result);
}

function syncEditorState() {
    updateProcessNames({ target: document.getElementById("processNamesInput") });
    updateAvailableResources({ target: document.getElementById("availableInput") });

    document.querySelectorAll("[data-matrix]").forEach((input) => {
        const { matrix, row, col } = input.dataset;
        state.current[matrix][Number(row)][Number(col)] = sanitizeNumber(input.value);
    });

    document.querySelectorAll("[data-graph-node]").forEach((input) => {
        const node = input.dataset.graphNode;
        state.current.graph[node] = input.value.split(",").map((item) => item.trim()).filter(Boolean);
    });
}

function renderResults(result) {
    const { summary, insights, banker, graph } = result;

    document.getElementById("summaryCards").innerHTML = `
        ${renderSummaryCard("Processes", summary.process_count)}
        ${renderSummaryCard("Resource Types", summary.resource_types)}
        ${renderSummaryCard("Safe State", summary.safe_state ? "Yes" : "No")}
        ${renderSummaryCard("Deadlock", summary.deadlock_detected ? "Detected" : "Clear")}
    `;

    const banner = document.getElementById("statusBanner");
    banner.className = `status-banner status-${summary.risk_level}`;
    banner.textContent = buildBannerText(summary);

    document.getElementById("insightsList").innerHTML = insights
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join("");

    renderSequencePanel(banker);
    renderNeedMatrix(banker.need_matrix);
    renderTimeline(banker.steps);
    renderGraphAnalysis(graph);
}

function renderSummaryCard(label, value) {
    return `
        <article class="summary-card">
            <p>${escapeHtml(label)}</p>
            <strong>${escapeHtml(String(value))}</strong>
        </article>
    `;
}

function buildBannerText(summary) {
    if (summary.risk_level === "critical") {
        return "Critical risk: a wait-for graph cycle indicates deadlock in the current system.";
    }
    if (summary.risk_level === "high") {
        return "High risk: the allocation state is unsafe even though a direct graph cycle was not found.";
    }
    return "Low risk: the system is currently safe and the wait-for graph has no deadlock cycle.";
}

function renderSequencePanel(banker) {
    const panel = document.getElementById("sequencePanel");
    if (!banker.safe) {
        const blocked = banker.blocked_processes.length ? banker.blocked_processes.join(", ") : "None";
        panel.innerHTML = `<p>Unsafe state detected. Blocked processes: ${escapeHtml(blocked)}</p>`;
        return;
    }

    panel.innerHTML = `
        <p>The scheduler can complete all processes in the following safe order:</p>
        <div class="sequence-badges">
            ${banker.sequence.map((process) => `<span class="sequence-badge">${escapeHtml(process)}</span>`).join("")}
        </div>
    `;
}

function renderNeedMatrix(needMatrix) {
    const headers = state.current.available.map((_, index) => `<th>R${index}</th>`).join("");
    const rows = needMatrix.map((row, rowIndex) => `
        <tr>
            <th>${escapeHtml(state.current.processes[rowIndex])}</th>
            ${row.map((value) => `<td>${value}</td>`).join("")}
        </tr>
    `).join("");

    document.getElementById("needMatrixPanel").innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Need</th>
                    ${headers}
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
    `;
}

function renderTimeline(steps) {
    const timeline = document.getElementById("stepTimeline");
    if (!steps.length) {
        timeline.innerHTML = `<div class="muted-empty">No scheduling steps were possible with the current input.</div>`;
        return;
    }

    timeline.innerHTML = steps.map((step, index) => `
        <article class="timeline-step">
            <strong>Step ${index + 1}: ${escapeHtml(step.process)}</strong>
            <div>Need: [${step.need.join(", ")}]</div>
            <div>Work Before: [${step.work_before.join(", ")}]</div>
            <div>Resources Released: [${step.released.join(", ")}]</div>
            <div>Work After: [${step.work_after.join(", ")}]</div>
        </article>
    `).join("");
}

function renderGraphAnalysis(graph) {
    document.getElementById("graphSummary").innerHTML = `
        <p><strong>Nodes:</strong> ${graph.node_count}</p>
        <p><strong>Edges:</strong> ${graph.edge_count}</p>
        <p><strong>Status:</strong> ${graph.deadlock ? "Cycle detected" : "Acyclic graph"}</p>
    `;

    const cycleList = document.getElementById("cycleList");
    if (!graph.cycles.length) {
        cycleList.innerHTML = `<div class="muted-empty">No deadlock cycle was found in the wait-for graph.</div>`;
        return;
    }

    cycleList.innerHTML = graph.cycles.map((cycle, index) => `
        <article class="cycle-card">
            <strong>Cycle ${index + 1}</strong>
            <div>${escapeHtml(cycle.join(" -> "))}</div>
        </article>
    `).join("");
}

function renderError(message) {
    document.getElementById("summaryCards").innerHTML = "";
    document.getElementById("insightsList").innerHTML = `<li>${escapeHtml(message)}</li>`;
    document.getElementById("sequencePanel").innerHTML = "";
    document.getElementById("needMatrixPanel").innerHTML = "";
    document.getElementById("stepTimeline").innerHTML = "";
    document.getElementById("graphSummary").innerHTML = "";
    document.getElementById("cycleList").innerHTML = "";

    const banner = document.getElementById("statusBanner");
    banner.className = "status-banner status-critical";
    banner.textContent = message;
}

function clearResults() {
    document.getElementById("summaryCards").innerHTML = "";
    document.getElementById("insightsList").innerHTML = `
        <li>Choose a built-in scenario or customize the matrices and graph to begin.</li>
        <li>The app will explain both resource safety and graph-based deadlock behavior.</li>
    `;
    document.getElementById("sequencePanel").innerHTML = "";
    document.getElementById("needMatrixPanel").innerHTML = "";
    document.getElementById("stepTimeline").innerHTML = "";
    document.getElementById("graphSummary").innerHTML = "";
    document.getElementById("cycleList").innerHTML = "";

    const banner = document.getElementById("statusBanner");
    banner.className = "status-banner status-neutral";
    banner.textContent = "Run an analysis to generate your dashboard summary.";
}

function sanitizeNumber(value) {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
}

function escapeHtml(value) {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

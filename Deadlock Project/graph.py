def analyze_wait_for_graph(wait_graph):
    visited = set()
    stack = []
    on_stack = set()
    cycles = []
    cycle_signatures = set()

    def record_cycle(start_node):
        if start_node not in stack:
            return

        start_index = stack.index(start_node)
        cycle = stack[start_index:] + [start_node]
        signature = canonical_cycle_signature(cycle)
        if signature not in cycle_signatures:
            cycles.append(cycle)
            cycle_signatures.add(signature)

    def dfs(node):
        visited.add(node)
        stack.append(node)
        on_stack.add(node)

        for neighbor in wait_graph.get(node, []):
            if neighbor not in visited:
                dfs(neighbor)
            elif neighbor in on_stack:
                record_cycle(neighbor)

        stack.pop()
        on_stack.remove(node)

    for node in wait_graph:
        if node not in visited:
            dfs(node)

    return {
        "deadlock": bool(cycles),
        "cycles": cycles,
        "node_count": len(wait_graph),
        "edge_count": sum(len(neighbors) for neighbors in wait_graph.values()),
    }


def canonical_cycle_signature(cycle):
    body = cycle[:-1]
    rotations = [tuple(body[index:] + body[:index]) for index in range(len(body))]
    return min(rotations)


def detect_deadlock(wait_graph):
    return analyze_wait_for_graph(wait_graph)["deadlock"]

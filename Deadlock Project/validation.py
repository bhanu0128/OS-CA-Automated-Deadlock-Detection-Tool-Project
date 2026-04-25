class ValidationError(ValueError):
    """Raised when the analysis payload does not match the expected shape."""


def validate_analysis_payload(data):
    required_keys = ["processes", "allocation", "max_need", "available", "graph"]
    missing = [key for key in required_keys if key not in data]
    if missing:
        raise ValidationError(f"Missing required fields: {', '.join(missing)}")

    processes = data["processes"]
    allocation = data["allocation"]
    max_need = data["max_need"]
    available = data["available"]
    graph = data["graph"]

    if not isinstance(processes, list) or not processes:
        raise ValidationError("Processes must be a non-empty list.")

    if len(set(processes)) != len(processes):
        raise ValidationError("Process names must be unique.")

    if not isinstance(available, list) or not available:
        raise ValidationError("Available resources must be a non-empty list of integers.")

    resource_count = len(available)
    process_count = len(processes)

    normalized_available = [ensure_non_negative_int(value, "available resources") for value in available]
    normalized_allocation = normalize_matrix(allocation, process_count, resource_count, "allocation")
    normalized_max_need = normalize_matrix(max_need, process_count, resource_count, "max_need")

    for row_index, (alloc_row, max_row) in enumerate(zip(normalized_allocation, normalized_max_need)):
        for col_index, (alloc_value, max_value) in enumerate(zip(alloc_row, max_row)):
            if alloc_value > max_value:
                process_name = processes[row_index]
                raise ValidationError(
                    f"Allocation cannot exceed maximum need for {process_name} at resource R{col_index}."
                )

    normalized_graph = normalize_graph(graph, processes)

    return {
        "processes": processes,
        "allocation": normalized_allocation,
        "max_need": normalized_max_need,
        "available": normalized_available,
        "graph": normalized_graph,
    }


def normalize_matrix(matrix, expected_rows, expected_columns, label):
    if not isinstance(matrix, list) or len(matrix) != expected_rows:
        raise ValidationError(f"{label} must contain {expected_rows} rows.")

    normalized = []
    for row in matrix:
        if not isinstance(row, list) or len(row) != expected_columns:
            raise ValidationError(f"Each {label} row must contain {expected_columns} values.")
        normalized.append([ensure_non_negative_int(value, label) for value in row])
    return normalized


def normalize_graph(graph, processes):
    if not isinstance(graph, dict):
        raise ValidationError("Graph must be an object that maps each process to a list of waits.")

    process_set = set(processes)
    normalized = {}
    for process in processes:
        neighbors = graph.get(process, [])
        if not isinstance(neighbors, list):
            raise ValidationError(f"Graph entry for {process} must be a list.")

        invalid_neighbors = [node for node in neighbors if node not in process_set]
        if invalid_neighbors:
            raise ValidationError(
                f"Graph entry for {process} contains unknown processes: {', '.join(invalid_neighbors)}"
            )

        normalized[process] = neighbors

    return normalized


def ensure_non_negative_int(value, label):
    if not isinstance(value, int):
        raise ValidationError(f"Every value in {label} must be an integer.")
    if value < 0:
        raise ValidationError(f"Every value in {label} must be zero or greater.")
    return value

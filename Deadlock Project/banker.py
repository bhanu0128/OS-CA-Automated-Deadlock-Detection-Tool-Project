def analyze_banker(processes, available, max_need, allocation):
    resource_count = len(available)
    need = [
        [max_need[row][col] - allocation[row][col] for col in range(resource_count)]
        for row in range(len(processes))
    ]

    finish = [False] * len(processes)
    safe_sequence = []
    work = available[:]
    iteration_steps = []
    progress = True

    while len(safe_sequence) < len(processes) and progress:
        progress = False

        for index, process in enumerate(processes):
            if finish[index]:
                continue

            if all(need[index][col] <= work[col] for col in range(resource_count)):
                work_before = work[:]
                for col in range(resource_count):
                    work[col] += allocation[index][col]

                iteration_steps.append(
                    {
                        "process": process,
                        "need": need[index],
                        "work_before": work_before,
                        "released": allocation[index],
                        "work_after": work[:],
                    }
                )
                safe_sequence.append(process)
                finish[index] = True
                progress = True

    blocked_processes = [processes[index] for index, done in enumerate(finish) if not done]

    return {
        "safe": len(safe_sequence) == len(processes),
        "sequence": safe_sequence,
        "need_matrix": need,
        "steps": iteration_steps,
        "blocked_processes": blocked_processes,
    }


def is_safe(processes, available, max_need, allocation):
    result = analyze_banker(processes, available, max_need, allocation)
    return result["safe"], result["sequence"]

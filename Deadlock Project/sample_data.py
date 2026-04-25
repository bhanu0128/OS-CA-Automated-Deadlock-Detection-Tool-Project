SCENARIOS = [
    {
        "id": "safe-baseline",
        "title": "Balanced Safe State",
        "tagline": "A classic scheduling example with a full safe sequence.",
        "payload": {
            "processes": ["P0", "P1", "P2", "P3", "P4"],
            "allocation": [
                [0, 1, 0],
                [2, 0, 0],
                [3, 0, 2],
                [2, 1, 1],
                [0, 0, 2],
            ],
            "max_need": [
                [7, 5, 3],
                [3, 2, 2],
                [9, 0, 2],
                [2, 2, 2],
                [4, 3, 3],
            ],
            "available": [3, 3, 2],
            "graph": {
                "P0": ["P1"],
                "P1": [],
                "P2": ["P3"],
                "P3": [],
                "P4": [],
            },
        },
    },
    {
        "id": "unsafe-pressure",
        "title": "Unsafe Resource Pressure",
        "tagline": "No full safe sequence exists even though the graph has no cycle.",
        "payload": {
            "processes": ["P0", "P1", "P2"],
            "allocation": [
                [1, 0, 1],
                [1, 1, 0],
                [1, 0, 1],
            ],
            "max_need": [
                [3, 2, 2],
                [1, 2, 2],
                [2, 1, 3],
            ],
            "available": [0, 0, 0],
            "graph": {
                "P0": ["P1"],
                "P1": [],
                "P2": ["P1"],
            },
        },
    },
    {
        "id": "deadlock-cycle",
        "title": "Deadlock Cycle",
        "tagline": "A graph cycle demonstrates how processes can wait forever.",
        "payload": {
            "processes": ["P0", "P1", "P2", "P3"],
            "allocation": [
                [1, 0, 0],
                [0, 1, 0],
                [0, 0, 1],
                [1, 1, 0],
            ],
            "max_need": [
                [2, 1, 1],
                [1, 2, 1],
                [1, 1, 2],
                [2, 2, 1],
            ],
            "available": [0, 0, 0],
            "graph": {
                "P0": ["P1"],
                "P1": ["P2"],
                "P2": ["P0"],
                "P3": [],
            },
        },
    },
]

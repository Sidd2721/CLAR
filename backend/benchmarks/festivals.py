def festival_context(month: int):
    festivals = {
        10: "Diwali",
        3: "Holi",
        12: "Year End",
        8: "Raksha Bandhan"
    }

    return {
        "festival": festivals.get(month),
        "note": "Festival spending increases emotional bias"
    }

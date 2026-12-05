from datetime import datetime

def context():
    month = datetime.now().month

    festivals = {
        10: "Diwali",
        3: "Holi",
        12: "Year End",
        8: "Raksha Bandhan"
    }

    return {
        "festival": festivals.get(month),
        "note": "Spending tends to be more emotional during this period"
    }

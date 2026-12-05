from fastapi import APIRouter, Query

router = APIRouter(prefix="/benchmarks", tags=["Benchmarks"])

@router.get("")
def get_benchmarks(
    amount: float = Query(..., gt=0),
    income: float | None = Query(None),
):
    benchmarks = {}

    benchmarks["fd"] = f"₹{amount} could grow as a fixed deposit"
    benchmarks["gold"] = f"₹{amount} equals approx gold value"
    benchmarks["festival"] = f"₹{amount} covers a small celebration"

    if income:
        hours = round(amount / income, 1)
        benchmarks["time"] = f"{hours} hours of your work time"

    return {"benchmarks": benchmarks}

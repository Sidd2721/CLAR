#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:8000}"
EMAIL="qa_journey_$(date +%s)@clar.test"
PASS="qa-pass-123"

echo "=== 1. GET /api/health ==="
curl -fsS "$BASE_URL/api/health"
echo ""

echo "=== 2. POST /api/auth/register ==="
REG=$(curl -fsS -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\",\"name\":\"QA Journey\"}")
echo "$REG"
TOKEN=$(python3 -c 'import json,sys; print(json.loads(sys.argv[1])["token"])' "$REG")

echo "=== 3. PUT /api/profile ==="
curl -fsS -X PUT "$BASE_URL/api/profile" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"monthly_income":32000,"hourly_earnings":200,"monthly_hours":160,"discretionary_budget":5000,"small_spend_total":2000}'
echo ""

echo "=== 4. POST /api/goals (laptop) ==="
curl -fsS -X POST "$BASE_URL/api/goals" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"laptop","target_amount":60000,"saved_amount":20000,"monthly_contribution":5000,"is_active":true}'
echo ""

echo "=== 5. POST /api/simulate 6000 shopping ==="
SIM=$(curl -fsS -X POST "$BASE_URL/api/simulate" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":6000,"category":"shopping","is_essential":false}')
echo "$SIM"
DEC_ID=$(python3 -c 'import json,sys; print(json.loads(sys.argv[1])["decision_id"])' "$SIM")

echo "=== 6. POST /api/simulate 250 food (x4) ==="
for i in 1 2 3 4; do
  curl -fsS -X POST "$BASE_URL/api/simulate" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"amount":250,"category":"food","is_essential":false}'
  echo ""
done

echo "=== 7. POST /api/decisions/$DEC_ID/outcome ==="
curl -fsS -X POST "$BASE_URL/api/decisions/$DEC_ID/outcome" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"outcome":"skipped"}'
echo ""

echo "=== 8. GET /api/dashboard/summary ==="
curl -fsS "$BASE_URL/api/dashboard/summary" -H "Authorization: Bearer $TOKEN"
echo ""

echo "=== 9. GET /api/insights/monthly ==="
MONTH=$(date -u +%Y-%m)
curl -fsS "$BASE_URL/api/insights/monthly?month=$MONTH" -H "Authorization: Bearer $TOKEN"
echo ""

echo "=== 10. GET /api/decisions ==="
curl -fsS "$BASE_URL/api/decisions" -H "Authorization: Bearer $TOKEN"
echo ""

echo "=== 11. POST /api/simulate/guest (no token) ==="
curl -fsS -X POST "$BASE_URL/api/simulate/guest" \
  -H "Content-Type: application/json" \
  -d '{"amount":6000,"category":"shopping","is_essential":false,"monthly_income":32000,"hourly_earnings":200}'
echo ""

echo "=== 12. GET /api/benchmarks/alternatives?amount=6000 ==="
curl -fsS "$BASE_URL/api/benchmarks/alternatives?amount=6000"
echo ""

echo "=== 13. POST /api/sandbox/compute ==="
curl -fsS -X POST "$BASE_URL/api/sandbox/compute" \
  -H "Content-Type: application/json" \
  -d '{"amount":6000,"category":"shopping","monthly_income":32000}'
echo ""

echo "=== 14. GET /api/decisions/export/csv ==="
curl -fsS "$BASE_URL/api/decisions/export/csv" -H "Authorization: Bearer $TOKEN"
echo ""

echo "=== 15. GET /api/profile/export ==="
curl -fsS "$BASE_URL/api/profile/export" -H "Authorization: Bearer $TOKEN"
echo ""

echo "=== 16. GET /api/profile (no token -> expect 401) ==="
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/profile")
echo "HTTP $STATUS"
test "$STATUS" -eq 401

echo "=== 17. DELETE /api/profile/delete ==="
curl -fsS -X DELETE "$BASE_URL/api/profile/delete" -H "Authorization: Bearer $TOKEN"
echo ""
echo "17/17 CURL JOURNEY PASSED"

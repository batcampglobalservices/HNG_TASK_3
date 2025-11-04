#!/bin/bash
# Quick test script for the Task Reminder Agent API

echo "=== Testing Task Reminder Agent API ==="
echo ""

echo "1. Health Check (GET /)"
curl -s http://localhost:3000/
echo -e "\n"

echo "2. Add Task"
curl -s -X POST http://localhost:3000/agent \
  -H 'Content-Type: application/json' \
  -d '{"text":"Remind me to call mom tomorrow"}'
echo -e "\n"

echo "3. Add Another Task"
curl -s -X POST http://localhost:3000/agent \
  -H 'Content-Type: application/json' \
  -d '{"text":"Remind me to buy groceries by 6pm"}'
echo -e "\n"

echo "4. List Pending Tasks"
curl -s -X POST http://localhost:3000/agent \
  -H 'Content-Type: application/json' \
  -d '{"text":"List my pending tasks"}'
echo -e "\n"

echo "5. Complete Task"
curl -s -X POST http://localhost:3000/agent \
  -H 'Content-Type: application/json' \
  -d '{"text":"Complete task #2"}'
echo -e "\n"

echo "6. Get Help"
curl -s -X POST http://localhost:3000/agent \
  -H 'Content-Type: application/json' \
  -d '{"text":"help"}'
echo -e "\n"

echo "7. View Logs (GET /logs)"
curl -s http://localhost:3000/logs | python3 -m json.tool
echo -e "\n"

echo "8. Test Error Handling (missing text)"
curl -s -X POST http://localhost:3000/agent \
  -H 'Content-Type: application/json' \
  -d '{"invalid":"payload"}' \
  -w "\nHTTP Status: %{http_code}\n"
echo ""

echo "=== All tests complete ==="

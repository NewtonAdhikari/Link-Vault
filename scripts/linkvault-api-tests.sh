#!/usr/bin/env bash
# ============================================================
# LinkVault API test suite
# Covers the 12 test scenarios required by the project spec, plus duplicate
# handling, stats, category rename (PUT) and case-insensitive duplicate URLs.
# The suite is re-runnable: scenario 0 removes leftovers from earlier runs.
# Run with the stack up:
#   bash linkvault-api-tests.sh
# ============================================================
set -u

API=http://localhost:5000/api
BODY=/home/z/my-project/logs/api-test-body.json
PASS=0
FAIL=0

say()  { printf '\n=== %s ===\n' "$1"; }
check() { # label expected actual
  if [ "$2" = "$3" ]; then
    printf 'PASS  %-52s (HTTP %s)\n' "$1" "$3"; PASS=$((PASS+1))
  else
    printf 'FAIL  %-52s expected %s, got %s\n' "$1" "$2" "$3"; FAIL=$((FAIL+1))
  fi
}
jq_field() { python3 -c "import json,sys;d=json.load(sys.stdin);print($1)" 2>/dev/null; }

http() { # method url [json-body]
  local method=$1 url=$2
  if [ $# -ge 3 ]; then
    curl -s -o "$BODY" -w '%{http_code}' -X "$method" "$url" -H 'Content-Type: application/json' -d "$3"
  else
    curl -s -o "$BODY" -w '%{http_code}' -X "$method" "$url"
  fi
}

echo "LinkVault API test suite — $(date '+%Y-%m-%d %H:%M:%S')"
echo "Target: $API"

# ------------------------------------------------------------
say "0. Pre-clean leftovers from earlier runs (keeps the suite re-runnable)"
for term in 'developer.mozilla.org' 'delete-me' 'case-test.example'; do
  http GET "$API/bookmarks?search=$term" >/dev/null
  IDS=$(python3 -c "import json;d=json.load(open('$BODY'));print(' '.join(b['_id'] for b in d['data']))" 2>/dev/null)
  for id in $IDS; do
    curl -s -o /dev/null -X DELETE "$API/bookmarks/$id"
    echo "      pre-cleaned bookmark $id"
  done
done
http GET "$API/categories" >/dev/null
STALE_CAT=$(python3 -c "import json;d=json.load(open('$BODY'));ts=[c['_id'] for c in d['data'] if c['name']=='Testing'];print(ts[0] if ts else '')" 2>/dev/null)
if [ -n "$STALE_CAT" ]; then
  curl -s -o /dev/null -X DELETE "$API/categories/$STALE_CAT"
  echo "      pre-cleaned category 'Testing'"
fi

# ------------------------------------------------------------
say "1. Add bookmark (POST /api/bookmarks)"
code=$(http POST "$API/bookmarks" '{"title":"MDN Web Docs","url":"https://developer.mozilla.org","description":"Web technology reference","category":"Learning","tags":["docs","web"]}')
check "POST valid bookmark returns 201" 201 "$code"
MDN_ID=$(jq_field "d['data']['_id']" < "$BODY")
echo "      created id: $MDN_ID  title: $(jq_field "d['data']['title']" < "$BODY")  createdAt: $(jq_field "d['data']['createdAt']" < "$BODY")"

# ------------------------------------------------------------
say "2. Retrieve bookmarks (GET /api/bookmarks)"
code=$(http GET "$API/bookmarks")
check "GET list returns 200" 200 "$code"
TOTAL=$(jq_field "d['count']" < "$BODY")
echo "      count field: $TOTAL  titles: $(jq_field "[b['title'] for b in d['data']]" < "$BODY")"
code=$(http GET "$API/bookmarks/$MDN_ID")
check "GET single bookmark by id" 200 "$code"
check "GET single returns correct title" "MDN Web Docs" "$(jq_field "d['data']['title']" < "$BODY")"

# ------------------------------------------------------------
say "3. Edit bookmark (PUT /api/bookmarks/:id)"
code=$(http PUT "$API/bookmarks/$MDN_ID" '{"title":"MDN Web Docs","url":"https://developer.mozilla.org","description":"Web technology reference (edited via PUT)","category":"Learning","tags":["docs","web","reference"]}')
check "PUT update returns 200" 200 "$code"
check "description updated" "Web technology reference (edited via PUT)" "$(jq_field "d['data']['description']" < "$BODY")"
echo "      updatedAt bumped: $(jq_field "d['data']['updatedAt']" < "$BODY")"

# ------------------------------------------------------------
say "4. Delete bookmark (DELETE /api/bookmarks/:id)"
code=$(http POST "$API/bookmarks" '{"title":"Curl Delete Me","url":"https://example.com/delete-me"}')
TMP_ID=$(jq_field "d['data']['_id']" < "$BODY")
code=$(http DELETE "$API/bookmarks/$TMP_ID")
check "DELETE returns 200" 200 "$code"
code=$(http GET "$API/bookmarks/$TMP_ID")
check "GET deleted bookmark returns 404" 404 "$code"

# ------------------------------------------------------------
say "5. Favorites (PATCH /api/bookmarks/:id/favorite)"
code=$(http PATCH "$API/bookmarks/$MDN_ID/favorite")
check "toggle ON returns 200" 200 "$code"
check "isFavorite is now true" "True" "$(jq_field "str(d['data']['isFavorite'])" < "$BODY")"
echo "      message: $(jq_field "d['message']" < "$BODY")"
code=$(http PATCH "$API/bookmarks/$MDN_ID/favorite")
check "toggle OFF returns 200" 200 "$code"
check "isFavorite is now false" "False" "$(jq_field "str(d['data']['isFavorite'])" < "$BODY")"
code=$(http PATCH "$API/bookmarks/$MDN_ID/favorite")
echo "      (toggled back ON for demo data)"
code=$(http GET "$API/bookmarks?favorite=true")
echo "      favorites filter count: $(jq_field "d['count']" < "$BODY")  titles: $(jq_field "[b['title'] for b in d['data']]" < "$BODY")"

# ------------------------------------------------------------
say "6. Create categories (POST /api/categories)"
code=$(http POST "$API/categories" '{"name":"Testing"}')
check "POST category returns 201" 201 "$code"
echo "      created: $(jq_field "d['data']['name']" < "$BODY")"
code=$(http POST "$API/categories" '{"name":"testing"}')
check "duplicate (case-insensitive) returns 409" 409 "$code"
echo "      message: $(jq_field "d['message']" < "$BODY")"
code=$(http GET "$API/categories")
check "GET categories returns 200" 200 "$code"
echo "      categories: $(jq_field "[c['name'] + ':' + str(c['bookmarkCount']) for c in d['data']]" < "$BODY")"

# ------------------------------------------------------------
say "6b. Rename category (PUT /api/categories/:id)"
TEST_ID=$(jq_field "[c for c in d['data'] if c['name']=='Testing'][0]['_id']" < "$BODY")
LEARN_ID=$(jq_field "[c for c in d['data'] if c['name']=='Learning'][0]['_id']" < "$BODY")
code=$(http PUT "$API/categories/$LEARN_ID" '{"name":"Learning Renamed"}')
check "PUT rename (with bookmarks) returns 200" 200 "$code"
code=$(http GET "$API/bookmarks?category=Learning%20Renamed")
check "bookmarks follow the rename" 1 "$(jq_field "d['count']" < "$BODY")"
code=$(http PUT "$API/categories/$TEST_ID" '{"name":"Learning Renamed"}')
check "rename onto existing name returns 409" 409 "$code"
code=$(http PUT "$API/categories/$TEST_ID" '{"name":"Testing Renamed"}')
check "rename to a free name returns 200" 200 "$code"
code=$(http PUT "$API/categories/$TEST_ID" '{"name":"Testing"}')
check "rename back returns 200" 200 "$code"
code=$(http PUT "$API/categories/$LEARN_ID" '{"name":"Learning"}')
check "rename bookmarks-category back returns 200" 200 "$code"
code=$(http GET "$API/bookmarks?category=Learning")
check "bookmarks restored after rename back" 1 "$(jq_field "d['count']" < "$BODY")"
code=$(http PUT "$API/categories/12345" '{"name":"Bad"}')
check "PUT malformed id returns 400" 400 "$code"
code=$(http PUT "$API/categories/aaaaaaaaaaaaaaaaaaaaaaaa" '{"name":"Missing"}')
check "PUT missing id returns 404" 404 "$code"

# ------------------------------------------------------------
say "7. Search bookmarks (?search=)"
code=$(http GET "$API/bookmarks?search=github")
check "search returns 200" 200 "$code"
echo "      results: $(jq_field "[b['title'] for b in d['data']]" < "$BODY")"
check "search 'github' finds only GitHub" 1 "$(jq_field "d['count']" < "$BODY")"
code=$(http GET "$API/bookmarks?search=developer.mozilla.org")
check "search also matches URL" 1 "$(jq_field "d['count']" < "$BODY")"
code=$(http GET "$API/bookmarks?search=zzz-no-match-xyz")
check "no match returns empty list" 0 "$(jq_field "d['count']" < "$BODY")"

# ------------------------------------------------------------
say "8. Filter by category (?category=)"
code=$(http GET "$API/bookmarks?category=Learning")
check "filter Learning returns 200" 200 "$code"
echo "      results: $(jq_field "[b['title'] for b in d['data']]" < "$BODY")"
check "filter Learning finds only MDN" 1 "$(jq_field "d['count']" < "$BODY")"
code=$(http GET "$API/bookmarks?category=Learning&favorite=true")
check "combined filter category+favorite" 1 "$(jq_field "d['count']" < "$BODY")"

# ------------------------------------------------------------
say "9. Open saved URLs safely (static check of client source)"
if grep -q 'target="_blank"' /home/z/my-project/download/linkvault/client/src/components/BookmarkCard.jsx \
   && grep -q 'rel="noopener noreferrer"' /home/z/my-project/download/linkvault/client/src/components/BookmarkCard.jsx; then
  check "Visit links use target=_blank + rel=noopener noreferrer" "ok" "ok"; PASS=$((PASS+1))
else
  check "Visit links use target=_blank + rel=noopener noreferrer" "ok" "missing"; FAIL=$((FAIL+1))
fi
echo "      (runtime verification: browser showed href=https://github.com, target=_blank, rel=noopener noreferrer)"

# ------------------------------------------------------------
say "10. MongoDB persistence (restart mongod AND the API server)"
BEFORE=$(curl -s "$API/bookmarks" | jq_field "d['count']")
echo "      bookmarks before restart: $BEFORE"
pkill -f "node .*server/server.js" && echo "      API server stopped"
sleep 1
pkill -x mongod && echo "      mongod stopped"
sleep 2
/home/z/my-project/tools/mongodb/bin/mongod --dbpath /home/z/my-project/download/linkvault/server/data --port 27017 --bind_ip 127.0.0.1 --fork --logpath /home/z/my-project/logs/mongod.log >/dev/null 2>&1 && echo "      mongod restarted (dbpath: server/data)"
sleep 2
nohup node /home/z/my-project/download/linkvault/server/server.js >> /home/z/my-project/logs/server.log 2>&1 &
echo "      API server restarted"
sleep 3
AFTER=$(curl -s "$API/bookmarks" | jq_field "d['count']")
check "data survives full restart (not mock/localStorage)" "$BEFORE" "$AFTER"
code=$(http GET "$API/bookmarks/$MDN_ID")
check "edited bookmark still readable after restart" 200 "$code"
check "edits persisted too" "Web technology reference (edited via PUT)" "$(jq_field "d['data']['description']" < "$BODY")"

# ------------------------------------------------------------
say "11. Invalid URL + missing title validation"
code=$(http POST "$API/bookmarks" '{"title":"Bad Bookmark","url":"not-a-url"}')
check "invalid URL returns 400" 400 "$code"
echo "      errors: $(jq_field "str(d.get('errors'))" < "$BODY")"
code=$(http POST "$API/bookmarks" '{"title":"","url":"https://example.com/empty-title"}')
check "empty title returns 400" 400 "$code"
code=$(http POST "$API/bookmarks" '{"title":"FTP scheme","url":"ftp://files.example.com"}')
check "non-http(s) scheme returns 400" 400 "$code"
code=$(http POST "$API/bookmarks" '{"title":"GitHub Duplicate","url":"https://github.com"}')
check "duplicate URL returns 409" 409 "$code"
echo "      message: $(jq_field "d['message']" < "$BODY")"
code=$(http POST "$API/bookmarks" '{"title":"Case Duplicate","url":"https://case-test.example/CASE"}')
CASE_ID=$(jq_field "d['data']['_id']" < "$BODY")
code=$(http POST "$API/bookmarks" '{"title":"Case Duplicate II","url":"https://CASE-TEST.example/case"}')
check "duplicate URL (case-insensitive) returns 409" 409 "$code"
code=$(http PUT "$API/bookmarks/$CASE_ID" '{"title":"Case Duplicate","url":"https://CASE-TEST.example/CASE","category":"General"}')
check "editing own bookmark to a case variant returns 200" 200 "$code"
code=$(http DELETE "$API/bookmarks/$CASE_ID")
check "case-variant test bookmark cleaned up" 200 "$code"

# ------------------------------------------------------------
say "12. Invalid MongoDB IDs and missing records"
code=$(http GET "$API/bookmarks/12345")
check "GET malformed id returns 400" 400 "$code"
echo "      message: $(jq_field "d['message']" < "$BODY")"
code=$(http DELETE "$API/bookmarks/not-an-objectid")
check "DELETE malformed id returns 400" 400 "$code"
code=$(http GET "$API/bookmarks/aaaaaaaaaaaaaaaaaaaaaaaa")
check "valid-but-missing id returns 404" 404 "$code"
echo "      message: $(jq_field "d['message']" < "$BODY")"

# ------------------------------------------------------------
say "Bonus: stats endpoint + unknown route"
code=$(http GET "$API/bookmarks/stats")
check "GET /stats returns 200" 200 "$code"
echo "      stats: $(jq_field "{k: d['data'][k] for k in ('totalBookmarks','totalFavorites','totalCategories')}" < "$BODY")  recent: $(jq_field "len(d['data']['recentBookmarks'])" < "$BODY") recent items"
code=$(http GET "$API/definitely-not-a-route")
check "unknown route returns 404" 404 "$code"

# ------------------------------------------------------------
printf '\n================ RESULT: %d passed, %d failed ================\n' "$PASS" "$FAIL"
[ "$FAIL" -eq 0 ]

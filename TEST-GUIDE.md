# 🧪 Lambda Function Test Guide

Complete guide for testing the `lambda-chat-upload.js` function.

---

## 📋 Test Files

| File | Purpose |
|------|---------|
| `test-lambda.js` | Automated test suite (Node.js) |
| `test-events.json` | Test events for AWS Console |
| `TEST-GUIDE.md` | This file |

---

## 🚀 Method 1: AWS Lambda Console (Easiest)

### Quick Test

**1. Go to Lambda Console:**
- https://console.aws.amazon.com/lambda
- Select your `lambda-chat-upload` function
- Click the **"Test"** tab

**2. Create Test Event:**
- Click **"Create new event"**
- Event name: `ValidUpload`
- Event JSON:
```json
{
  "body": "{\"chatLog\":\"Mentor: Welcome!\\nLearner: Thanks!\",\"doceboId\":\"test-company-123\"}"
}
```

**3. Click "Test"**

**4. Check Result:**
- ✅ Success: Status code 200, success: true
- ❌ Error: Check CloudWatch logs

### More Test Events

Open `test-events.json` and copy any of these test events:

- ✅ `validUpload` - Test successful upload
- ✅ `directInvocation` - Test without API Gateway
- ❌ `missingChatLog` - Test error handling
- ❌ `missingDoceboId` - Test validation
- ⚙️ `corsPreflightOptions` - Test CORS
- 📊 `multipleUploads1/2/3` - Test append functionality

---

## 🖥️ Method 2: Automated Test Suite (Node.js)

### Prerequisites

```bash
# Install dependencies
npm install @aws-sdk/client-s3

# Configure AWS credentials
aws configure
# Enter: Access Key ID, Secret Access Key, Region (us-west-2)
```

### Update Configuration

Open `test-lambda.js` and update lines 17-20:

```javascript
const TEST_CONFIG = {
    S3_BUCKET_NAME: 'your-bucket-name',  // ← Update this
    AWS_REGION_ENV: 'us-west-2'          // ← Update this
};
```

### Run Tests

```bash
# Run all tests
node test-lambda.js
```

### Expected Output

```
████████████████████████████████████████████████████████████████████
  LAMBDA FUNCTION TEST SUITE
  Testing: lambda-chat-upload.js
████████████████████████████████████████████████████████████████████

Configuration:
  S3 Bucket: litmos-backup-158425605253-us-west-2
  AWS Region: us-west-2

Starting tests...

======================================================================
TEST 1: Valid upload with chatLog and doceboId
======================================================================
✓ Session ID: session-2025-10-16-abc123
✓ Total Sessions: 5
✓ S3 Session Location: rag-data/test-company-123/sessions/...
✓ S3 Master Log: rag-data/test-company-123/chatLog.json
✅ PASS

======================================================================
TEST 2: Direct Lambda invocation (no API Gateway)
======================================================================
✓ Direct invocation successful
✓ Session ID: session-2025-10-16-def456
✅ PASS

... (10 total tests)

████████████████████████████████████████████████████████████████████
  TEST SUMMARY
████████████████████████████████████████████████████████████████████

Total Tests:  10
✅ Passed:    10
❌ Failed:    0

Success Rate: 100%

🎉 ALL TESTS PASSED! 🎉
```

---

## 📱 Method 3: AWS CLI

### Test with AWS CLI

```bash
# Create test event file
cat > test-event.json << 'EOF'
{
  "body": "{\"chatLog\":\"Mentor: Test\\nLearner: Response\",\"doceboId\":\"test-123\"}"
}
EOF

# Invoke Lambda
aws lambda invoke \
  --function-name lambda-chat-upload \
  --payload file://test-event.json \
  response.json

# View response
cat response.json | jq
```

### Expected Response

```json
{
  "statusCode": 200,
  "headers": {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  },
  "body": "{\"success\":true,\"message\":\"Chat log saved successfully\",\"sessionId\":\"session-2025-10-16-abc123\",\"doceboId\":\"test-123\",\"s3Locations\":{\"session\":\"rag-data/test-123/sessions/2025-10-16-abc123.json\",\"masterChatLog\":\"rag-data/test-123/chatLog.json\"},\"sessionCount\":{\"total\":1,\"added\":1}}"
}
```

---

## 🧪 Test Cases

### Test 1: Valid Upload ✅

**Purpose:** Verify successful upload with all required fields

**Input:**
```json
{
  "chatLog": "Mentor: Welcome\nLearner: Thanks",
  "doceboId": "test-company-123"
}
```

**Expected:**
- Status: 200
- Success: true
- Returns: sessionId, doceboId, s3Locations, sessionCount

### Test 2: Missing chatLog ❌

**Purpose:** Verify validation catches missing chatLog

**Input:**
```json
{
  "doceboId": "test-company-123"
}
```

**Expected:**
- Status: 400
- Success: false
- Error: "Missing required field: chatLog"

### Test 3: Missing doceboId ❌

**Purpose:** Verify validation catches missing doceboId

**Input:**
```json
{
  "chatLog": "Mentor: Test\nLearner: Test"
}
```

**Expected:**
- Status: 400
- Success: false
- Error: "Missing required field: doceboId"

### Test 4: Empty chatLog ❌

**Purpose:** Verify validation catches empty chatLog

**Input:**
```json
{
  "chatLog": "",
  "doceboId": "test-company-123"
}
```

**Expected:**
- Status: 400
- Success: false

### Test 5: Invalid JSON ❌

**Purpose:** Verify error handling for malformed JSON

**Input:**
```
"not valid json"
```

**Expected:**
- Status: 400
- Success: false
- Error includes: "Invalid JSON format"

### Test 6: CORS Preflight ✅

**Purpose:** Verify CORS OPTIONS handling

**Input:**
```json
{
  "httpMethod": "OPTIONS"
}
```

**Expected:**
- Status: 200
- Headers include CORS headers

### Test 7: Large ChatLog ✅

**Purpose:** Verify handling of large transcripts (10KB+)

**Expected:**
- Status: 200
- Success: true
- No performance issues

### Test 8: Special Characters ✅

**Purpose:** Verify handling of emojis, HTML, quotes

**Input:**
```json
{
  "chatLog": "Mentor: Welcome! 👋 \"test\" <script>",
  "doceboId": "test-company-123"
}
```

**Expected:**
- Status: 200
- Success: true
- Characters preserved

### Test 9: Direct Invocation ✅

**Purpose:** Verify direct Lambda call (no API Gateway)

**Input:**
```json
{
  "chatLog": "Direct test",
  "doceboId": "test-company-123"
}
```

**Expected:**
- Status: 200
- Success: true

### Test 10: Multiple Sequential Uploads ✅

**Purpose:** Verify append functionality

**Steps:**
1. Upload session 1 → Total: 1
2. Upload session 2 → Total: 2
3. Upload session 3 → Total: 3

**Expected:**
- Each returns increasing sessionCount.total
- Master chatLog grows as array

---

## 🔍 Verify in S3

After running tests, check S3:

```bash
# List files created
aws s3 ls s3://your-bucket/rag-data/test-company-123/ --recursive

# Download master chatLog
aws s3 cp s3://your-bucket/rag-data/test-company-123/chatLog.json ./

# View contents
cat chatLog.json | jq
```

**Expected Structure:**
```json
[
  "Mentor: Session 1 transcript...",
  "Mentor: Session 2 transcript...",
  "Mentor: Session 3 transcript..."
]
```

---

## 📊 Performance Benchmarks

| Metric | Expected | Actual |
|--------|----------|--------|
| Cold Start | < 3s | ___ |
| Warm Start | < 500ms | ___ |
| Large Upload (10KB) | < 1s | ___ |
| Concurrent Uploads | No errors | ___ |

---

## 🐛 Troubleshooting Tests

### Test Fails: "Access Denied"

**Solution:**
```bash
# Check Lambda execution role has S3 permissions
aws iam get-role-policy \
  --role-name lambda-execution-role \
  --policy-name s3-policy
```

### Test Fails: "PermanentRedirect"

**Solution:**
- Set `AWS_REGION_ENV` environment variable in Lambda
- Must match S3 bucket region

### Test Fails: "NoSuchBucket"

**Solution:**
- Verify `S3_BUCKET_NAME` environment variable
- Check bucket exists in correct region

### Test Hangs/Times Out

**Solution:**
- Increase Lambda timeout to 30 seconds
- Check network/VPC configuration

### All Tests Pass but S3 Empty

**Solution:**
- Check CloudWatch logs for errors
- Verify bucket name and permissions
- Check S3 encryption settings

---

## 📋 Test Checklist

Before deploying to production:

- [ ] All 10 automated tests pass
- [ ] Tested in AWS Console with multiple events
- [ ] Verified files created in S3
- [ ] Downloaded and inspected chatLog.json
- [ ] Tested with real Storyline data
- [ ] Tested concurrent uploads (multiple users)
- [ ] Verified append functionality
- [ ] Checked CloudWatch logs for errors
- [ ] Performance within acceptable limits
- [ ] CORS working from Storyline/browser

---

## 📚 Next Steps

1. **Run Automated Tests:** `node test-lambda.js`
2. **Test in AWS Console:** Use test-events.json
3. **Verify in S3:** Check files created
4. **Test from Storyline:** Use storyline-trigger-upload.js
5. **Monitor CloudWatch:** Watch for errors

---

## 🆘 Getting Help

**Check logs:**
```bash
aws logs tail /aws/lambda/lambda-chat-upload --follow
```

**Test connectivity:**
```bash
aws s3 ls s3://your-bucket/
```

**Verify function:**
```bash
aws lambda get-function --function-name lambda-chat-upload
```

---

**Happy Testing!** 🧪✨

**Version:** 1.0  
**Last Updated:** October 16, 2025



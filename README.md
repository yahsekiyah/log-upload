# 📦 Chat Log Upload System

Complete system for uploading chat transcripts from Articulate Storyline to AWS Lambda via API Gateway.

---

## 📁 Files in This Folder

| File | Purpose | Use It For |
|------|---------|------------|
| **`lambda-chat-upload.js`** | AWS Lambda function | Deploy to AWS Lambda |
| **`storyline-trigger-upload.js`** | ⭐ **Storyline JavaScript trigger** | Copy into Storyline "Execute JavaScript" |
| **`SETUP-GUIDE.md`** | Complete setup instructions | Read first! |
| **`test-api.html`** | API testing tool | Test before Storyline integration |
| `jsTrigger.js` | Old version (deprecated) | Don't use - use storyline-trigger-upload.js |
| `README.md` | This file | Navigation |

---

## 🚀 Quick Start

### 1. Deploy Lambda Function
- Go to AWS Lambda Console
- Create function: `chat-upload-function`
- Copy/paste `lambda-chat-upload.js` code
- Set environment variables:
  - `S3_BUCKET_NAME`: your-bucket-name
  - `AWS_REGION_ENV`: us-west-2
- Add S3 permissions to execution role

### 2. Create API Gateway
- Create REST API
- Create resource: `/upload`
- Create method: `POST` → Link to Lambda
- Enable CORS
- Deploy to stage: `prod`
- Copy invoke URL

### 3. Test API
- Open `test-api.html` in browser
- Enter your API Gateway URL
- Click "Test Upload"
- Verify success

### 4. Configure Storyline Script
- Open `storyline-trigger-upload.js`
- Update line 22 with your API Gateway URL:
  ```javascript
  var API_ENDPOINT = "https://your-url.amazonaws.com/prod/upload";
  ```

### 5. Set Up Storyline
- Create variables: `conversationLog`, `doceboID`, `UploadStatus`
- Add button: "Save My Conversation"
- Add trigger: Execute JavaScript
- Paste entire `storyline-trigger-upload.js` code

### 6. Test in Storyline
- Preview course
- Have a conversation
- Click save button
- Check browser console (F12)
- Verify in S3 bucket

---

## 📖 Documentation

**Start here:** `SETUP-GUIDE.md` - Complete step-by-step instructions

**Sections:**
- ⚡ Quick Setup (5 minutes)
- 📊 Data Flow
- 🎯 Storyline Integration Patterns
- 🔧 Troubleshooting
- 📱 Testing Checklist
- 🔒 Security Best Practices

---

## 🎯 What This System Does

```
Storyline Course
    ↓ (conversation happens)
    ↓ (user clicks "Save")
    ↓
API Gateway
    ↓
Lambda Function
    ↓ (formats & saves)
    ↓
S3 Bucket
    ├── chatLog.json (master index)
    └── sessions/
        └── session-2025-10-15-abc.json
```

---

## ✅ Required Storyline Variables

| Variable | Type | Required | Purpose |
|----------|------|----------|---------|
| `conversationLog` | Text | ✅ Yes | The chat transcript |
| `doceboID` | Text | ✅ Yes | Organization ID |
| `UploadStatus` | Text | ✅ Yes | Result: 'success', 'error', 'uploading' |
| `SessionId` | Text | No | Session identifier (auto-generated) |
| `UserId` | Text | No | Learner's user ID |
| `title` | Text | No | Session title |
| `mentorName` | Text | No | Mentor's name |

---

## 🧪 Testing

### Test 1: API Endpoint (Use test-api.html)
```
1. Open test-api.html in browser
2. Enter API Gateway URL
3. Fill in test data
4. Click "Test Upload"
5. Check response
```

### Test 2: Storyline Preview
```
1. Preview course in browser
2. Open console (F12)
3. Have a conversation
4. Click save button
5. Look for "UPLOAD SUCCESSFUL" in console
```

### Test 3: Verify in S3
```
1. Go to AWS S3 Console
2. Navigate to your bucket
3. Look for: rag-data/{doceboId}/
4. Check chatLog.json exists
5. Check sessions/ folder has files
```

---

## 🔧 Common Issues & Solutions

### "No conversation transcript found"
**Solution:** Set `conversationLog` variable before clicking upload button

### CORS Error
**Solution:** Enable CORS in API Gateway, redeploy API

### "PermanentRedirect"
**Solution:** Set `AWS_REGION_ENV` environment variable in Lambda

### "AccessDenied"
**Solution:** Add S3 permissions to Lambda execution role

### Timeout
**Solution:** Increase Lambda timeout to 30 seconds

---

## 📊 Data Storage

### Master Index (`chatLog.json`)
```json
[
  {
    "sessionId": "session-2025-10-15-abc123",
    "timestamp": "2025-10-15T14:30:45.123Z",
    "userId": "user-456",
    "title": "Training Session",
    "s3Location": "rag-data/company-123/sessions/session-2025-10-15-abc123.json",
    "preview": "First 200 chars..."
  }
]
```

### Individual Session (`sessions/session-*.json`)
```json
{
  "sessionId": "session-2025-10-15-abc123",
  "timestamp": "2025-10-15T14:30:45.123Z",
  "doceboId": "company-123",
  "userId": "user-456",
  "title": "Training Session",
  "chatLogText": "# Training Session\n\n## Conversation\n...",
  "metadata": { ... },
  "searchIndex": { ... }
}
```

---

## 🔄 Version History

### Current Version (storyline-trigger-upload.js)
- ✅ Matches lambda-chat-upload.js expected format
- ✅ Uses XMLHttpRequest for better compatibility
- ✅ Comprehensive error handling
- ✅ Detailed console logging
- ✅ Auto-generates session ID if not provided
- ✅ Sets Storyline variables with response data

### Old Version (jsTrigger.js) - DEPRECATED
- ❌ Wrong payload format
- ❌ Doesn't match Lambda function
- ❌ Don't use this file

---

## 📞 Need Help?

### Check in Order:
1. **Browser Console** (F12) - See errors and logs
2. **test-api.html** - Test API independently
3. **SETUP-GUIDE.md** - Full troubleshooting guide
4. **CloudWatch Logs** - Lambda execution logs
5. **S3 Bucket** - Verify files are created

### Quick Diagnostics:
```javascript
// In Storyline, check variables:
console.log("conversationLog:", player.GetVar("conversationLog"));
console.log("doceboID:", player.GetVar("doceboID"));
console.log("UploadStatus:", player.GetVar("UploadStatus"));
```

---

## 🎓 Example Storyline Flow

```
Slide 1: Welcome
  - Initialize doceboID = "company-123"

Slides 2-5: Conversation
  - User types message
  - Append to conversationLog
  - AI responds
  - Append to conversationLog

Slide 6: Save
  - Button: "Save My Conversation"
  - Trigger: Execute JavaScript (storyline-trigger-upload.js)
  - Show status based on UploadStatus variable

Slide 7: Confirmation
  - Show when UploadStatus = "success"
  - Display sessionId
```

---

## 📚 Additional Resources

- [AWS Lambda Documentation](https://docs.aws.amazon.com/lambda/)
- [API Gateway CORS](https://docs.aws.amazon.com/apigateway/latest/developerguide/how-to-cors.html)
- [Articulate Storyline JavaScript](https://community.articulate.com/articles/javascript-best-practices)

---

## ✅ Pre-Flight Checklist

Before deploying to production:

- [ ] Lambda function deployed
- [ ] Environment variables configured
- [ ] S3 permissions added to Lambda role
- [ ] API Gateway created
- [ ] CORS enabled and deployed
- [ ] API URL tested with test-api.html
- [ ] storyline-trigger-upload.js configured with correct URL
- [ ] All Storyline variables created
- [ ] Tested in Storyline preview
- [ ] Verified uploads in S3
- [ ] CloudWatch logging enabled
- [ ] Error handling tested

---

**Ready to start?** Open `SETUP-GUIDE.md` for complete instructions!

**Want to test first?** Open `test-api.html` in your browser!

**Version:** 1.0  
**Last Updated:** October 16, 2025  
**Compatible With:** Articulate Storyline 360, Storyline 3

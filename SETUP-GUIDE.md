# 🚀 Storyline Chat Upload Setup Guide

Complete setup guide for integrating `lambda-chat-upload.js` with Articulate Storyline via API Gateway.

---

## 📋 What You Have

| File | Description |
|------|-------------|
| `lambda-chat-upload.js` | AWS Lambda function (deploy to AWS) |
| `storyline-trigger-upload.js` | **Storyline JavaScript trigger** (copy into Storyline) |
| `jsTrigger.js` | Old version (deprecated, use storyline-trigger-upload.js instead) |
| `SETUP-GUIDE.md` | This file |

---

## ⚡ Quick Setup (5 Minutes)

### Step 1: Deploy Lambda Function (AWS Console)

**1. Go to AWS Lambda Console:**
- https://console.aws.amazon.com/lambda

**2. Create Function:**
- Click "Create function"
- Name: `chat-upload-function`
- Runtime: Node.js 18.x or later
- Click "Create function"

**3. Upload Code:**
- Copy entire contents of `lambda-chat-upload.js`
- Paste into the code editor
- Click "Deploy"

**4. Set Environment Variables:**
- Go to "Configuration" → "Environment variables"
- Add these variables:
  - `S3_BUCKET_NAME`: `litmos-backup-158425605253-us-west-2` (your bucket)
  - `AWS_REGION_ENV`: `us-west-2` (your region)

**5. Set IAM Permissions:**
- Go to "Configuration" → "Permissions"
- Click on the role name
- Add this policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject"
      ],
      "Resource": "arn:aws:s3:::litmos-backup-158425605253-us-west-2/rag-data/*"
    }
  ]
}
```

### Step 2: Create API Gateway

**1. Go to API Gateway Console:**
- https://console.aws.amazon.com/apigateway

**2. Create REST API:**
- Click "Create API"
- Choose "REST API" (not private)
- API name: `chat-upload-api`
- Click "Create API"

**3. Create Resource:**
- Click "Actions" → "Create Resource"
- Resource Name: `upload`
- Resource Path: `/upload`
- Enable CORS: ✓ Check this box
- Click "Create Resource"

**4. Create POST Method:**
- Select the `/upload` resource
- Click "Actions" → "Create Method"
- Choose "POST" from dropdown
- Click the checkmark ✓

**5. Configure Integration:**
- Integration type: Lambda Function
- Use Lambda Proxy integration: ✓ Check this box
- Lambda Function: Select `chat-upload-function`
- Click "Save"
- Click "OK" on the permissions popup

**6. Enable CORS:**
- Select `/upload` resource
- Click "Actions" → "Enable CORS"
- Leave defaults (or customize)
- Click "Enable CORS and replace existing CORS headers"
- Click "Yes, replace existing values"

**7. Deploy API:**
- Click "Actions" → "Deploy API"
- Deployment stage: `[New Stage]`
- Stage name: `prod`
- Click "Deploy"

**8. Get Your API URL:**
- After deployment, you'll see: **Invoke URL**
- Copy this URL (e.g., `https://abc123.execute-api.us-west-2.amazonaws.com/prod`)
- Your full endpoint is: `https://abc123.execute-api.us-west-2.amazonaws.com/prod/upload`

### Step 3: Configure Storyline Trigger

**1. Open `storyline-trigger-upload.js`**

**2. Update line 22 with your API endpoint:**

```javascript
var API_ENDPOINT = "https://abc123.execute-api.us-west-2.amazonaws.com/prod/upload";
```

### Step 4: Set Up Storyline

**1. Create Storyline Variables:**

Go to **Project** → **Variables** → Create these text variables:

| Variable Name | Type | Default Value | Required |
|--------------|------|---------------|----------|
| `conversationLog` | Text | (empty) | ✅ Yes |
| `doceboID` | Text | your-docebo-id | ✅ Yes |
| `UploadStatus` | Text | (empty) | ✅ Yes |
| `SessionId` | Text | (empty) | No |
| `UserId` | Text | (empty) | No |
| `title` | Text | Training Session | No |
| `mentorName` | Text | Mentor | No |
| `UploadError` | Text | (empty) | No |
| `uploadedSessionId` | Text | (empty) | No |
| `totalSessions` | Text | (empty) | No |

**2. Build Your Conversation:**

As users interact, append messages to `conversationLog`:

**Example Trigger:**
- **When:** User clicks "Send" button
- **Action:** Set variable `conversationLog`
- **Value:** 
  ```
  %conversationLog%
  Learner: %userInput%
  Mentor: %mentorResponse%
  ```

**3. Add Upload Button:**

- Insert a button: "Save My Conversation"
- Add trigger: **Execute JavaScript** when button is clicked
- **In the JavaScript window:**
  1. Copy the **entire contents** of `storyline-trigger-upload.js`
  2. Paste into the JavaScript window
  3. Click "OK"

**4. Add Status Indicators (Optional but Recommended):**

Create text boxes showing:
- Upload Status: `%UploadStatus%`
- Session ID: `%uploadedSessionId%`
- Total Sessions: `%totalSessions%`

Or create states based on `UploadStatus`:
- When `UploadStatus` = "uploading" → Show spinner
- When `UploadStatus` = "success" → Show checkmark
- When `UploadStatus` = "error" → Show error message

### Step 5: Test!

**1. Preview in Browser:**
- Click "Preview" in Storyline
- Have a short conversation
- Click "Save My Conversation"

**2. Check Browser Console:**
- Press F12 to open Developer Tools
- Go to "Console" tab
- Look for these messages:
  ```
  === Chat Log Upload Started ===
  ✓ Required variables validated
  ⏳ Uploading to AWS Lambda...
  ✅ UPLOAD SUCCESSFUL!
  ```

**3. Verify in S3:**
- Go to AWS S3 Console
- Navigate to: `litmos-backup-158425605253-us-west-2/rag-data/`
- Look for your doceboID folder
- Check for `chatLog.json` and `sessions/` folder

---

## 📊 Data Flow

```
┌─────────────────────────────────────────┐
│    ARTICULATE STORYLINE COURSE          │
│                                         │
│  Variables:                             │
│  - conversationLog: "Mentor: Hi..."    │
│  - doceboID: "company-123"             │
│                                         │
│  Button: "Save My Conversation"        │
│  Trigger: Execute JavaScript           │
└────────────┬────────────────────────────┘
             │
             │ POST request
             │ Content-Type: application/json
             │
             ▼
┌─────────────────────────────────────────┐
│         API GATEWAY                     │
│  https://abc123.execute-api...         │
│  /prod/upload                           │
│                                         │
│  - CORS enabled                         │
│  - Method: POST                         │
└────────────┬────────────────────────────┘
             │
             │ Invokes
             │
             ▼
┌─────────────────────────────────────────┐
│      AWS LAMBDA FUNCTION                │
│  lambda-chat-upload.js                  │
│                                         │
│  1. Parse request                       │
│  2. Validate data                       │
│  3. Format transcript                   │
│  4. Generate metadata                   │
└────────────┬────────────────────────────┘
             │
             │ Write to S3
             │
             ▼
┌─────────────────────────────────────────┐
│           AWS S3 BUCKET                 │
│  litmos-backup-.../rag-data/           │
│                                         │
│  company-123/                           │
│    ├── chatLog.json                    │
│    └── sessions/                        │
│        └── session-2025-abc.json       │
└─────────────────────────────────────────┘
```

---

## 🎯 Storyline Integration Patterns

### Pattern 1: Simple Chat Simulation

**Build conversation as user types:**

```
Trigger 1: When user clicks "Send"
  - Set conversationLog to: %conversationLog%\nLearner: %userInput%
  - Clear userInput

Trigger 2: When AI responds
  - Set conversationLog to: %conversationLog%\nMentor: %aiResponse%

Trigger 3: When user clicks "Finish & Save"
  - Execute JavaScript (storyline-trigger-upload.js)
```

### Pattern 2: Pre-Scripted Conversation

**Track selected choices:**

```
Trigger: When user selects response option
  - Set conversationLog to: %conversationLog%\nLearner: [selected text]
  - Set conversationLog to: %conversationLog%\nMentor: [scripted response]
  - Jump to next slide

Final slide trigger:
  - Execute JavaScript (storyline-trigger-upload.js)
```

### Pattern 3: Multiple Conversations

**Track each conversation separately:**

```
Variables:
  - conversation1Log
  - conversation2Log
  - conversation3Log

After each conversation:
  - Set conversationLog to: %conversation1Log%
  - Execute JavaScript (upload)
  - Clear conversation1Log
```

---

## 🔧 Troubleshooting

### Problem: Nothing happens when clicking button

**Solution:**
1. Open browser console (F12)
2. Look for JavaScript errors
3. Check that API_ENDPOINT is updated on line 22
4. Verify `conversationLog` variable exists and has data

### Problem: "conversationLog variable is empty"

**Solution:**
1. Check that you're setting `conversationLog` variable correctly
2. View variable value in preview mode
3. Make sure variable name matches exactly (case-sensitive)

### Problem: CORS Error

**Full error:** `Access to fetch at '...' from origin '...' has been blocked by CORS policy`

**Solution:**
1. In API Gateway, select `/upload` resource
2. Click "Actions" → "Enable CORS"
3. Make sure these headers are set:
   - Access-Control-Allow-Origin: *
   - Access-Control-Allow-Headers: Content-Type
   - Access-Control-Allow-Methods: POST, OPTIONS
4. Click "Enable CORS"
5. Redeploy API (Actions → Deploy API)

### Problem: "PermanentRedirect" error

**Solution:**
- Lambda environment variable `AWS_REGION_ENV` must match your S3 bucket region
- Go to Lambda → Configuration → Environment variables
- Set `AWS_REGION_ENV` to `us-west-2` (or your bucket's region)

### Problem: "AccessDenied" error

**Solution:**
- Lambda execution role needs S3 permissions
- Go to Lambda → Configuration → Permissions
- Click role name
- Add S3 policy (see Step 1.5 above)

### Problem: Upload times out

**Solution:**
1. Increase Lambda timeout:
   - Go to Lambda → Configuration → General configuration
   - Timeout: 30 seconds (default is 3)
2. Increase Storyline timeout (line 141 in script):
   ```javascript
   xhr.timeout = 60000; // 60 seconds
   ```

### Problem: Variables not updating after upload

**Solution:**
1. Check browser console for errors
2. Verify these output variables exist:
   - `UploadStatus`
   - `uploadedSessionId`
   - `totalSessions`
3. Make sure variable names match exactly in Storyline

---

## 📱 Testing Checklist

### Before Publishing

- [ ] Lambda function deployed
- [ ] Environment variables set (S3_BUCKET_NAME, AWS_REGION_ENV)
- [ ] IAM role has S3 permissions
- [ ] API Gateway created and deployed
- [ ] CORS enabled on API Gateway
- [ ] API endpoint URL copied
- [ ] storyline-trigger-upload.js updated with correct endpoint
- [ ] All required Storyline variables created
- [ ] conversationLog variable populated with test data
- [ ] Upload button added with JavaScript trigger

### During Testing

- [ ] Preview in browser (HTML5)
- [ ] Open browser console (F12)
- [ ] Have test conversation
- [ ] Click upload button
- [ ] Check console for "UPLOAD SUCCESSFUL" message
- [ ] Verify UploadStatus = "success"
- [ ] Check uploadedSessionId is populated

### After Upload

- [ ] Log into AWS S3 Console
- [ ] Navigate to bucket: `litmos-backup-158425605253-us-west-2`
- [ ] Find folder: `rag-data/{your-doceboID}/`
- [ ] Verify `chatLog.json` exists
- [ ] Verify `sessions/session-{timestamp}.json` exists
- [ ] Download and inspect file contents

---

## 🔒 Security Best Practices

### For Development

✅ Use API Gateway with no authentication (simplest)  
✅ Enable CORS only for specific origins if possible  
✅ Monitor CloudWatch logs for suspicious activity  

### For Production

✅ Add API Gateway API key requirement  
✅ Implement request throttling  
✅ Use custom domain name  
✅ Enable CloudWatch alarms for errors  
✅ Set up S3 bucket versioning  
✅ Restrict CORS to your LMS domain only  
✅ Implement input validation  
✅ Add request signing or JWT tokens  

---

## 📊 Monitoring

### View Lambda Logs

```bash
aws logs tail /aws/lambda/chat-upload-function --follow
```

### Check Recent Uploads

```bash
aws s3 ls s3://litmos-backup-158425605253-us-west-2/rag-data/ --recursive --human-readable
```

### View API Gateway Metrics

- Go to API Gateway Console
- Select your API
- Go to "Dashboard" tab
- View request count, latency, errors

---

## 🎓 Example Storyline Structure

### Slide 1: Introduction
- Welcome message
- Initialize variables
- Set doceboID: "company-123"

### Slides 2-5: Conversation
- User types messages
- AI/Mentor responds
- Append each message to conversationLog

### Slide 6: Summary
- Show conversation summary
- Display upload button: "Save My Progress"
- Button trigger: Execute JavaScript (storyline-trigger-upload.js)

### Slide 7: Confirmation
- Show when UploadStatus = "success"
- Display: "✓ Conversation saved! Session: %uploadedSessionId%"

### Slide 8: Error (conditional)
- Show when UploadStatus = "error"
- Display: "Error: %UploadError%"
- Retry button

---

## 📞 Need Help?

### Check These First

1. **Browser Console** (F12) - All errors appear here
2. **CloudWatch Logs** - Lambda execution logs
3. **API Gateway Logs** - Request/response logs
4. **S3 Bucket** - Verify files are created

### Common Issues

| Error Message | Solution |
|--------------|----------|
| "No conversation transcript found" | Set conversationLog variable before upload |
| "System configuration error (doceboID missing)" | Set doceboID variable |
| "Network error" | Check API endpoint URL, test with cURL |
| "Upload timed out" | Increase timeout values |
| "HTTP 403" | Check IAM permissions |
| "HTTP 500" | Check Lambda logs in CloudWatch |

---

## 📚 File Reference

| File | Purpose |
|------|---------|
| `lambda-chat-upload.js` | Lambda function (AWS) |
| `storyline-trigger-upload.js` | **USE THIS in Storyline** |
| `jsTrigger.js` | Old version (deprecated) |
| `SETUP-GUIDE.md` | This guide |

---

## 🔄 Updates

### Updating Lambda Function

```bash
# After editing lambda-chat-upload.js
zip function.zip lambda-chat-upload.js

aws lambda update-function-code \
  --function-name chat-upload-function \
  --zip-file fileb://function.zip
```

### Updating Storyline Script

1. Download new `storyline-trigger-upload.js`
2. Update API_ENDPOINT (line 22)
3. Replace script in Storyline button trigger
4. Test in preview
5. Republish course

---

**Version:** 1.0  
**Last Updated:** October 16, 2025  
**Compatible With:** Articulate Storyline 360, Storyline 3

---

Ready to integrate? Start with **Step 1: Deploy Lambda Function** above! 🚀


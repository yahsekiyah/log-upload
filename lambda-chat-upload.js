import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';

// Configure S3 client with region (defaults to us-west-2 or uses AWS_REGION env var)
const s3Client = new S3Client({ 
    region: process.env.AWS_REGION_ENV || 'us-west-2'
});

export const handler = async (event) => {
    try {
        // Handle CORS preflight OPTIONS request
        if (event.httpMethod === 'OPTIONS') {
            return {
                statusCode: 200,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type',
                    'Access-Control-Allow-Methods': 'POST, OPTIONS'
                },
                body: ''
            };
        }

        // Parse the incoming request - handle both API Gateway and direct invocation
        let body;
        if (event.body) {
            // API Gateway format (body is a JSON string)
            body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
        } else {
            // Direct invocation format (event itself contains the data)
            body = event;
        }
        
        const { 
            chatLog, 
            doceboId
        } = body;
        
        // Validate required fields
        if (!chatLog) {
            return {
                statusCode: 400,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type',
                    'Access-Control-Allow-Methods': 'POST, OPTIONS'
                },
                body: JSON.stringify({
                    success: false,
                    error: 'Missing required field: chatLog'
                })
            };
        }
        
        if (!doceboId) {
            return {
                statusCode: 400,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type',
                    'Access-Control-Allow-Methods': 'POST, OPTIONS'
                },
                body: JSON.stringify({
                    success: false,
                    error: 'Missing required field: doceboId'
                })
            };
        }
        
        // Generate timestamp and unique ID
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const uniqueId = Math.random().toString(36).substr(2, 9);
        const sessionId = `session-${timestamp}-${uniqueId}`;
        const dateFolder = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        
        // Create storage structure: doceboId/sessions/individual files + master chatLog
        const baseKey = `rag-data/${doceboId}`;
        const sessionKey = `${baseKey}/sessions/${timestamp}-${uniqueId}.json`;
        const masterChatLogKey = `${baseKey}/chatLog.json`;
        
        // Create RAG-optimized chatLog content
        const ragchatLog = `# Chat Simulation Session

## Session Information
- **Session ID:** ${sessionId}
- **Date:** ${new Date().toISOString().split('T')[0]}
- **Docebo ID:** ${doceboId}

## Conversation

${chatLog || 'No chatLog provided'}

---
*Generated on: ${new Date().toISOString()}*
*Format: RAG-optimized text*
*Session ID: ${sessionId}*`;

        // Create metadata JSON
        const metadata = {
            sessionId: sessionId,
            doceboId: doceboId,
            date: new Date().toISOString().split('T')[0],
            timestamp: new Date().toISOString(),
            chatLogStats: {
                characterCount: chatLog?.length || 0,
                wordCount: chatLog?.split(/\s+/).length || 0,
                lineCount: chatLog?.split('\n').length || 0
            },
            format: 'rag-optimized',
            version: '1.0'
        };

        // Create search index
        const searchIndex = {
            id: sessionId,
            type: 'chat-session',
            doceboId: doceboId,
            date: new Date().toISOString().split('T')[0],
            timestamp: new Date().toISOString(),
            content: chatLog || '',
            s3Location: {
                session: sessionKey,
                masterChatLog: masterChatLogKey
            }
        };

        // Create comprehensive session document
        const sessionDocument = {
            sessionId: sessionId,
            timestamp: new Date().toISOString(),
            date: new Date().toISOString().split('T')[0],
            doceboId: doceboId,
            chatLogText: ragchatLog,
            metadata: metadata,
            searchIndex: searchIndex
        };
        
        // Step 1: Write individual session file (primary source of truth - NEVER lost)
        await s3Client.send(new PutObjectCommand({
            Bucket: process.env.S3_BUCKET_NAME,
            Key: sessionKey,
            Body: JSON.stringify(sessionDocument, null, 2),
            ContentType: 'application/json',
            Metadata: {
                'docebo-id': doceboId,
                'session-id': sessionId,
                'content-type': 'session-document',
                'timestamp': new Date().toISOString()
            }
        }));
        
        // Step 2: Update master chatLog (optimistic, no locking - best effort)
        let masterChatLog = [];
        let existingSessionCount = 0;
        
        try {
            // Try to fetch existing master chatLog
            const getObjectResponse = await s3Client.send(new GetObjectCommand({
                Bucket: process.env.S3_BUCKET_NAME,
                Key: masterChatLogKey
            }));
            
            const existingData = await getObjectResponse.Body.transformToString();
            masterChatLog = JSON.parse(existingData);
            existingSessionCount = masterChatLog.length;
        } catch (error) {
            // If file doesn't exist, start with empty array
            if (error.name === 'NoSuchKey') {
                console.log('No existing master chatLog found, creating new one');
                masterChatLog = [];
                existingSessionCount = 0;
            }
            // For other errors, continue anyway - individual session is already saved
        }
        
        // Append new chatLog content to master log
        masterChatLog.push(chatLog);
        
        // Write updated master chatLog (optimistic - may have race conditions, but individual files are safe)
        try {
            await s3Client.send(new PutObjectCommand({
                Bucket: process.env.S3_BUCKET_NAME,
                Key: masterChatLogKey,
                Body: JSON.stringify(masterChatLog, null, 2),
                ContentType: 'application/json',
                Metadata: {
                    'docebo-id': doceboId,
                    'content-type': 'master-chatlog',
                    'last-updated': new Date().toISOString(),
                    'session-count': masterChatLog.length.toString()
                }
            }));
        } catch (error) {
            // Log but don't fail - individual session file is already saved
            console.warn('Failed to update master chatLog, but individual session saved:', error);
        }
        
        // Return success response
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            },
            body: JSON.stringify({
                success: true,
                message: 'Chat log saved successfully',
                sessionId: sessionId,
                doceboId: doceboId,
                s3Locations: {
                    session: sessionKey,
                    masterChatLog: masterChatLogKey
                },
                sessionCount: {
                    total: masterChatLog.length,
                    added: masterChatLog.length - existingSessionCount
                }
            })
        };
        
    } catch (error) {
        console.error('Error processing request:', error);
        
        // Determine appropriate status code and error message
        let statusCode = 500;
        let errorMessage = error.message;
        
        // Handle specific error types
        if (error instanceof SyntaxError) {
            statusCode = 400;
            errorMessage = `Invalid JSON format: ${error.message}`;
        } else if (error.name === 'ValidationException') {
            statusCode = 400;
        } else if (error.name === 'AccessDenied') {
            statusCode = 403;
            errorMessage = 'Access denied to S3 bucket';
        }
        
        return {
            statusCode: statusCode,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            },
            body: JSON.stringify({
                success: false,
                error: errorMessage,
                errorType: error.name || 'UnknownError'
            })
        };
    }
};
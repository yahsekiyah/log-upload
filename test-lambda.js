/**
 * Test Suite for Lambda Chat Upload Function
 * 
 * This file tests the lambda-chat-upload.js function
 * 
 * SETUP:
 * 1. npm install @aws-sdk/client-s3
 * 2. Configure AWS credentials (aws configure)
 * 3. Update S3_BUCKET_NAME and AWS_REGION_ENV below
 * 4. Run: node test-lambda.js
 */

import { handler } from './lambda-chat-upload.js';

// ============================================================================
// TEST CONFIGURATION
// ============================================================================

const TEST_CONFIG = {
    S3_BUCKET_NAME: 'litmos-backup-158425605253-us-west-2',
    AWS_REGION_ENV: 'us-west-2'
};

// Set environment variables for Lambda function
process.env.S3_BUCKET_NAME = TEST_CONFIG.S3_BUCKET_NAME;
process.env.AWS_REGION_ENV = TEST_CONFIG.AWS_REGION_ENV;

// ============================================================================
// TEST DATA
// ============================================================================

const VALID_CHAT_LOG = `Mentor: Welcome to today's training session on value-based communication.
Learner: Thank you! I'm excited to learn.
Mentor: Great! Let's start with a scenario. You're meeting a potential client.
Learner: Okay, I'm ready.
Mentor: The client asks about pricing immediately. What do you do?
Learner: I would probably give them a price range.
Mentor: That's a common approach, but let's explore a different strategy.
Learner: I'm listening.
Mentor: Instead of leading with price, ask about their needs first.
Learner: That makes sense. Build value before discussing cost.
Mentor: Exactly! You're getting it.
Learner: This is really helpful, thank you!`;

const VALID_DOCEBO_ID = 'test-company-123';

// ============================================================================
// TEST UTILITIES
// ============================================================================

let testCount = 0;
let passCount = 0;
let failCount = 0;

function testCase(name, fn) {
    testCount++;
    console.log(`\n${'='.repeat(70)}`);
    console.log(`TEST ${testCount}: ${name}`);
    console.log('='.repeat(70));
    
    return fn()
        .then(() => {
            passCount++;
            console.log('✅ PASS');
        })
        .catch((error) => {
            failCount++;
            console.error('❌ FAIL');
            console.error('Error:', error.message);
            if (error.stack) {
                console.error('Stack:', error.stack);
            }
        });
}

function assert(condition, message) {
    if (!condition) {
        throw new Error(`Assertion failed: ${message}`);
    }
}

function assertEquals(actual, expected, message) {
    if (actual !== expected) {
        throw new Error(`${message}\n  Expected: ${expected}\n  Actual: ${actual}`);
    }
}

// ============================================================================
// TEST CASES
// ============================================================================

async function runTests() {
    console.log('\n' + '█'.repeat(70));
    console.log('  LAMBDA FUNCTION TEST SUITE');
    console.log('  Testing: lambda-chat-upload.js');
    console.log('█'.repeat(70));
    console.log(`\nConfiguration:`);
    console.log(`  S3 Bucket: ${TEST_CONFIG.S3_BUCKET_NAME}`);
    console.log(`  AWS Region: ${TEST_CONFIG.AWS_REGION_ENV}`);
    console.log(`\nStarting tests...\n`);

    // ========================================================================
    // TEST 1: Valid Upload with All Required Fields
    // ========================================================================
    await testCase('Valid upload with chatLog and doceboId', async () => {
        const event = {
            body: JSON.stringify({
                chatLog: VALID_CHAT_LOG,
                doceboId: VALID_DOCEBO_ID
            })
        };

        const result = await handler(event);
        
        console.log('Response:', JSON.stringify(result, null, 2));
        
        assertEquals(result.statusCode, 200, 'Status code should be 200');
        
        const body = JSON.parse(result.body);
        assert(body.success === true, 'Success should be true');
        assert(body.sessionId, 'Should return sessionId');
        assert(body.doceboId === VALID_DOCEBO_ID, 'Should return correct doceboId');
        assert(body.s3Locations, 'Should return s3Locations');
        assert(body.sessionCount, 'Should return sessionCount');
        
        console.log('✓ Session ID:', body.sessionId);
        console.log('✓ Total Sessions:', body.sessionCount.total);
        console.log('✓ S3 Session Location:', body.s3Locations.session);
        console.log('✓ S3 Master Log:', body.s3Locations.masterChatLog);
    });

    // ========================================================================
    // TEST 2: Direct Invocation (No API Gateway Wrapper)
    // ========================================================================
    await testCase('Direct Lambda invocation (no API Gateway)', async () => {
        const event = {
            chatLog: 'Mentor: Direct test\nLearner: Testing direct invocation',
            doceboId: VALID_DOCEBO_ID
        };

        const result = await handler(event);
        
        assertEquals(result.statusCode, 200, 'Status code should be 200');
        
        const body = JSON.parse(result.body);
        assert(body.success === true, 'Success should be true');
        assert(body.sessionId, 'Should return sessionId');
        
        console.log('✓ Direct invocation successful');
        console.log('✓ Session ID:', body.sessionId);
    });

    // ========================================================================
    // TEST 3: Missing chatLog
    // ========================================================================
    await testCase('Missing chatLog (should fail)', async () => {
        const event = {
            body: JSON.stringify({
                doceboId: VALID_DOCEBO_ID
            })
        };

        const result = await handler(event);
        
        assertEquals(result.statusCode, 400, 'Status code should be 400');
        
        const body = JSON.parse(result.body);
        assert(body.success === false, 'Success should be false');
        assert(body.error.includes('chatLog'), 'Error should mention chatLog');
        
        console.log('✓ Correctly rejected missing chatLog');
        console.log('✓ Error message:', body.error);
    });

    // ========================================================================
    // TEST 4: Missing doceboId
    // ========================================================================
    await testCase('Missing doceboId (should fail)', async () => {
        const event = {
            body: JSON.stringify({
                chatLog: VALID_CHAT_LOG
            })
        };

        const result = await handler(event);
        
        assertEquals(result.statusCode, 400, 'Status code should be 400');
        
        const body = JSON.parse(result.body);
        assert(body.success === false, 'Success should be false');
        assert(body.error.includes('doceboId'), 'Error should mention doceboId');
        
        console.log('✓ Correctly rejected missing doceboId');
        console.log('✓ Error message:', body.error);
    });

    // ========================================================================
    // TEST 5: Empty chatLog
    // ========================================================================
    await testCase('Empty chatLog (should fail)', async () => {
        const event = {
            body: JSON.stringify({
                chatLog: '',
                doceboId: VALID_DOCEBO_ID
            })
        };

        const result = await handler(event);
        
        assertEquals(result.statusCode, 400, 'Status code should be 400');
        
        const body = JSON.parse(result.body);
        assert(body.success === false, 'Success should be false');
        
        console.log('✓ Correctly rejected empty chatLog');
    });

    // ========================================================================
    // TEST 6: Invalid JSON
    // ========================================================================
    await testCase('Invalid JSON body (should fail)', async () => {
        const event = {
            body: 'not valid json'
        };

        const result = await handler(event);
        
        assertEquals(result.statusCode, 400, 'Status code should be 400');
        
        const body = JSON.parse(result.body);
        assert(body.success === false, 'Success should be false');
        assert(body.error.includes('JSON'), 'Error should mention JSON');
        
        console.log('✓ Correctly rejected invalid JSON');
        console.log('✓ Error message:', body.error);
    });

    // ========================================================================
    // TEST 7: CORS Preflight OPTIONS Request
    // ========================================================================
    await testCase('CORS preflight OPTIONS request', async () => {
        const event = {
            httpMethod: 'OPTIONS'
        };

        const result = await handler(event);
        
        assertEquals(result.statusCode, 200, 'Status code should be 200');
        assert(result.headers['Access-Control-Allow-Origin'], 'Should have CORS origin header');
        assert(result.headers['Access-Control-Allow-Methods'], 'Should have CORS methods header');
        
        console.log('✓ CORS preflight handled correctly');
        console.log('✓ Headers:', result.headers);
    });

    // ========================================================================
    // TEST 8: Large chatLog
    // ========================================================================
    await testCase('Large chatLog (10KB)', async () => {
        const largeChatLog = VALID_CHAT_LOG.repeat(100); // Create ~10KB of data
        
        const event = {
            body: JSON.stringify({
                chatLog: largeChatLog,
                doceboId: VALID_DOCEBO_ID
            })
        };

        const result = await handler(event);
        
        assertEquals(result.statusCode, 200, 'Status code should be 200');
        
        const body = JSON.parse(result.body);
        assert(body.success === true, 'Success should be true');
        
        console.log('✓ Large chatLog handled successfully');
        console.log('✓ ChatLog size:', largeChatLog.length, 'characters');
    });

    // ========================================================================
    // TEST 9: Special Characters in chatLog
    // ========================================================================
    await testCase('Special characters in chatLog', async () => {
        const specialChatLog = `Mentor: Welcome! 👋 Let's discuss "value-based" communication.
Learner: Great! I'm ready to learn 😊
Mentor: Here's a formula: Value = Benefits - Cost
Learner: That's helpful! What about edge cases like: price < $100?
Mentor: Good question! Let's break it down...
Special chars: <>&"'{}[]@#$%^&*()`;

        const event = {
            body: JSON.stringify({
                chatLog: specialChatLog,
                doceboId: VALID_DOCEBO_ID
            })
        };

        const result = await handler(event);
        
        assertEquals(result.statusCode, 200, 'Status code should be 200');
        
        const body = JSON.parse(result.body);
        assert(body.success === true, 'Success should be true');
        
        console.log('✓ Special characters handled correctly');
    });

    // ========================================================================
    // TEST 10: Multiple Sequential Uploads (Append Test)
    // ========================================================================
    await testCase('Multiple sequential uploads (test append)', async () => {
        const doceboId = `test-append-${Date.now()}`;
        
        // First upload
        const event1 = {
            body: JSON.stringify({
                chatLog: 'Session 1: First conversation',
                doceboId: doceboId
            })
        };
        
        const result1 = await handler(event1);
        const body1 = JSON.parse(result1.body);
        
        console.log('Upload 1 - Total sessions:', body1.sessionCount.total);
        assertEquals(body1.sessionCount.total, 1, 'First upload should have 1 session');
        
        // Wait a bit to ensure different timestamps
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Second upload
        const event2 = {
            body: JSON.stringify({
                chatLog: 'Session 2: Second conversation',
                doceboId: doceboId
            })
        };
        
        const result2 = await handler(event2);
        const body2 = JSON.parse(result2.body);
        
        console.log('Upload 2 - Total sessions:', body2.sessionCount.total);
        assertEquals(body2.sessionCount.total, 2, 'Second upload should have 2 sessions');
        
        // Third upload
        const event3 = {
            body: JSON.stringify({
                chatLog: 'Session 3: Third conversation',
                doceboId: doceboId
            })
        };
        
        const result3 = await handler(event3);
        const body3 = JSON.parse(result3.body);
        
        console.log('Upload 3 - Total sessions:', body3.sessionCount.total);
        assertEquals(body3.sessionCount.total, 3, 'Third upload should have 3 sessions');
        
        console.log('✓ Append functionality working correctly');
    });

    // ========================================================================
    // TEST SUMMARY
    // ========================================================================
    console.log('\n' + '█'.repeat(70));
    console.log('  TEST SUMMARY');
    console.log('█'.repeat(70));
    console.log(`\nTotal Tests:  ${testCount}`);
    console.log(`✅ Passed:    ${passCount}`);
    console.log(`❌ Failed:    ${failCount}`);
    console.log(`\nSuccess Rate: ${Math.round((passCount / testCount) * 100)}%`);
    
    if (failCount === 0) {
        console.log('\n🎉 ALL TESTS PASSED! 🎉\n');
        process.exit(0);
    } else {
        console.log('\n⚠️  SOME TESTS FAILED ⚠️\n');
        process.exit(1);
    }
}

// ============================================================================
// RUN TESTS
// ============================================================================

console.log('Starting test execution...\n');

runTests().catch((error) => {
    console.error('\n❌ FATAL ERROR DURING TEST EXECUTION:');
    console.error(error);
    process.exit(1);
});



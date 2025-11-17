/**
 * Storyline JavaScript Trigger - Chat Log Upload
 * 
 * This script uploads chat transcripts from Articulate Storyline to AWS Lambda via API Gateway
 * Compatible with: lambda-chat-upload.js Lambda function
 * 
 * HOW TO USE IN STORYLINE:
 * 1. Update the API_ENDPOINT below (line 22)
 * 2. Create required Storyline variables (see REQUIRED VARIABLES section)
 * 3. Copy this entire script
 * 4. In Storyline, add a button "Save Conversation"
 * 5. Add trigger: Execute JavaScript when button clicked
 * 6. Paste this script into the JavaScript window
 * 
 * REQUIRED STORYLINE VARIABLES:
 * - chatLog (Text) - The chat transcript
 * - doceboID (Text) - Your Docebo/Organization ID
 * - UploadStatus (Text) - Output: 'uploading', 'success', or 'error'
 * 
 * OPTIONAL OUTPUT VARIABLES (Set by this script):
 * - uploadedSessionId (Text) - The session ID returned from AWS
 * - totalSessions (Text/Number) - Total number of sessions in chatLog
 * - s3SessionLocation (Text) - S3 location of the session file
 * - UploadError (Text) - Error message if upload fails
 */

// ============================================================================
// CONFIGURATION - UPDATE THIS WITH YOUR API GATEWAY ENDPOINT
// ============================================================================

var API_ENDPOINT = "https://95wicgaz25.execute-api.us-east-2.amazonaws.com/default/chatLogUploadLambda";

// ============================================================================
// MAIN UPLOAD SCRIPT - DO NOT MODIFY BELOW UNLESS YOU KNOW WHAT YOU'RE DOING
// ============================================================================

(function() {
    // Get Storyline player
    var player = GetPlayer();
    
    console.log("=== Chat Log Upload Started ===");
    
    // ========================================================================
    // STEP 1: GET REQUIRED VARIABLES
    // ========================================================================
    
    var conversationLog = player.GetVar("chatLog");
    var doceboID = player.GetVar("doceboID");
    
    // Validate required fields
    if (!conversationLog || conversationLog.trim() === "") {
        console.error("❌ ERROR: conversationLog variable is empty or not set");
        player.SetVar("UploadStatus", "error");
        player.SetVar("UploadError", "No conversation transcript found");
        alert("Error: No conversation to save. Please complete the conversation first.");
        return;
    }
    
    if (!doceboID || doceboID.trim() === "") {
        console.error("❌ ERROR: doceboID variable is empty or not set");
        player.SetVar("UploadStatus", "error");
        player.SetVar("UploadError", "No doceboID configured");
        alert("Error: System configuration error (doceboID missing)");
        return;
    }
    
    console.log("✓ Required variables validated");
    console.log("  - Transcript length:", conversationLog.length, "characters");
    console.log("  - Docebo ID:", doceboID);
    
    // ========================================================================
    // STEP 2: BUILD PAYLOAD (SIMPLIFIED - ONLY CHATLOG AND DOCEBOID)
    // ========================================================================
    
    var payload = {
        chatLog: conversationLog,  // Required: The transcript text
        doceboId: doceboID         // Required: Organization ID
    };
    
    console.log("✓ Payload prepared");
    console.log("  Payload size:", JSON.stringify(payload).length, "bytes");
    
    // ========================================================================
    // STEP 3: UPLOAD TO AWS LAMBDA VIA API GATEWAY
    // ========================================================================
    
    console.log("⏳ Uploading to AWS Lambda...");
    console.log("  Endpoint:", API_ENDPOINT);
    
    // Update status to show upload is in progress
    player.SetVar("UploadStatus", "uploading");
    
    // Create XMLHttpRequest (better compatibility than fetch)
    var xhr = new XMLHttpRequest();
    xhr.open("POST", API_ENDPOINT, true);
    xhr.setRequestHeader("Content-Type", "application/json");
    
    // Set timeout (30 seconds)
    xhr.timeout = 30000;
    
    // Handle successful response
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                var response = JSON.parse(xhr.responseText);
                
                console.log("✅ UPLOAD SUCCESSFUL!");
                console.log("  Response:", response);
                
                // Update Storyline variables with response data
                player.SetVar("UploadStatus", "success");
                player.SetVar("uploadedSessionId", response.sessionId || sessionId);
                
                if (response.sessionCount) {
                    player.SetVar("totalSessions", response.sessionCount.total || 0);
                }
                
                if (response.s3Locations) {
                    player.SetVar("s3SessionLocation", response.s3Locations.session || "");
                }
                
                // Log success details
                console.log("📊 Upload Details:");
                console.log("  - Session ID:", response.sessionId);
                console.log("  - Docebo ID:", response.doceboId);
                console.log("  - Total Sessions:", response.sessionCount ? response.sessionCount.total : "N/A");
                console.log("  - S3 Location:", response.s3Locations ? response.s3Locations.session : "N/A");
                
                // Optional: Show success message to user
                // alert("✓ Conversation saved successfully!");
                
            } catch (e) {
                console.error("❌ Error parsing response:", e);
                player.SetVar("UploadStatus", "error");
                player.SetVar("UploadError", "Invalid response from server");
            }
        } else {
            // Handle HTTP error
            var errorMessage = "Upload failed (HTTP " + xhr.status + ")";
            
            try {
                var errorResponse = JSON.parse(xhr.responseText);
                errorMessage = errorResponse.error || errorMessage;
            } catch (e) {
                // Use default error message
            }
            
            console.error("❌ UPLOAD FAILED:", errorMessage);
            player.SetVar("UploadStatus", "error");
            player.SetVar("UploadError", errorMessage);
            
            // Optional: Show error to user
            // alert("Upload failed: " + errorMessage);
        }
    };
    
    // Handle network errors
    xhr.onerror = function() {
        console.error("❌ NETWORK ERROR: Unable to reach the server");
        console.error("  Check your internet connection and API endpoint URL");
        player.SetVar("UploadStatus", "error");
        player.SetVar("UploadError", "Network error - check connection");
        
        // Optional: Show error to user
        // alert("Network error: Unable to save conversation. Please check your internet connection.");
    };
    
    // Handle timeout
    xhr.ontimeout = function() {
        console.error("❌ TIMEOUT: Upload took too long");
        player.SetVar("UploadStatus", "error");
        player.SetVar("UploadError", "Upload timeout - please try again");
        
        // Optional: Show error to user
        // alert("Upload timed out. Please try again.");
    };
    
    // Send the request
    try {
        xhr.send(JSON.stringify(payload));
        console.log("⏳ Request sent, waiting for response...");
    } catch (e) {
        console.error("❌ ERROR sending request:", e);
        player.SetVar("UploadStatus", "error");
        player.SetVar("UploadError", "Failed to send request: " + e.message);
    }
    
})();

// ============================================================================
// END OF SCRIPT
// ============================================================================

console.log("=== Upload script loaded ===");


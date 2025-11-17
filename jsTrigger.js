// CHAT LOG UPLOAD WITH AWS LAMBDA AND S3 (APPEND MODE)
// This script uploads chat logs to S3, appending to existing files for the same doceboId

(function () {
    var player = GetPlayer();
    
    // Get transcript data
    var transcript = player.GetVar("finalTranscript") || player.GetVar("transcript") || "";
    
    // Validate transcript
    if (!transcript || transcript.trim() === "") {
        console.error("No transcript data available");
        player.SetVar("UploadStatus", "error:no_transcript");
        return;
    }
    
    // Get required variables
    var title = player.GetVar("title") || "Value-Based Communication Training";
    var participant1Role = player.GetVar("participant1Role") || "Mentor";
    var participant2Role = player.GetVar("participant2Role") || "Intuit Expert";
    var mentorName = player.GetVar("mentorName") || "Jordan";
    var doceboId = player.GetVar("doceboID") || "No doceboID set";
    var userId = player.GetVar("UserId") || "unknown";
    
    // Get learning context data
    var learningObjectives = player.GetVar("learningObjectives") || "";
    var scenarioContext = player.GetVar("scenarioContext") || "";
    var keyTalkingPoints = player.GetVar("keyTalkingPoints") || "";
    var successCriteria = player.GetVar("successCriteria") || "";
    
    // Generate session ID if not exists
    var sessionId = player.GetVar("SessionId");
    if (!sessionId) {
        sessionId = "session-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9);
        player.SetVar("SessionId", sessionId);
    }
    
    // Prepare chat log payload
    var chatLogPayload = {
        transcript: transcript,
        title: title,
        participant1Role: participant1Role,
        participant2Role: participant2Role,
        mentorName: mentorName,
        userId: userId,
        learningObjectives: learningObjectives,
        scenarioContext: scenarioContext,
        keyTalkingPoints: keyTalkingPoints,
        successCriteria: successCriteria
    };
    
    // Wrapper with required fields
    var payload = {
        doceboId: doceboId,
        sessionId: sessionId,
        chatLog: chatLogPayload,
        timestamp: Date.now()
    };
    
    console.log("Preparing to upload chat log...");
    console.log("Session ID:", sessionId);
    console.log("Docebo ID:", doceboId);
    console.log("Transcript length:", transcript.length);
    
    // API Gateway endpoint for chat log upload (REPLACE WITH YOUR URL)
    var apiUrl = "https://YOUR-API-GATEWAY-URL.amazonaws.com/dev/chatLogUpload";
    
    // Show upload status
    player.SetVar("UploadStatus", "uploading");
    
    // Upload to Lambda
    fetch(apiUrl, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    })
    .then(function (response) {
        console.log("Response status:", response.status);
        if (!response.ok) {
            throw new Error("HTTP " + response.status + " - " + response.statusText);
        }
        return response.json();
    })
    .then(function (data) {
        console.log("Upload successful:", data);
        player.SetVar("UploadStatus", "success");
        player.SetVar("ChatLogStatus", data.status); // "created" or "appended"
        player.SetVar("ChatLogS3Key", data.key);
        player.SetVar("TotalChatEntries", data.totalEntries);
        
        // Optional: Show success message
        if (data.status === "created") {
            console.log("✅ New chat log created for doceboId:", data.doceboId);
        } else {
            console.log("✅ Chat log appended for doceboId:", data.doceboId);
        }
        console.log("📁 S3 Location:", data.key);
        console.log("📊 Total entries:", data.totalEntries);
    })
    .catch(function (error) {
        console.error("Upload failed:", error);
        player.SetVar("UploadStatus", "error");
        player.SetVar("UploadError", error.message);
        
        // Optional: Show error message
        console.error("❌ Upload failed:", error.message);
    });
})();

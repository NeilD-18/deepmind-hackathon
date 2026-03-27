const WebSocket = require('ws');

class GeminiProxy {
  constructor(clientWs, bktEngine) {
    this.clientWs = clientWs;
    this.bktEngine = bktEngine;
    this.isMocking = true; // Hardcoded mock mode until real key is provided

    console.log(`[GeminiProxy] Initialized session`);
    
    setTimeout(() => {
      this.clientWs.send(JSON.stringify({ type: 'ai_connected' }));
      this._mockDelaySend("Hi there! I'm Pip! Let's work on our multiplication today. Can you help me group these eggs?", 2000);
    }, 1000);
  }

  updateSystemPrompt() {
    const state = this.bktEngine.getState();
    const prompt = `System Prompt Update: The kid is learning ${state.concept}. Current Engagement: ${state.engagement}. Mastery Probability: ${(state.mastery * 100).toFixed(1)}%. Adjust tone and pacing appropriately.`;
    console.log(`[GeminiProxy Context Info]: ${prompt}`);
    
    if (this.isMocking) {
      if (state.engagement === 'CONFUSED') {
        this._mockDelaySend("It looks like you might be a bit stuck. That's totally okay! Should we try a simpler approach?", 2000);
      } else if (state.engagement === 'LOST') {
        this._mockDelaySend("Let's pause for a second. Multiplication can be tricky, let's step back and look at it again.", 1500);
      }
    }
  }

  sendDiagramEvent(description) {
    console.log(`[GeminiProxy Event Injector]: ${description}`);
    if (this.isMocking) {
      if (description.includes("full")) {
        this._mockDelaySend("Nice! That group is completely full. Can you try the next set?", 1500);
      }
    }
  }

  _mockDelaySend(text, ms) {
    setTimeout(() => {
      console.log(`[GeminiProxy TTS Stream] -> ${text}`);
      this.clientWs.send(JSON.stringify({ type: 'ai_reply', text: text }));
    }, ms);
  }

  close() {
    console.log(`[GeminiProxy] Session closed`);
  }
}

module.exports = { GeminiProxy };

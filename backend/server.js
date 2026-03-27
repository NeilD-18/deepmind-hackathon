const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
require('dotenv').config();

const { BktEngine } = require('./services/bktEngine');
const { GeminiProxy } = require('./services/geminiProxy');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = 3001;
const bktEngine = new BktEngine();

app.get('/api/status', (req, res) => res.json({ status: 'ok', bkt: bktEngine.getState() }));

wss.on('connection', (ws) => {
  console.log('--- Client Connected ---');
  const proxy = new GeminiProxy(ws, bktEngine);

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message.toString());
      
      switch (data.type) {
        case 'camera_frame':
          // Ignoring base64 image strings in console logs to avoid spam
          break;
        case 'engagement_update':
          console.log(`[Frontend Event]: User state changed to ${data.state}`);
          bktEngine.updateEngagement(data.state);
          proxy.updateSystemPrompt();
          break;
        case 'diagram_interaction':
          console.log(`[Frontend Event]: Diagram interaction -> ${data.description}`);
          proxy.sendDiagramEvent(data.description);
          break;
        case 'bkt_answer':
          console.log(`[Frontend Event]: BKT Answer -> ${data.correct}`);
          bktEngine.updateAnswer(data.correct);
          ws.send(JSON.stringify({ type: 'bkt_update', state: bktEngine.getState() }));
          proxy.updateSystemPrompt();
          break;
        default:
          console.log('[Frontend Event]: Unknown type ->', data.type);
      }
    } catch (e) {
      console.error('Error parsing WS message', e);
    }
  });

  ws.on('close', () => {
    console.log('--- Client Disconnected ---');
    proxy.close();
  });
});

server.listen(PORT, () => console.log(`Backend attached to port ${PORT} with WS`));

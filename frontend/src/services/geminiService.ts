import { GoogleGenAI } from "@google/genai";

function getApiKey(): string {
  if (typeof process === "undefined" || !process.env?.GEMINI_API_KEY) {
    return "";
  }
  return process.env.GEMINI_API_KEY;
}

/** No key, explicit mock token, or placeholder from .env.example → skip Gemini. */
function isMockMode(): boolean {
  const key = getApiKey().trim();
  if (!key) return true;
  if (key === "mock") return true;
  if (key === "MY_GEMINI_API_KEY") return true;
  return false;
}

export class GeminiService {
  private ai: GoogleGenAI | null = null;

  private getClient(): GoogleGenAI {
    if (isMockMode()) {
      throw new Error("GeminiService: API client unavailable in mock mode");
    }
    if (!this.ai) {
      this.ai = new GoogleGenAI({ apiKey: getApiKey() });
    }
    return this.ai;
  }

  async generateCompletionBadge(topic: string): Promise<string | null> {
    if (isMockMode()) {
      await new Promise((r) => setTimeout(r, 450));
      const seed = encodeURIComponent(topic.slice(0, 48) || "badge");
      return `https://picsum.photos/seed/${seed}/800/600`;
    }

    try {
      const response = await this.getClient().models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: {
          parts: [
            {
              text: `A cinematic, artistic postcard celebrating the completion of a lesson on ${topic}. 
                     The style should be minimal, atmospheric, with warm lighting and elegant typography 
                     integrated into the scene. High quality, 4k, artistic composition.`,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: "4:3",
            imageSize: "1K",
          },
        },
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      return null;
    } catch (error) {
      console.error("Error generating badge:", error);
      return null;
    }
  }
}

export const geminiService = new GeminiService();

import { GoogleGenAI, Type } from "@google/genai";
import { AIAnalysisResult, GridType } from "../types";

const initGenAI = () => {
  // Always create a new instance to pick up the latest key if it changed via selection
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzeImageForSlicing = async (base64Image: string): Promise<AIAnalysisResult> => {
  try {
    const ai = initGenAI();
    
    // Remove header if present (e.g., "data:image/jpeg;base64,")
    const cleanBase64 = base64Image.split(',')[1] || base64Image;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64,
            },
          },
          {
            text: `Analyze this image composition and suggest the best way to slice it for a social media post grid.
            Options are: 
            - '4x4' (16-grid): For very high detail, large complex images, or rich information density.
            - '3x3' (Standard Square grid): For standard balanced compositions.
            - '2x2' (Small Square): For simpler icons or logos.
            - '3x1' (Panorama/Horizontal): For wide landscapes.
            - '1x3' (Vertical/Tall): For tall portraits or skyscrapers.
            - '2x1' (Horizontal Split): For comparison or wide simple shots.
            - '1x2' (Vertical Split): For tall simple shots.
            
            Return JSON with:
            - recommendedGrid: one of the options above.
            - reason: A short explanation (max 20 words) in Chinese.
            `,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                recommendedGrid: { 
                    type: Type.STRING,
                    enum: ['4x4', '3x3', '3x1', '1x3', '2x2', '2x1', '1x2']
                },
                reason: { type: Type.STRING }
            },
            required: ["recommendedGrid", "reason"]
        }
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const result = JSON.parse(text) as AIAnalysisResult;
    return result;

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    // Fallback default
    return {
      recommendedGrid: '3x3',
      reason: 'AI 服务暂时不可用，默认推荐九宫格。'
    };
  }
};

export const generateAiVideo = async (base64Image: string): Promise<string> => {
    const ai = initGenAI();
    const cleanBase64 = base64Image.split(',')[1] || base64Image;

    // Use Veo for video generation as requested for "GIF/Motion" capability
    let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: 'Animate this image slightly, adding cinematic movement and depth, keeping the original composition.',
        image: {
            imageBytes: cleanBase64,
            mimeType: 'image/jpeg', 
        },
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: '1:1' // Defaulting to square for social media compatibility
        }
    });

    // Poll for completion
    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video generation failed");

    // Fetch the actual video bytes using the API key
    const response = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
    const blob = await response.blob();
    return URL.createObjectURL(blob);
};
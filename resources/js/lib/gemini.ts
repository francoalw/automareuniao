import { GoogleGenAI } from "@google/genai";

// O Vite exige o prefixo import.meta.env para expor variáveis ao navegador
export const ai = new GoogleGenAI({ 
    apiKey: import.meta.env.VITE_GEMINI_API_KEY 
});
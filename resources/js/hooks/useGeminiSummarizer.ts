import { useState, useCallback } from 'react';
import { ai } from '@/lib/gemini';
import { Type } from '@google/genai';

export interface MeetingMinutes {
  summary: string;
  actionItems: string[];
  decisions: string[];
  attendees: string[]; // Inferred
}

export function useGeminiSummarizer() {
  const [minutes, setMinutes] = useState<MeetingMinutes>({
    summary: '',
    actionItems: [],
    decisions: [],
    attendees: []
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const [lastProcessedLength, setLastProcessedLength] = useState(0);

  const updateMinutes = useCallback(async (fullTranscript: string) => {
    if (!fullTranscript || fullTranscript.length === lastProcessedLength) return;
    
    setIsUpdating(true);
    
    try {
      // Only process the new part if it's very long, but for context, 
      // it's often better to send the whole thing or a sliding window.
      // For simplicity in this demo, we send the whole transcript 
      // but ask the model to *update* the minutes.
      
      const prompt = `
        You are an expert meeting secretary. 
        Analyze the following meeting transcript and extract/update the meeting minutes.
        
        Current Transcript:
        "${fullTranscript}"
        
        Return a JSON object with:
        - summary: A concise summary of the discussion so far (in Portuguese).
        - actionItems: A list of action items assigned to people (in Portuguese).
        - decisions: A list of decisions made (in Portuguese).
        - attendees: A list of people identified in the meeting (inferred from context).
      `;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              actionItems: { type: Type.ARRAY, items: { type: Type.STRING } },
              decisions: { type: Type.ARRAY, items: { type: Type.STRING } },
              attendees: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
          }
        }
      });

      const text = response.text;
      if (text) {
        const newMinutes = JSON.parse(text) as MeetingMinutes;
        setMinutes(newMinutes);
        setLastProcessedLength(fullTranscript.length);
      }
    } catch (error) {
      console.error("Error updating minutes:", error);
    } finally {
      setIsUpdating(false);
    }
  }, [lastProcessedLength]);

  return {
    minutes,
    isUpdating,
    updateMinutes
  };
}

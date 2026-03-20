import {useState, useCallback} from 'react';
import {ai} from '@/lib/gemini';
import {Type} from '@google/genai';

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
            //prompt system

            const prompt = `
        Você é um experiente secretário de reuniões.
        Analise a transcrição da reunião a seguir e extraia/atualize a ata da reunião.
        Se alguma palavra dita não for clara, a substitua por outra foneticamente semelhante e que se encaixe ao contexto.

        Current Transcript:
        "${fullTranscript}"

        # Retorne um PDF com:

        ## Resumo:
        - Um resumo conciso da discussão até o momento (em português).

        ## Ações:
        - Uma lista de ações atribuídas às pessoas (em português).

        ## Decisões:
        - Uma lista das decisões tomadas (em português).
        `;

            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            summary: {type: Type.STRING},
                            actionItems: {type: Type.ARRAY, items: {type: Type.STRING}},
                            decisions: {type: Type.ARRAY, items: {type: Type.STRING}},
                            attendees: {type: Type.ARRAY, items: {type: Type.STRING}}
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

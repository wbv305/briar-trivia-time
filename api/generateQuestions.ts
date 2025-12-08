import { GoogleGenAI, Type } from "@google/genai";
import { Topic, Question } from '../types';

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { topic, count } = req.body;

    if (!process.env.API_KEY) {
        console.error("API_KEY is missing from server environment variables.");
        return res.status(500).json({ error: "Server configuration error" });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const cleanAndParseJSON = (text: string) => {
        try {
            // Remove markdown code blocks if present
            let cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(cleanText);
        } catch (e) {
            console.error("JSON Parse Error", e);
            return [];
        }
    };

    const fallbackQuestions = (topic: Topic, count: number): Question[] => {
        if (topic === 'Organelles') {
            return Array(count).fill(null).map((_, i) => ({
                id: `fb-${i}`,
                text: `(Fallback) The powerhouse of the cell ${i + 1}`,
                answer: "Mitochondria",
                options: ["Mitochondria", "Nucleus", "Ribosome", "Golgi Apparatus"],
                type: 'Organelles'
            }));
        } else {
            return Array(count).fill(null).map((_, i) => ({
                id: `fb-${i}`,
                text: `(Fallback) Common difference of 2, 4, 6, 8...`,
                answer: "2",
                options: ["2", "4", "6", "8"],
                type: 'Sequences'
            }));
        }
    };

    let systemInstruction = "";
    let prompt = "";

    if (topic === 'Organelles') {
        systemInstruction = "You are a biology expert. Generate trivia questions where the description of a cell organelle is provided, and the answer is the name of the organelle. Provide 4 multiple choice options.";
        prompt = `Generate ${count} unique trivia questions about Organelles. Each question should be a description. The answer should be the specific organelle name (e.g., Mitochondria, Nucleus, Ribosome). 
        Provide 4 distinct options for each question, one being the correct answer. Ensure strict JSON output.`;
    } else {
        systemInstruction = "You are a math expert specializing in arithmetic and geometric sequences. Generate problems asking for common ratios, common differences, or explicit/recursive equations. Provide 4 multiple choice options.";
        prompt = `Generate ${count} unique trivia questions about Sequences. 
        Include a mix of:
        1. "Find the common ratio of the geometric sequence: [sequence]"
        2. "Find the common difference of the arithmetic sequence: [sequence]"
        3. "Find the explicit equation for the arithmetic sequence: [sequence]"
        4. "Find the recursive equation for the arithmetic sequence: [sequence]"
        
        Rules:
        - For recursive equations, YOU MUST INCLUDE the first term (e.g., "a_1 = 2, a_n = a_{n-1} + 4").
        - For explicit equations, use standard notation (e.g., "a_n = 3n + 1").
        - Ensure all 4 options are mathematically distinct. Do not provide equivalent values (e.g., do not list "0.5" and "1/2" as separate options).
        - Provide 4 distinct options for each question, one being the correct answer.`;
    }

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                systemInstruction: systemInstruction,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            text: { type: Type.STRING },
                            answer: { type: Type.STRING },
                            options: { 
                                type: Type.ARRAY,
                                items: { type: Type.STRING }
                            }
                        },
                        required: ["text", "answer", "options"]
                    }
                }
            }
        });

        const rawData = response.text;
        if (!rawData) throw new Error("No data returned from Gemini");
        
        let parsed = cleanAndParseJSON(rawData);

        // Handle inconsistent wrapping
        if (!Array.isArray(parsed) && parsed.questions && Array.isArray(parsed.questions)) {
            parsed = parsed.questions;
        } else if (!Array.isArray(parsed)) {
             const values = Object.values(parsed);
             const foundArray = values.find(v => Array.isArray(v));
             parsed = foundArray || [];
        }
        
        const finalQuestions = parsed.map((item: any, index: number) => {
            const answerStr = String(item.answer).trim();
            let optionsStr = Array.isArray(item.options) 
                ? item.options.map((o: any) => String(o).trim())
                : [];
            
            // Ensure we have at least 4 options if possible, or use what we have
            if (optionsStr.length === 0) {
                optionsStr = [answerStr, "N/A", "N/A", "N/A"];
            }

            // Ensure the exact answer string is in the options list
            // Use case-insensitive find to prevent duplicates like "3" vs "3 "
            const matchIndex = optionsStr.findIndex((o: string) => o.toLowerCase() === answerStr.toLowerCase());
            
            if (matchIndex === -1) {
                // Answer not found in options, replace a random option
                // If we have less than 4, just push it
                if (optionsStr.length < 4) {
                    optionsStr.push(answerStr);
                } else {
                    const replaceIdx = Math.floor(Math.random() * optionsStr.length);
                    optionsStr[replaceIdx] = answerStr;
                }
            } else {
                // Sync the option text to match answer text exactly for === comparison safety
                optionsStr[matchIndex] = answerStr;
            }

            return {
                id: `q-${Date.now()}-${index}`,
                text: item.text,
                answer: answerStr,
                options: optionsStr, 
                type: topic
            };
        });

        return res.status(200).json(finalQuestions);

    } catch (error) {
        console.error("Gemini Generation Error:", error);
        // Fallback runs on server side now
        return res.status(200).json(fallbackQuestions(topic, count));
    }
}
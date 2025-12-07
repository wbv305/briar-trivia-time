import { Question, Topic } from '../types';

export const generateQuestions = async (topic: Topic, count: number): Promise<Question[]> => {
    try {
        const response = await fetch('/api/generateQuestions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ topic, count }),
        });

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const data: Question[] = await response.json();
        return data;
    } catch (error) {
        console.error("Failed to fetch questions from API:", error);
        
        // Client-side emergency fallback if the API is completely unreachable
        return fallbackClientQuestions(topic, count);
    }
};

const fallbackClientQuestions = (topic: Topic, count: number): Question[] => {
    // This is a minimal client-side fallback in case the fetch itself fails (network error)
    if (topic === 'Organelles') {
        return Array(count).fill(null).map((_, i) => ({
            id: `fb-client-${i}`,
            text: `(Offline Mode) The powerhouse of the cell ${i + 1}`,
            answer: "Mitochondria",
            options: ["Mitochondria", "Nucleus", "Ribosome", "Golgi Apparatus"],
            type: 'Organelles'
        }));
    } else {
        return Array(count).fill(null).map((_, i) => ({
            id: `fb-client-${i}`,
            text: `(Offline Mode) Common difference of 2, 4, 6, 8...`,
            answer: "2",
            options: ["2", "4", "6", "8"],
            type: 'Sequences'
        }));
    }
};
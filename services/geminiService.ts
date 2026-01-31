import { GoogleGenAI, Type } from "@google/genai";
import { Question, ClassLevel } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Local generator for offline mode or fallback
const generateOfflineQuestions = (grade: ClassLevel, count: number): Question[] => {
  const questions: Question[] = [];
  
  for (let i = 0; i < count; i++) {
    const type = Math.random();
    let question: Question;

    // 30% Chance of Geometry/Word problem (Simple)
    if (type > 0.7 && grade > 2) {
      const shape = Math.random() > 0.5 ? 'square' : 'rectangle';
      const side = Math.floor(Math.random() * 10) + 2;
      const side2 = Math.floor(Math.random() * 10) + 2;
      
      let qText = "", ans = 0;
      if (shape === 'square') {
         qText = `What is the area of a square with side ${side}?`;
         ans = side * side;
      } else {
         qText = `What is the perimeter of a rectangle with sides ${side} and ${side2}?`;
         ans = 2 * (side + side2);
      }

      const wrong1 = ans + 2;
      const wrong2 = ans - 2 > 0 ? ans - 2 : ans + 5;
      const wrong3 = ans + 10;
      
      question = {
        id: `offline-geo-${Date.now()}-${i}`,
        text: qText,
        options: [ans.toString(), wrong1.toString(), wrong2.toString(), wrong3.toString()].sort(() => Math.random() - 0.5),
        correctAnswer: ans.toString(),
        explanation: "Use the basic formulas for Area and Perimeter."
      };

    } else {
      // Arithmetic Mix
      const operators = grade <= 2 ? ['+', '-'] : grade <= 4 ? ['+', '-', '*'] : ['+', '-', '*', '/'];
      const operator = operators[Math.floor(Math.random() * operators.length)];
      let a = 0, b = 0, ans = 0;
      const maxNum = grade * 12; 

      switch(operator) {
        case '+': 
          a = Math.floor(Math.random() * maxNum) + 1;
          b = Math.floor(Math.random() * maxNum) + 1;
          ans = a + b;
          break;
        case '-':
          a = Math.floor(Math.random() * maxNum) + 5;
          b = Math.floor(Math.random() * a); 
          ans = a - b;
          break;
        case '*':
          a = Math.floor(Math.random() * (grade === 2 ? 5 : 12)) + 1;
          b = Math.floor(Math.random() * 10) + 1;
          ans = a * b;
          break;
        case '/':
          b = Math.floor(Math.random() * 10) + 2;
          ans = Math.floor(Math.random() * 10) + 1;
          a = b * ans; 
          break;
      }

      const wrong1 = ans + Math.floor(Math.random() * 5) + 1;
      const wrong2 = Math.max(0, ans - Math.floor(Math.random() * 5) - 1);
      const wrong3 = ans + 10;
      
      const options = [ans.toString(), wrong1.toString(), wrong2.toString(), wrong3.toString()]
        .sort(() => Math.random() - 0.5);

      question = {
        id: `offline-${Date.now()}-${i}`,
        text: `What is ${a} ${operator === '*' ? '×' : operator === '/' ? '÷' : operator} ${b}?`,
        options,
        correctAnswer: ans.toString(),
        explanation: `The calculation is ${a} ${operator} ${b} = ${ans}`
      };
    }
    
    questions.push(question);
  }
  return questions;
};

export const generateQuestions = async (
  grade: ClassLevel,
  count: number,
  isMock: boolean
): Promise<Question[]> => {
  // If API Key is missing, go straight to offline mode
  if (!process.env.API_KEY) {
    console.warn("No API Key found, using offline mode.");
    return generateOfflineQuestions(grade, count);
  }

  // STRICT RULE: Mixed topics, no specific chapter binding.
  const prompt = `
    Generate ${count} math questions for a Grade ${grade} student.
    
    CRITICAL RULES:
    1. MIXED TOPICS: You MUST generate a mix of questions from ALL valid math topics for Grade ${grade} (e.g., Arithmetic, Geometry, Algebra, Logic, Data Handling, Fractions, Time, Money). 
    2. DO NOT focus on a single chapter (e.g., do NOT just output Polynomials for Grade 9).
    3. DIFFICULTY: Easy to Medium. Solvable via Mental Math.
    4. FORMAT: 4 Multiple Choice Options.
    5. Output strictly valid JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: "You are a math engine for a kids app. You generate random mixed-bag math quizzes.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              options: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING }, 
              },
              correctAnswer: { type: Type.STRING },
              explanation: { type: Type.STRING }
            },
            required: ["text", "options", "correctAnswer", "explanation"]
          }
        }
      }
    });

    const rawData = response.text;
    if (!rawData) throw new Error("No data");

    const parsedData = JSON.parse(rawData);
    
    return parsedData.map((q: any, index: number) => ({
      id: `${grade}-${Date.now()}-${index}`,
      text: q.text,
      options: q.options,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation
    }));

  } catch (error) {
    console.error("Gemini API failed, switching to offline mode:", error);
    return generateOfflineQuestions(grade, count);
  }
};
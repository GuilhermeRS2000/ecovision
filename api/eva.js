
import { GoogleGenAI } from "@google/genai";
import { PROMPT_EVA } from "../config/prompt.js";

export default async function handler(req, res) {

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        return res.status(204).end();
    }

    if (req.method !== "POST") {
        return res.status(405).json({
            erro: "Método não permitido."
        });
    }

    try {

        const {
            regiao = "",
            ocorrencia = "",
            pergunta = ""
        } = req.body || {};

        if (
            typeof regiao !== "string" ||
            typeof ocorrencia !== "string" ||
            typeof pergunta !== "string" ||
            !pergunta.trim() ||
            pergunta.length > 1000 ||
            regiao.length > 100 ||
            ocorrencia.length > 300
        ) {
            return res.status(400).json({
                erro: "Informações inválidas."
            });
        }

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        const resposta = await ai.models.generateContent({
            model: process.env.GEMINI_MODEL || "gemini-2.5-flash",

            contents: JSON.stringify({
                regiao,
                ocorrencia,
                pergunta
            }),

            config: {
                systemInstruction: PROMPT_EVA,
                temperature: 0.4,
                maxOutputTokens: 2048
            }
        });

        if (!resposta.text) {
            throw new Error("Resposta vazia do Gemini.");
        }

        return res.status(200).json({
            sucesso: true,
            resposta: resposta.text
        });

    } catch (erro) {

        console.error("Erro na EVA:", erro.message);

        return res.status(500).json({
            sucesso: false,
            erro: "Não foi possível consultar a EVA."
        });
    }
}

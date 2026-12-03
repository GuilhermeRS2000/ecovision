
import { GoogleGenAI } from "@google/genai";
import { PROMPT_EVA } from "../config/prompt.js";
import { gerarContextoRAG } from "../services/rag.js";

export default async function handler(req, res) {

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader(
        "Access-Control-Allow-Methods",
        "POST, OPTIONS"
    );
    res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type"
    );

    if (req.method === "OPTIONS") {
        return res.status(204).end();
    }

    if (req.method !== "POST") {
        return res.status(405).json({
            erro: "Método não permitido."
        });
    }

    try {
const inicioTotal = performance.now();
        const {
            regiao = "",
            ocorrencia = "",
            pergunta = "",
            historico = []
        } = req.body || {};

        if (
            typeof pergunta !== "string" ||
            !pergunta.trim() ||
            pergunta.length > 1000 ||
            typeof regiao !== "string" ||
            regiao.length > 100 ||
            typeof ocorrencia !== "string" ||
            ocorrencia.length > 300 ||
            !Array.isArray(historico)
        ) {
            return res.status(400).json({
                erro: "Informações inválidas."
            });
        }


        // INICIALIZAÇÃO DO GEMINI

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });


        // MEMÓRIA CONVERSACIONAL

        const mensagens = historico
            .slice(-20)
            .filter(mensagem =>
                mensagem &&
                ["user", "model"].includes(mensagem.role) &&
                typeof mensagem.texto === "string"
            )
            .map(mensagem => ({
                role: mensagem.role,
                parts: [{
                    text: mensagem.texto.slice(0, 6000)
                }]
            }));


        // NOVO: CONTEXTO PARA A BUSCA

        const contextoAnterior = mensagens
            .slice(-4)
            .map(mensagem => mensagem.parts[0].text)
            .join(" ")
            .slice(-4000);


        // NOVO: RECUPERAÇÃO DE CONHECIMENTO (RAG)

     const inicioRAG = performance.now();

const conhecimento = gerarContextoRAG(
    pergunta,
    `${regiao} ${ocorrencia} ${contextoAnterior}`
);

console.log(
    "Tempo RAG:",
    (performance.now() - inicioRAG).toFixed(2),
    "ms"
);


        // NOVO: INSTRUÇÕES ESPECIALIZADAS

        const instrucaoCompleta = `

${PROMPT_EVA}

BASE DE CONHECIMENTO RECUPERADA:

${conhecimento || "Nenhum registro específico encontrado."}

Utilize os registros acima somente quando
forem relevantes para a pergunta atual.

        `;


        // ADICIONAR A PERGUNTA ATUAL

        mensagens.push({
            role: "user",
            parts: [{
                text: JSON.stringify({
                    regiao,
                    ocorrencia,
                    pergunta
                })
            }]
        });


        // CONSULTAR O GEMINI
        const inicioGemini = performance.now();
        const resposta = await ai.models.generateContent({

            model:
                process.env.GEMINI_MODEL ||
                "gemini-2.5-flash",

            contents: mensagens,

            config: {
                systemInstruction: instrucaoCompleta,
                temperature: 0.6,
                maxOutputTokens: 2048
            }

        });
        console.log(
    "Tempo Gemini:",
    (performance.now() - inicioGemini).toFixed(2),
    "ms"
);

console.log(
    "Tempo total:",
    (performance.now() - inicioTotal).toFixed(2),
    "ms"
);


        // VALIDAR A RESPOSTA

        if (!resposta.text) {
            throw new Error("Resposta vazia do Gemini.");
        }


        // RETORNAR A RESPOSTA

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

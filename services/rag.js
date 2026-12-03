
import { readFileSync } from "node:fs";

// CARREGAMENTO DA BASE DE CONHECIMENTO

const arquivos = [
    "agua",
    "sustentabilidade",
    "reciclagem",
    "biodiversidade",
    "energia",
    "poluicao",
    "ods",
    "ecovision"
];

const baseConhecimento = arquivos.flatMap(arquivo => {

    const caminho = new URL(
        `../knowledge/${arquivo}.json`,
        import.meta.url
    );

    return JSON.parse(
        readFileSync(caminho, "utf-8")
    );

});


// NORMALIZAÇÃO DOS TEXTOS

function normalizar(texto) {

    return String(texto)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

}


// RECUPERAÇÃO DE CONHECIMENTOS

export function buscarConhecimento(
    pergunta,
    contexto = "",
    limite = 4
) {

    const consulta = normalizar(pergunta);
    const contextoNormalizado = normalizar(contexto);

    function contem(texto, termo) {

        return ` ${texto} `.includes(` ${termo} `);

    }

    const resultados = baseConhecimento.map(item => {

        let pontuacao = 0;

        for (const palavra of item.palavrasChave) {

            const termo = normalizar(palavra);

            if (!termo) continue;

            const peso = termo.includes(" ") ? 4 : 2;

            if (contem(consulta, termo)) {

                pontuacao += peso;

            }

            if (contem(contextoNormalizado, termo)) {

                pontuacao += peso * 0.25;

            }

        }

        const titulo = normalizar(item.titulo);

        if (titulo && contem(consulta, titulo)) {

            pontuacao += 5;

        }

        return {
            ...item,
            pontuacao
        };

    });

    return resultados

        .filter(item => item.pontuacao > 0)

        .sort((a, b) =>
            b.pontuacao - a.pontuacao
        )

        .slice(0, limite);

}


// PREPARAÇÃO DO CONTEXTO PARA O GEMINI

export function gerarContextoRAG(
    pergunta,
    contexto = ""
) {

    const conhecimentos = buscarConhecimento(
        pergunta,
        contexto
    );

    if (conhecimentos.length === 0) {

        return "";

    }

    return conhecimentos.map(item => `

IDENTIFICADOR: ${item.id}

ASSUNTO: ${item.titulo}

CONHECIMENTO:
${item.conteudo}

ODS ASSOCIADAS:
${item.ods.join(", ")}

    `).join("\n----------------\n");

}

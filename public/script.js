
const botao = document.getElementById("consultar");
const resposta = document.getElementById("resposta");

botao.addEventListener("click", consultarEVA);

async function consultarEVA() {

    const regiao = document.getElementById("regiao").value;
    const ocorrencia = document.getElementById("ocorrencia").value;
    const pergunta = document.getElementById("pergunta").value;

    if (!pergunta.trim()) {
        resposta.textContent = "Digite uma pergunta para a EVA.";
        return;
    }

    botao.disabled = true;
    resposta.textContent = "EVA está analisando a ocorrência...";

    try {

        const requisicao = await fetch("/api/eva", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                regiao,
                ocorrencia,
                pergunta
            })
        });

        const dados = await requisicao.json();

        if (!requisicao.ok) {
            throw new Error(dados.erro || "Erro na consulta.");
        }

        resposta.innerHTML = DOMPurify.sanitize(
    marked.parse(dados.resposta)
);

    } catch (erro) {

        resposta.textContent =
            "Erro ao consultar a EVA: " + erro.message;

    } finally {

        botao.disabled = false;
    }
}

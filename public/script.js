
const chat = document.getElementById("chat");
const perguntaInput = document.getElementById("pergunta");
const botao = document.getElementById("consultar");
const limpar = document.getElementById("limpar");
const regiaoInput = document.getElementById("regiao");
const ocorrenciaInput = document.getElementById("ocorrencia");

// Memória temporária da conversa.
let historico = [];

// Identificar a versão da interface

const modoPixel =
    window.location.pathname.startsWith("/pixel/");

const avatarChatEVA = modoPixel
    ? "/pixel/assets/icone-eva-pixel.png"
    : "/assets/icone-eva.png";

let processando = false;

const saudacao =
    "Olá, agente! 🌿 Sou a **EVA**, sua assistente " +
    "de inteligência ambiental. Estou pronta para " +
    "auxiliar nas suas missões do EcoVision. " +
    "Como posso ajudar você hoje?";

adicionarMensagem("eva", saudacao);


/* =========================================
   EFEITO MÁQUINA DE ESCREVER
   EVA PIXEL EDITION
========================================= */

function animarTexto(elemento) {

    const velocidade = 12;

    const walker = document.createTreeWalker(
        elemento,
        NodeFilter.SHOW_TEXT
    );

    const partes = [];

    while (walker.nextNode()) {

        const no = walker.currentNode;

        partes.push({
            no: no,
            texto: no.textContent
        });

    }

    const reduzirMovimento = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reduzirMovimento) return;

    partes.forEach(parte => {

        parte.no.textContent = "";

    });

    let indiceParte = 0;
    let indiceLetra = 0;

    function finalizar() {

        partes.forEach(parte => {

            parte.no.textContent = parte.texto;

        });

        elemento.classList.remove("escrevendo");

        rolarChat();

    }

    elemento.classList.add("escrevendo");

    function escrever() {

        // Interrompe se a conversa foi apagada.

        if (!elemento.isConnected) return;

        if (indiceParte >= partes.length) {

            finalizar();

            return;

        }

        const parte = partes[indiceParte];

        // Exibe até três caracteres por etapa.

        indiceLetra += 3;

        parte.no.textContent =
            parte.texto.slice(0, indiceLetra);

        if (indiceLetra >= parte.texto.length) {

            indiceParte++;

            indiceLetra = 0;

        }

        rolarChat();

        setTimeout(escrever, velocidade);

    }

    escrever();

}


// ADICIONAR MENSAGENS

function adicionarMensagem(tipo, texto) {

    const mensagem = document.createElement("div");

    mensagem.className = `mensagem ${tipo}`;

const avatar = document.createElement("div");

avatar.className = "mini-avatar";

if (tipo === "eva") {

    const imagem = document.createElement("img");

    imagem.src = avatarChatEVA;
    imagem.alt = "EVA";
    imagem.className = "icone-chat-eva";

    avatar.appendChild(imagem);

} else {

    avatar.textContent = "👤";

}

    const balao = document.createElement("div");

    balao.className = "balao";

    const autor = document.createElement("span");

    autor.className = "autor";

    autor.textContent =
        tipo === "eva" ? "EVA" : "VOCÊ";

    const conteudo = document.createElement("div");

    conteudo.className = "conteudo";

    if (
        tipo === "eva" &&
        window.marked &&
        window.DOMPurify
    ) {

        conteudo.innerHTML = DOMPurify.sanitize(
            marked.parse(texto),
            {
                FORBID_TAGS: ["img", "iframe", "form"]
            }
        );

    } else {

        conteudo.textContent = texto;

    }

    balao.appendChild(autor);
    balao.appendChild(conteudo);

    mensagem.appendChild(avatar);
    mensagem.appendChild(balao);

chat.appendChild(mensagem);

// Animação exclusiva da Pixel Edition.

if (modoPixel && tipo === "eva") {

    animarTexto(conteudo);

}

rolarChat();

return mensagem;

}


// ROLAGEM AUTOMÁTICA

function rolarChat() {

    chat.scrollTop = chat.scrollHeight;

}


// ANIMAÇÃO DE PROCESSAMENTO

function mostrarDigitando() {

    const mensagem = document.createElement("div");

    mensagem.className = "mensagem eva";

    mensagem.innerHTML = `
        <div class="mini-avatar">
    <img src="${avatarChatEVA}"
     class="icone-chat-eva"
     alt="EVA">
</div>

        <div class="balao">

            <span class="autor">EVA</span>

            <div class="digitando"
                 aria-label="EVA está processando">

                <span></span>
                <span></span>
                <span></span>

            </div>

        </div>
    `;

    chat.appendChild(mensagem);

    rolarChat();

    return mensagem;

}


// ENVIAR PERGUNTA

async function consultarEVA() {

    if (processando) return;

    const pergunta = perguntaInput.value.trim();

    if (!pergunta) return;

    const regiao = regiaoInput.value;

    const ocorrencia = ocorrenciaInput.value.trim();

    adicionarMensagem("usuario", pergunta);

    perguntaInput.value = "";

    processando = true;

    botao.disabled = true;
    limpar.disabled = true;
    regiaoInput.disabled = true;
    ocorrenciaInput.disabled = true;

    const carregamento = mostrarDigitando();

    try {

        const requisicao = await fetch("/api/eva", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                regiao,
                ocorrencia,
                pergunta,
                historico

            })

        });

        const dados = await requisicao.json();

        if (!requisicao.ok || !dados.resposta) {

            throw new Error(
                dados.erro || "Erro na comunicação."
            );

        }

        carregamento.remove();

        adicionarMensagem("eva", dados.resposta);

        // Salva a pergunta na memória.

        historico.push({

            role: "user",

            texto: JSON.stringify({
                regiao,
                ocorrencia,
                pergunta
            })

        });

        // Salva a resposta da EVA na memória.

        historico.push({

            role: "model",

            texto: dados.resposta

        });

        // Mantém as últimas 20 mensagens.

        historico = historico.slice(-20);

    } catch (erro) {

        carregamento.remove();

        adicionarMensagem(
            "eva",
            "⚠️ Não consegui processar sua mensagem. " +
            "Tente novamente em alguns instantes."
        );

        perguntaInput.value = pergunta;

        console.error(erro);

    } finally {

        processando = false;

        botao.disabled = false;
        limpar.disabled = false;
        regiaoInput.disabled = false;
        ocorrenciaInput.disabled = false;

        perguntaInput.focus();

        rolarChat();

    }

}


// BOTÃO ENVIAR

botao.addEventListener("click", consultarEVA);


// ENVIAR COM ENTER

perguntaInput.addEventListener("keydown", evento => {

    if (
        evento.key === "Enter" &&
        !evento.shiftKey &&
        !evento.isComposing
    ) {

        evento.preventDefault();

        consultarEVA();

    }

});


// INICIAR NOVA CONVERSA

limpar.addEventListener("click", () => {

    if (processando) return;

    historico = [];

    chat.replaceChildren();

    perguntaInput.value = "";

    adicionarMensagem("eva", saudacao);

    perguntaInput.focus();

});

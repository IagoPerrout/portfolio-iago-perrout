function lerSalvo(chave) {
    try {
        return localStorage.getItem(chave);
    } catch (e) {
        return null;
    }
}

function salvar(chave, valor) {
    try {
        localStorage.setItem(chave, valor);
    } catch (e) {
    }
}

function mostrarBoasVindas() {
    const hora = new Date().getHours();
    let saudacao;

    if (hora >= 5 && hora < 12) {
        saudacao = "Bom dia";
    } else if (hora >= 12 && hora < 18) {
        saudacao = "Boa tarde";
    } else {
        saudacao = "Boa noite";
    }

    const nomeSalvo = lerSalvo("nomeVisitante");
    let texto;
    if (nomeSalvo) {
        texto = `${saudacao}, ${nomeSalvo}! Que bom te ver de novo por aqui.`;
    } else {
        texto = `${saudacao}! Seja bem-vindo ao meu portfólio.`;
    }

    const caixa = document.getElementById("boas-vindas");
    const aviso = document.createElement("div");
    aviso.className = "aviso";

    const mensagem = document.createElement("span");
    mensagem.textContent = "👋 " + texto;

    const fechar = document.createElement("button");
    fechar.type = "button";
    fechar.className = "aviso-fechar";
    fechar.textContent = "✕";
    fechar.setAttribute("aria-label", "Fechar mensagem");

    fechar.addEventListener("click", function () {
        aviso.remove();
    });

    aviso.appendChild(mensagem);
    aviso.appendChild(fechar);
    caixa.appendChild(aviso);
}

const formulario = document.getElementById("form-contato");
const campoNome = document.getElementById("nome");
const campoEmail = document.getElementById("email");
const campoMensagem = document.getElementById("mensagem");
const confirmacao = document.getElementById("confirmacao");
const campoCep = document.getElementById("cep");
const botaoCep = document.getElementById("botao-cep");
const carregando = document.getElementById("carregando");
const caixaEndereco = document.getElementById("endereco");

let enderecoAtual = null;
let consultaAtual = 0;

function marcarErro(campo, texto) {
    const erro = document.getElementById("erro-" + campo.id);
    erro.textContent = texto;

    if (texto) {
        campo.classList.add("invalido");
    } else {
        campo.classList.remove("invalido");
    }
}

function validarFormulario() {
    let valido = true;

    const nome = campoNome.value.trim();
    const email = campoEmail.value.trim();
    const mensagem = campoMensagem.value.trim();

    if (nome === "") {
        marcarErro(campoNome, "Preencha seu nome.");
        valido = false;
    } else if (nome.length < 2) {
        marcarErro(campoNome, "O nome precisa ter pelo menos 2 letras.");
        valido = false;
    } else {
        marcarErro(campoNome, "");
    }

    const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email === "") {
        marcarErro(campoEmail, "Preencha seu e-mail.");
        valido = false;
    } else if (!formatoEmail.test(email)) {
        marcarErro(campoEmail, "Esse e-mail não parece válido. Confere se tem @ e ponto.");
        valido = false;
    } else {
        marcarErro(campoEmail, "");
    }

    if (mensagem === "") {
        marcarErro(campoMensagem, "Escreva sua mensagem.");
        valido = false;
    } else if (mensagem.length < 10) {
        marcarErro(campoMensagem, "Escreve um pouco mais, pelo menos 10 caracteres.");
        valido = false;
    } else {
        marcarErro(campoMensagem, "");
    }

    if (!enderecoAtual) {
        const digitos = campoCep.value.replace(/\D/g, "");
        marcarErro(campoCep, digitos.length === 8 ? "Clique em Buscar CEP para confirmar o endereço." : "Informe um CEP com 8 números.");
        valido = false;
    } else {
        marcarErro(campoCep, "");
    }

    return valido;
}

formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    confirmacao.hidden = true;

    if (!validarFormulario()) {
        formulario.querySelector(".invalido").focus();
        return;
    }

    const nome = campoNome.value.trim();
    const primeiroNome = nome.split(" ")[0];

    contatos.unshift({
        id: Date.now(),
        nome: nome,
        email: campoEmail.value.trim(),
        mensagem: campoMensagem.value.trim(),
        endereco: enderecoAtual
    });
    salvar("contatos", JSON.stringify(contatos));
    salvar("nomeVisitante", primeiroNome);

    campoFiltro.value = "";
    mostrarContatos();

    formulario.reset();
    limparEndereco();

    confirmacao.textContent = `Valeu, ${primeiroNome}! Seu contato foi salvo neste navegador.`;
    confirmacao.hidden = false;
});

function limparEndereco() {
    consultaAtual++;
    enderecoAtual = null;
    caixaEndereco.hidden = true;
    carregando.hidden = true;
    botaoCep.disabled = false;
}

function mostrarEndereco(dados) {
    document.getElementById("end-cep").textContent = dados.cep;
    document.getElementById("end-logradouro").textContent = dados.logradouro || "Não informado";
    document.getElementById("end-bairro").textContent = dados.bairro || "Não informado";
    document.getElementById("end-cidade").textContent = dados.localidade;
    document.getElementById("end-estado").textContent = `${dados.estado} (${dados.uf})`;
    caixaEndereco.hidden = false;
}

async function buscarCep() {
    const cep = campoCep.value.replace(/\D/g, "");
    limparEndereco();
    marcarErro(campoCep, "");

    if (cep.length !== 8) {
        marcarErro(campoCep, "CEP inválido. Digite os 8 números.");
        return;
    }

    const consulta = consultaAtual;
    carregando.hidden = false;
    botaoCep.disabled = true;

    const controle = new AbortController();
    const limite = setTimeout(function () {
        controle.abort();
    }, 8000);

    try {
        const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: controle.signal });

        if (!resposta.ok) {
            throw new Error("Resposta " + resposta.status);
        }

        const dados = await resposta.json();

        if (consulta !== consultaAtual) {
            return;
        }

        if (dados.erro) {
            marcarErro(campoCep, "CEP não encontrado. Confere os números.");
        } else {
            enderecoAtual = dados;
            mostrarEndereco(dados);
        }
    } catch (falha) {
        if (consulta === consultaAtual) {
            marcarErro(campoCep, "Não consegui falar com o ViaCEP. Verifique sua internet e tente de novo.");
        }
    } finally {
        clearTimeout(limite);
        if (consulta === consultaAtual) {
            carregando.hidden = true;
            botaoCep.disabled = false;
        }
    }
}

botaoCep.addEventListener("click", buscarCep);

campoCep.addEventListener("keydown", function (evento) {
    if (evento.key === "Enter") {
        evento.preventDefault();
        buscarCep();
    }
});

campoCep.addEventListener("input", function () {
    const digitos = campoCep.value.replace(/\D/g, "").slice(0, 8);
    campoCep.value = digitos.length > 5 ? digitos.slice(0, 5) + "-" + digitos.slice(5) : digitos;
    limparEndereco();
    marcarErro(campoCep, "");
});

[campoNome, campoEmail, campoMensagem].forEach(function (campo) {
    campo.addEventListener("input", function () {
        if (campo.classList.contains("invalido")) {
            marcarErro(campo, "");
        }
    });
});

const botaoTema = document.getElementById("botao-tema");

function aplicarTema(tema) {
    if (tema === "escuro") {
        document.body.classList.add("tema-escuro");
        botaoTema.textContent = "☀️ Claro";
    } else {
        document.body.classList.remove("tema-escuro");
        botaoTema.textContent = "🌙 Escuro";
    }
}

botaoTema.addEventListener("click", function () {
    const novoTema = document.body.classList.contains("tema-escuro") ? "claro" : "escuro";
    aplicarTema(novoTema);
    salvar("tema", novoTema);
});

const servicos = [
    { titulo: "Campanhas no Meta Ads", descricao: "Criação e gestão das campanhas, dos públicos e dos criativos." },
    { titulo: "Análise de funil", descricao: "CPL, CTR, taxa de conversão e custo por venda, olhando a jornada toda." },
    { titulo: "Pixel e eventos", descricao: "Configuração do pixel pra Meta saber quem virou lead e quem comprou." },
    { titulo: "Relatório pro cliente", descricao: "Resultado explicado sem enrolação, com o que mudou e o próximo passo." }
];

function montarServicos() {
    const lista = document.getElementById("lista-servicos");

    servicos.forEach(function (servico, indice) {
        const item = document.createElement("li");
        item.className = "cartao";

        const numero = document.createElement("span");
        numero.className = "cartao-numero";
        numero.textContent = String(indice + 1).padStart(2, "0");

        const titulo = document.createElement("h3");
        titulo.textContent = servico.titulo;

        const descricao = document.createElement("p");
        descricao.textContent = servico.descricao;

        item.appendChild(numero);
        item.appendChild(titulo);
        item.appendChild(descricao);
        lista.appendChild(item);
    });
}

const campoFiltro = document.getElementById("filtro");

function lerContatos() {
    try {
        return JSON.parse(lerSalvo("contatos")) || [];
    } catch (e) {
        return [];
    }
}

let contatos = lerContatos();

function mostrarContatos() {
    const bloco = document.getElementById("salvos");
    const lista = document.getElementById("lista-salvos");
    const termo = campoFiltro.value.trim().toLowerCase();

    bloco.hidden = contatos.length === 0;
    lista.textContent = "";

    const visiveis = contatos.filter(function (contato) {
        const texto = `${contato.nome} ${contato.endereco.localidade}`.toLowerCase();
        return texto.includes(termo);
    });

    visiveis.forEach(function (contato) {
        const item = document.createElement("li");
        const dados = document.createElement("div");

        const titulo = document.createElement("strong");
        titulo.textContent = contato.nome;

        const local = document.createElement("p");
        local.textContent = `${contato.email} · ${contato.endereco.localidade}/${contato.endereco.uf} · CEP ${contato.endereco.cep}`;

        const mensagem = document.createElement("p");
        mensagem.textContent = contato.mensagem;

        const excluir = document.createElement("button");
        excluir.type = "button";
        excluir.className = "botao-excluir";
        excluir.textContent = "Excluir";
        excluir.setAttribute("aria-label", "Excluir contato de " + contato.nome);
        excluir.addEventListener("click", function () {
            contatos = contatos.filter(function (outro) {
                return outro.id !== contato.id;
            });
            salvar("contatos", JSON.stringify(contatos));
            confirmacao.hidden = true;
            mostrarContatos();
        });

        dados.append(titulo, local, mensagem);
        item.append(dados, excluir);
        lista.appendChild(item);
    });

    document.getElementById("sem-resultado").hidden = visiveis.length > 0;
}

campoFiltro.addEventListener("input", mostrarContatos);

aplicarTema(lerSalvo("tema") || "claro");
montarServicos();
mostrarContatos();
mostrarBoasVindas();

const janelaVideo = document.getElementById("janela-video");
const quadroVideo = janelaVideo.querySelector("iframe");

function abrirVideo() {
    quadroVideo.src = quadroVideo.dataset.src;
    janelaVideo.showModal();
}

janelaVideo.addEventListener("close", function () {
    quadroVideo.removeAttribute("src");
});

document.getElementById("abrir-video").addEventListener("click", abrirVideo);
document.getElementById("fechar-video").addEventListener("click", function () {
    janelaVideo.close();
});

abrirVideo();

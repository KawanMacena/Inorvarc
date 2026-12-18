"use strict";

const idOcorrencia = Number(new URLSearchParams(window.location.search).get("id"));
const paginaPainel = "../painel/index.html";

const statusAtual = document.querySelector(".status-atual");
const opcoesStatus = document.querySelectorAll(".opcoes-status button");
const listaNotas = document.querySelector(".lista-notas");
const campoNotas = document.querySelector(".notas textarea");
const botaoSalvarNotas = document.querySelector(".salvar-notas");
const campoEquipe = document.getElementById("equipeResponsavel");
const listaHistorico = document.getElementById("listaHistorico");

let ocorrenciaAtual = null;

function voltarAoPainel(mensagem) {
    if (mensagem) {
        alert(mensagem);
    }
    window.location.href = paginaPainel;
}

function marcarStatus(status) {
    statusAtual.textContent = nomesDeStatus[status];
    statusAtual.className = "status-atual selo-status status-" + status;

    const seloTitulo = document.getElementById("seloTitulo");
    seloTitulo.textContent = nomesDeStatus[status];
    seloTitulo.className = "selo-status status-" + status;

    opcoesStatus.forEach((botao) => {
        botao.classList.toggle("selecionado", botao.dataset.status === status);
    });
}

function linkDoMapa(localizacao) {
    if (!localizacao) {
        return null;
    }

    const busca = localizacao.latitude !== null
        ? localizacao.latitude + "," + localizacao.longitude
        : localizacao.endereco;

    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(busca);
}

function mostrarEquipe(equipe) {
    campoEquipe.textContent = equipe ? equipe : "Não atribuída";
}

function mostrarMapa(ocorrencia) {
    if (!mapaDisponivel() || !temCoordenadas(ocorrencia.localizacao)) {
        return;
    }

    const area = document.getElementById("mapaOcorrencia");
    area.hidden = false;
    document.getElementById("semMapa").hidden = true;

    const mapa = criarMapa(area);
    mapa.setView(coordenadas(ocorrencia.localizacao), 16);
    marcadorDeStatus(ocorrencia.localizacao, ocorrencia.status_atual).addTo(mapa);
}

async function mostrarFotos(imagens) {
    const area = document.getElementById("fotos");
    const legenda = document.getElementById("legendaFoto");

    if (imagens.length === 0) {
        legenda.textContent = "Nenhuma foto enviada.";
        return;
    }

    const caminhos = imagens.map((imagem) => imagem.url);
    const { data, error } = await banco.storage.from("ocorrencias").createSignedUrls(caminhos, 3600);

    if (error) {
        legenda.textContent = "Não foi possível carregar as fotos.";
        return;
    }

    data.forEach((arquivo) => {
        const foto = document.createElement("img");
        foto.src = arquivo.signedUrl;
        foto.alt = "Foto do problema";
        area.append(foto);
    });

    legenda.textContent = "Foto encaminhada pelo cidadão";
}

function preencherOcorrencia(ocorrencia) {
    ocorrenciaAtual = ocorrencia;

    document.getElementById("tituloSolicitacao").textContent = "Solicitação #" + ocorrencia.id_ocorrencia;
    document.getElementById("categoria").textContent = "Categoria: " + ocorrencia.categoria.nome;
    document.getElementById("endereco").textContent = textoDoLocal(ocorrencia.localizacao);
    document.getElementById("descricao").textContent = ocorrencia.descricao;
    document.getElementById("dataRecebimento").textContent = formatarData(ocorrencia.data_registro);
    document.getElementById("reportadoPor").textContent = ocorrencia.usuario
        ? ocorrencia.usuario.nome
        : "Cidadão não identificado";

    const link = document.getElementById("linkMapa");
    const endereco = linkDoMapa(ocorrencia.localizacao);
    if (endereco !== null) {
        link.href = endereco;
        link.hidden = false;
    }

    marcarStatus(ocorrencia.status_atual);
    mostrarEquipe(ocorrencia.equipe);
    mostrarFotos(ocorrencia.imagem);
    mostrarMapa(ocorrencia);
}

async function carregarOcorrencia() {
    const { data, error } = await banco
        .from("ocorrencia")
        .select("id_ocorrencia, descricao, status_atual, data_registro, equipe, categoria(nome), localizacao(endereco, latitude, longitude), usuario(nome), imagem(url)")
        .eq("id_ocorrencia", idOcorrencia)
        .maybeSingle();

    if (error || data === null) {
        voltarAoPainel("Ocorrência não encontrada.");
        return false;
    }

    preencherOcorrencia(data);
    return true;
}

function criarNota(nota) {
    const autor = nota.administrador ? nota.administrador.nome : "Administrador";

    const cabecalho = document.createElement("strong");
    cabecalho.textContent = autor + " - " + formatarData(nota.data_registro);

    const texto = document.createElement("p");
    texto.className = "texto-livre";
    texto.textContent = nota.conteudo;

    const item = document.createElement("li");
    item.append(cabecalho, texto);
    return item;
}

async function carregarNotas() {
    const { data, error } = await banco
        .from("nota_ocorrencia")
        .select("id_nota, conteudo, data_registro, administrador(nome)")
        .eq("id_ocorrencia", idOcorrencia)
        .order("data_registro", { ascending: false });

    if (error) {
        alert("Não foi possível carregar as notas.");
        return;
    }

    listaNotas.replaceChildren(...data.map(criarNota));
}

async function salvarNota(conteudo) {
    const { data, error } = await banco
        .from("nota_ocorrencia")
        .insert({ id_ocorrencia: idOcorrencia, conteudo: conteudo })
        .select("id_nota, conteudo, data_registro, administrador(nome)")
        .single();

    if (error) {
        return null;
    }

    listaNotas.prepend(criarNota(data));
    return data;
}

opcoesStatus.forEach((botao) => {
    botao.addEventListener("click", async () => {
        const novoStatus = botao.dataset.status;

        const { data, error } = await banco
            .from("ocorrencia")
            .update({ status_atual: novoStatus })
            .eq("id_ocorrencia", idOcorrencia)
            .select("status_atual");

        if (error || data.length === 0) {
            alert("Não foi possível atualizar o status.");
            return;
        }

        marcarStatus(novoStatus);
        if (ocorrenciaAtual) {
            ocorrenciaAtual.status_atual = novoStatus;
        }
        carregarHistorico(idOcorrencia, listaHistorico);
    });
});

botaoSalvarNotas.addEventListener("click", async () => {
    const conteudo = campoNotas.value.trim();

    if (conteudo === "") {
        alert("Digite uma observação antes de salvar.");
        return;
    }

    botaoSalvarNotas.disabled = true;
    const nota = await salvarNota(conteudo);
    botaoSalvarNotas.disabled = false;

    if (!nota) {
        alert("Não foi possível salvar a nota.");
        return;
    }

    campoNotas.value = "";
});

document.querySelector(".atribuir").addEventListener("click", async () => {
    const atual = ocorrenciaAtual && ocorrenciaAtual.equipe ? ocorrenciaAtual.equipe : "";
    const equipe = prompt("Digite o nome da equipe responsável:", atual);

    if (equipe === null) {
        return;
    }

    const nome = equipe.trim();
    if (nome.length < 2 || nome.length > 120) {
        alert("Informe o nome da equipe (2 a 120 caracteres).");
        return;
    }

    const { data, error } = await banco
        .from("ocorrencia")
        .update({ equipe: nome })
        .eq("id_ocorrencia", idOcorrencia)
        .select("equipe");

    if (error || data.length === 0) {
        alert("Não foi possível salvar a equipe.");
        return;
    }

    ocorrenciaAtual.equipe = data[0].equipe;
    mostrarEquipe(ocorrenciaAtual.equipe);
    await salvarNota("Equipe atribuída: " + nome);
});

document.querySelector(".imprimir").addEventListener("click", () => {
    window.print();
});

document.querySelector(".compartilhar").addEventListener("click", async () => {
    const status = ocorrenciaAtual ? nomesDeStatus[ocorrenciaAtual.status_atual] : "";
    const texto = ocorrenciaAtual
        ? "Solicitação #" + ocorrenciaAtual.id_ocorrencia + " · " + status + " · " + ocorrenciaAtual.descricao
        : "Confira a solicitação no Inovarc.";

    await compartilharConteudo("Inovarc · Solicitação #" + idOcorrencia, texto);
});

document.querySelector(".voltar").addEventListener("click", () => {
    voltarAoPainel();
});

async function iniciar() {
    if (!(await protegerPagina())) {
        return;
    }

    if (!Number.isInteger(idOcorrencia) || idOcorrencia <= 0) {
        voltarAoPainel();
        return;
    }

    await preencherIniciaisPerfil();

    if (await carregarOcorrencia()) {
        carregarNotas();
        carregarHistorico(idOcorrencia, listaHistorico);
    }
}

iniciar();

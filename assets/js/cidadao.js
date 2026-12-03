"use strict";

const formRelato = document.getElementById("formRelato");
const selectCategoria = document.getElementById("categoria");
const campoDescricao = document.getElementById("descricao");
const campoEndereco = document.getElementById("endereco");
const campoFotos = document.getElementById("fotos");
const listaFotos = document.getElementById("listaFotos");
const botaoGps = document.getElementById("usarGps");
const statusGps = document.getElementById("statusGps");
const botaoEnviar = formRelato.querySelector(".btn-enviar");
const listaOcorrencias = document.getElementById("listaOcorrencias");
const painelRelato = document.getElementById("painelRelato");
const painelLista = document.getElementById("painelLista");

let latitude = null;
let longitude = null;
let arquivosSelecionados = [];

function limparGps() {
    latitude = null;
    longitude = null;
    statusGps.textContent = "GPS ainda não usado.";
}

function mostrarAba(nome) {
    const relato = nome === "relato";
    painelRelato.hidden = !relato;
    painelLista.hidden = relato;

    document.querySelectorAll(".aba").forEach((botao) => {
        botao.classList.toggle("ativa", botao.dataset.aba === nome);
    });

    if (!relato) {
        carregarMinhasOcorrencias();
    }
}

document.querySelectorAll(".aba").forEach((botao) => {
    botao.addEventListener("click", () => mostrarAba(botao.dataset.aba));
});

function desenharMiniaturas() {
    listaFotos.replaceChildren();

    arquivosSelecionados.forEach((arquivo) => {
        const imagem = document.createElement("img");
        imagem.src = URL.createObjectURL(arquivo);
        imagem.alt = "Prévia da foto";

        const item = document.createElement("li");
        item.append(imagem);
        listaFotos.append(item);
    });
}

campoFotos.addEventListener("change", () => {
    const novos = Array.from(campoFotos.files || []);
    const juntos = arquivosSelecionados.concat(novos).slice(0, 5);

    if (arquivosSelecionados.length + novos.length > 5) {
        alert("Você pode enviar no máximo 5 fotos.");
    }

    arquivosSelecionados = juntos;
    campoFotos.value = "";
    desenharMiniaturas();
});

botaoGps.addEventListener("click", () => {
    if (!navigator.geolocation) {
        alert("Este navegador não oferece localização.");
        return;
    }

    statusGps.textContent = "Buscando localização...";

    navigator.geolocation.getCurrentPosition(
        (posicao) => {
            latitude = Number(posicao.coords.latitude.toFixed(6));
            longitude = Number(posicao.coords.longitude.toFixed(6));
            statusGps.textContent = "Localização: " + latitude + ", " + longitude;
        },
        () => {
            limparGps();
            statusGps.textContent = "Não foi possível obter a localização.";
            alert("Permita o acesso à localização ou informe o endereço.");
        },
        { enableHighAccuracy: true, timeout: 12000 }
    );
});

async function carregarCategorias() {
    const { data, error } = await banco
        .from("categoria")
        .select("id_categoria, nome")
        .order("nome");

    if (error) {
        alert("Não foi possível carregar as categorias.");
        return;
    }

    data.forEach((categoria) => {
        const opcao = document.createElement("option");
        opcao.value = String(categoria.id_categoria);
        opcao.textContent = categoria.nome;
        selectCategoria.append(opcao);
    });
}

function nomeArquivoSeguro(arquivo, indice) {
    const extensao = (arquivo.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    return "foto-" + (indice + 1) + "." + (extensao || "jpg");
}

async function enviarFotos(idOcorrencia) {
    const { data: sessao } = await banco.auth.getUser();
    const uid = sessao.user.id;

    for (let i = 0; i < arquivosSelecionados.length; i++) {
        const arquivo = arquivosSelecionados[i];
        const caminho = uid + "/" + idOcorrencia + "/" + nomeArquivoSeguro(arquivo, i);

        const { error: erroUpload } = await banco.storage
            .from("ocorrencias")
            .upload(caminho, arquivo, { contentType: arquivo.type, upsert: false });

        if (erroUpload) {
            throw erroUpload;
        }

        const { error: erroImagem } = await banco
            .from("imagem")
            .insert({ id_ocorrencia: idOcorrencia, url: caminho });

        if (erroImagem) {
            throw erroImagem;
        }
    }
}

formRelato.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const idCategoria = Number(selectCategoria.value);
    const descricao = campoDescricao.value.trim();
    const endereco = campoEndereco.value.trim();

    if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
        alert("Escolha uma categoria.");
        return;
    }

    if (descricao.length < 5) {
        alert("A descrição precisa ter pelo menos 5 caracteres.");
        return;
    }

    if (endereco === "" && (latitude === null || longitude === null)) {
        alert("Informe um endereço ou use a localização pelo GPS.");
        return;
    }

    botaoEnviar.disabled = true;

    const { data, error } = await banco.rpc("registrar_ocorrencia", {
        p_id_categoria: idCategoria,
        p_descricao: descricao,
        p_endereco: endereco === "" ? null : endereco,
        p_latitude: latitude,
        p_longitude: longitude
    });

    if (error) {
        botaoEnviar.disabled = false;
        alert("Não foi possível registrar a ocorrência.");
        return;
    }

    try {
        await enviarFotos(data);
    } catch (erro) {
        botaoEnviar.disabled = false;
        alert("A ocorrência foi criada, mas houve erro ao enviar as fotos.");
        mostrarAba("lista");
        return;
    }

    formRelato.reset();
    arquivosSelecionados = [];
    desenharMiniaturas();
    limparGps();
    botaoEnviar.disabled = false;
    alert("Solicitação enviada com sucesso.");
    mostrarAba("lista");
});

function criarCard(ocorrencia) {
    const titulo = document.createElement("strong");
    titulo.textContent = "#" + ocorrencia.id_ocorrencia + " · " + ocorrencia.categoria.nome;

    const local = document.createElement("p");
    local.textContent = textoDoLocal(ocorrencia.localizacao);

    const descricao = document.createElement("p");
    descricao.textContent = ocorrencia.descricao;

    const meta = document.createElement("p");
    meta.textContent = formatarData(ocorrencia.data_registro);

    const status = document.createElement("span");
    status.className = "selo-status";
    status.textContent = nomesDeStatus[ocorrencia.status_atual];

    const card = document.createElement("article");
    card.className = "item-ocorrencia";
    card.append(titulo, local, descricao, meta, status);
    return card;
}

async function carregarMinhasOcorrencias() {
    listaOcorrencias.replaceChildren();

    const aviso = document.createElement("p");
    aviso.className = "vazio";
    aviso.textContent = "Carregando...";
    listaOcorrencias.append(aviso);

    const { data, error } = await banco
        .from("ocorrencia")
        .select("id_ocorrencia, descricao, status_atual, data_registro, categoria(nome), localizacao(endereco, latitude, longitude)")
        .order("data_registro", { ascending: false });

    if (error) {
        aviso.textContent = "Não foi possível carregar suas solicitações.";
        return;
    }

    if (data.length === 0) {
        aviso.textContent = "Você ainda não registrou nenhuma solicitação.";
        return;
    }

    listaOcorrencias.replaceChildren(...data.map(criarCard));
}

async function iniciar() {
    if (!(await protegerPaginaCidadao())) {
        return;
    }

    await preencherIniciaisPerfil();
    await carregarCategorias();
}

iniciar();

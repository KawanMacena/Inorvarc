"use strict";

const formRelato = document.getElementById("formRelato");
const selectCategoria = document.getElementById("categoria");
const campoDescricao = document.getElementById("descricao");
const campoEndereco = document.getElementById("endereco");
const campoFotos = document.getElementById("fotos");
const listaFotos = document.getElementById("listaFotos");
const botaoGps = document.getElementById("usarGps");
const botaoLimparGps = document.getElementById("limparGps");
const botaoLimparFotos = document.getElementById("limparFotos");
const statusGps = document.getElementById("statusGps");
const contadorDescricao = document.getElementById("contadorDescricao");
const botaoEnviar = formRelato.querySelector(".btn-enviar");
const listaOcorrencias = document.getElementById("listaOcorrencias");
const painelRelato = document.getElementById("painelRelato");
const painelLista = document.getElementById("painelLista");
const filtroMinhas = document.getElementById("filtroMinhas");
const resumoLista = document.getElementById("resumoLista");
const dialogo = document.getElementById("detalheOcorrencia");

let latitude = null;
let longitude = null;
let arquivosSelecionados = [];
let minhasOcorrencias = [];
let ocorrenciaDetalhe = null;

function limparGps() {
    latitude = null;
    longitude = null;
    statusGps.textContent = "GPS ainda não usado.";
}

function atualizarContador() {
    contadorDescricao.textContent = campoDescricao.value.length + " / 2000";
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

document.getElementById("novaPelaLista").addEventListener("click", () => mostrarAba("relato"));

function desenharMiniaturas() {
    listaFotos.replaceChildren();

    arquivosSelecionados.forEach((arquivo, indice) => {
        const imagem = document.createElement("img");
        imagem.src = URL.createObjectURL(arquivo);
        imagem.alt = "Prévia da foto";

        const remover = document.createElement("button");
        remover.type = "button";
        remover.className = "remover-foto";
        remover.textContent = "×";
        remover.setAttribute("aria-label", "Remover foto");
        remover.addEventListener("click", () => {
            arquivosSelecionados.splice(indice, 1);
            desenharMiniaturas();
        });

        const item = document.createElement("li");
        item.append(imagem, remover);
        listaFotos.append(item);
    });
}

campoDescricao.addEventListener("input", atualizarContador);

function adicionarFotos(novos) {
    if (arquivosSelecionados.length + novos.length > 5) {
        alert("Você pode enviar no máximo 5 fotos.");
    }

    arquivosSelecionados = arquivosSelecionados.concat(novos).slice(0, 5);
    desenharMiniaturas();
}

campoFotos.addEventListener("change", () => {
    adicionarFotos(Array.from(campoFotos.files || []));
    campoFotos.value = "";
});

const dialogoCamera = document.getElementById("dialogoCamera");
const videoCamera = document.getElementById("videoCamera");
const campoFotoCamera = document.getElementById("fotoCamera");
let fluxoCamera = null;
let cameraFrontal = false;

function pararCamera() {
    if (fluxoCamera !== null) {
        fluxoCamera.getTracks().forEach((faixa) => faixa.stop());
        fluxoCamera = null;
    }
    videoCamera.srcObject = null;
}

async function ligarCamera() {
    pararCamera();
    fluxoCamera = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: cameraFrontal ? "user" : "environment" },
        audio: false
    });
    videoCamera.srcObject = fluxoCamera;
}

document.getElementById("abrirCamera").addEventListener("click", async () => {
    if (arquivosSelecionados.length >= 5) {
        alert("Você já escolheu 5 fotos.");
        return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        campoFotoCamera.click();
        return;
    }

    try {
        await ligarCamera();
        dialogoCamera.showModal();
    } catch (erro) {
        alert("Não foi possível acessar a câmera. Permita o acesso no navegador ou escolha um arquivo.");
    }
});

campoFotoCamera.addEventListener("change", () => {
    adicionarFotos(Array.from(campoFotoCamera.files || []));
    campoFotoCamera.value = "";
});

document.getElementById("trocarCamera").addEventListener("click", async () => {
    cameraFrontal = !cameraFrontal;
    try {
        await ligarCamera();
    } catch (erro) {
        cameraFrontal = !cameraFrontal;
        alert("Este aparelho não tem outra câmera disponível.");
        ligarCamera().catch(() => dialogoCamera.close());
    }
});

document.getElementById("capturarFoto").addEventListener("click", () => {
    if (!videoCamera.videoWidth) {
        return;
    }

    const quadro = document.createElement("canvas");
    quadro.width = videoCamera.videoWidth;
    quadro.height = videoCamera.videoHeight;
    quadro.getContext("2d").drawImage(videoCamera, 0, 0);

    quadro.toBlob((conteudo) => {
        if (conteudo === null) {
            alert("Não foi possível capturar a foto.");
            return;
        }

        const foto = new File([conteudo], "camera-" + Date.now() + ".jpg", { type: "image/jpeg" });
        adicionarFotos([foto]);
        dialogoCamera.close();
    }, "image/jpeg", 0.9);
});

document.getElementById("fecharCamera").addEventListener("click", () => dialogoCamera.close());
dialogoCamera.addEventListener("close", pararCamera);

botaoLimparFotos.addEventListener("click", () => {
    arquivosSelecionados = [];
    campoFotos.value = "";
    desenharMiniaturas();
});

botaoLimparGps.addEventListener("click", limparGps);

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

    const primeira = selectCategoria.options[0];
    selectCategoria.replaceChildren(primeira);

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
    atualizarContador();
    botaoEnviar.disabled = false;
    alert("Solicitação enviada com sucesso.");
    mostrarAba("lista");
});

async function abrirDetalhe(ocorrencia) {
    ocorrenciaDetalhe = ocorrencia;
    document.getElementById("detalheTitulo").textContent = "#" + ocorrencia.id_ocorrencia + " · " + ocorrencia.categoria.nome;
    const detalheStatus = document.getElementById("detalheStatus");
    detalheStatus.textContent = nomesDeStatus[ocorrencia.status_atual];
    detalheStatus.className = "selo-status status-" + ocorrencia.status_atual;
    document.getElementById("detalheLocal").textContent = textoDoLocal(ocorrencia.localizacao);
    document.getElementById("detalheDescricao").textContent = ocorrencia.descricao;
    document.getElementById("detalheData").textContent = formatarData(ocorrencia.data_registro);
    await carregarHistorico(ocorrencia.id_ocorrencia, document.getElementById("detalheHistorico"));
    dialogo.showModal();
}

function criarCard(ocorrencia) {
    const titulo = document.createElement("strong");
    titulo.textContent = "#" + ocorrencia.id_ocorrencia + " · " + ocorrencia.categoria.nome;

    const local = document.createElement("p");
    local.textContent = textoDoLocal(ocorrencia.localizacao);

    const descricao = document.createElement("p");
    descricao.textContent = ocorrencia.descricao;

    const meta = document.createElement("span");
    meta.className = "data-card";
    meta.textContent = formatarData(ocorrencia.data_registro);

    const topo = document.createElement("div");
    topo.className = "topo-card";
    topo.append(titulo, seloDeStatus(ocorrencia.status_atual));

    const ver = document.createElement("button");
    ver.type = "button";
    ver.className = "btn-secundario";
    ver.textContent = "Ver detalhes";
    ver.addEventListener("click", () => abrirDetalhe(ocorrencia));

    const compartilhar = document.createElement("button");
    compartilhar.type = "button";
    compartilhar.className = "btn-secundario";
    compartilhar.textContent = "Compartilhar";
    compartilhar.addEventListener("click", () => {
        compartilharConteudo(
            "Inovarc · Solicitação #" + ocorrencia.id_ocorrencia,
            nomesDeStatus[ocorrencia.status_atual] + " · " + ocorrencia.descricao,
            window.location.href
        );
    });

    const acoes = document.createElement("div");
    acoes.className = "acoes-card";
    acoes.append(ver, compartilhar);

    const rodape = document.createElement("div");
    rodape.className = "rodape-card";
    rodape.append(meta, acoes);

    const card = document.createElement("article");
    card.className = "item-ocorrencia";
    card.dataset.status = ocorrencia.status_atual;
    card.append(topo, local, descricao, rodape);
    return card;
}

const controlesMinhas = document.getElementById("paginacaoMinhas");
const paginacaoMinhas = criarPaginacao(listaOcorrencias, listaOcorrencias, controlesMinhas, criarCard);

function desenharMinhasOcorrencias() {
    const status = filtroMinhas.value;
    const filtradas = minhasOcorrencias.filter((ocorrencia) => {
        return status === "" || ocorrencia.status_atual === status;
    });

    resumoLista.textContent = filtradas.length + " solicitação(ões) encontrada(s).";

    if (filtradas.length === 0) {
        const aviso = document.createElement("p");
        aviso.className = "vazio";
        aviso.textContent = minhasOcorrencias.length === 0
            ? "Você ainda não registrou nenhuma solicitação."
            : "Nenhuma solicitação com esse status.";
        paginacaoMinhas.mostrar([]);
        listaOcorrencias.replaceChildren(aviso);
        return;
    }

    paginacaoMinhas.mostrar(filtradas);
}

async function carregarMinhasOcorrencias() {
    listaOcorrencias.replaceChildren();
    controlesMinhas.classList.add("oculta");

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

    minhasOcorrencias = data;
    desenharMinhasOcorrencias();
}

filtroMinhas.addEventListener("change", desenharMinhasOcorrencias);

document.getElementById("compartilharDetalhe").addEventListener("click", () => {
    if (!ocorrenciaDetalhe) {
        return;
    }

    compartilharConteudo(
        "Inovarc · Solicitação #" + ocorrenciaDetalhe.id_ocorrencia,
        nomesDeStatus[ocorrenciaDetalhe.status_atual] + " · " + ocorrenciaDetalhe.descricao
    );
});

document.getElementById("atualizarCidadao").addEventListener("click", async () => {
    if (!painelLista.hidden) {
        await carregarMinhasOcorrencias();
    } else {
        await carregarCategorias();
        alert("Categorias atualizadas.");
    }
});

async function iniciar() {
    if (!(await protegerPaginaCidadao())) {
        return;
    }

    await preencherIniciaisPerfil();
    await carregarCategorias();
    atualizarContador();
}

iniciar();

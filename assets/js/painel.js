"use strict";

const campoBusca = document.getElementById("busca");
const filtroStatus = document.getElementById("filtroStatus");
const corpoTabela = document.getElementById("corpoTabela");
const contadorPendentes = document.getElementById("contadorPendentes");
const visaoLista = document.getElementById("visaoLista");
const visaoMapa = document.getElementById("visaoMapa");
const controlesPaginacao = document.getElementById("paginacaoTabela");
const avisoMapa = document.getElementById("avisoMapa");

let ocorrencias = [];
let visao = "lista";
let mapa = null;
let camadaCalor = null;
let camadaPontos = null;

function semAcento(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function resumir(texto, limite) {
    return texto.length > limite ? texto.slice(0, limite) + "…" : texto;
}

function criarCelula(texto) {
    const celula = document.createElement("td");
    celula.textContent = texto;
    celula.title = texto;
    return celula;
}

function mostrarMensagem(texto) {
    const celula = criarCelula(texto);
    celula.colSpan = 7;

    const linha = document.createElement("tr");
    linha.append(celula);
    corpoTabela.replaceChildren(linha);
    controlesPaginacao.classList.add("oculta");
}

function marcarCardAtivo(status) {
    document.querySelectorAll("[data-filtrar]").forEach((card) => {
        card.classList.toggle("ativo", card.dataset.filtrar === status);
    });
}

function aplicarFiltro(status) {
    filtroStatus.value = status || "";
    marcarCardAtivo(status || "");
    atualizarVisao();
}

function criarLinha(ocorrencia) {
    const link = document.createElement("a");
    link.className = "link-detalhes";
    link.href = "../gerenciar/index.html?id=" + ocorrencia.id_ocorrencia;
    link.append("Abrir", iconeSvg("#i-seta"));

    const celulaLink = document.createElement("td");
    celulaLink.append(link);

    const celulaStatus = document.createElement("td");
    celulaStatus.append(seloDeStatus(ocorrencia.status_atual));

    const celulaId = criarCelula("#" + ocorrencia.id_ocorrencia);
    celulaId.className = "celula-id";

    const linha = document.createElement("tr");
    linha.append(
        celulaId,
        criarCelula(ocorrencia.categoria.nome),
        criarCelula(textoDoLocal(ocorrencia.localizacao)),
        criarCelula(ocorrencia.descricao),
        celulaStatus,
        criarCelula(tempoDecorrido(ocorrencia.data_registro)),
        celulaLink
    );
    return linha;
}

const paginacao = criarPaginacao(visaoLista, corpoTabela, controlesPaginacao, criarLinha);

function ocorrenciasFiltradas() {
    const termo = semAcento(campoBusca.value.trim());
    const status = filtroStatus.value;

    return ocorrencias.filter((ocorrencia) => {
        if (status !== "" && ocorrencia.status_atual !== status) {
            return false;
        }

        const texto = [
            ocorrencia.categoria.nome,
            textoDoLocal(ocorrencia.localizacao),
            ocorrencia.descricao
        ].join(" ");

        return semAcento(texto).includes(termo);
    });
}

function desenharTabela(filtradas) {
    if (filtradas.length === 0) {
        mostrarMensagem(ocorrencias.length === 0
            ? "Nenhuma ocorrência registrada ainda."
            : "Nenhuma ocorrência encontrada.");
        return;
    }

    paginacao.mostrar(filtradas);
}

function criarPopup(ocorrencia) {
    const titulo = document.createElement("strong");
    titulo.textContent = "#" + ocorrencia.id_ocorrencia + " · " + ocorrencia.categoria.nome;

    const status = document.createElement("p");
    status.append(seloDeStatus(ocorrencia.status_atual));

    const descricao = document.createElement("p");
    descricao.textContent = resumir(ocorrencia.descricao, 90);

    const link = document.createElement("a");
    link.href = "../gerenciar/index.html?id=" + ocorrencia.id_ocorrencia;
    link.textContent = "Ver detalhes";

    const caixa = document.createElement("div");
    caixa.className = "popup-ocorrencia";
    caixa.append(titulo, status, descricao, link);
    return caixa;
}

function desenharMapa(filtradas) {
    if (!mapaDisponivel()) {
        avisoMapa.textContent = "Não foi possível carregar o mapa. Verifique a conexão.";
        return;
    }

    if (mapa === null) {
        mapa = criarMapa(document.getElementById("mapaCalor"));
        camadaPontos = L.layerGroup().addTo(mapa);
    }

    mapa.invalidateSize();
    camadaPontos.clearLayers();
    if (camadaCalor !== null) {
        mapa.removeLayer(camadaCalor);
        camadaCalor = null;
    }

    const comLocal = filtradas.filter((ocorrencia) => temCoordenadas(ocorrencia.localizacao));
    avisoMapa.textContent = comLocal.length + " de " + filtradas.length
        + " ocorrência(s) no mapa. As que têm só endereço, sem GPS, não aparecem.";

    if (comLocal.length === 0) {
        return;
    }

    const pontos = comLocal.map((ocorrencia) => {
        const peso = ocorrencia.status_atual === "concluido" ? 0.3 : 1;
        return coordenadas(ocorrencia.localizacao).concat(peso);
    });

    camadaCalor = L.heatLayer(pontos, { radius: 30, blur: 22, maxZoom: 16 }).addTo(mapa);

    comLocal.forEach((ocorrencia) => {
        marcadorDeStatus(ocorrencia.localizacao, ocorrencia.status_atual)
            .bindPopup(criarPopup(ocorrencia))
            .addTo(camadaPontos);
    });

    mapa.fitBounds(L.latLngBounds(comLocal.map((ocorrencia) => coordenadas(ocorrencia.localizacao))), {
        padding: [40, 40],
        maxZoom: 15
    });
}

function atualizarVisao() {
    const filtradas = ocorrenciasFiltradas();

    if (visao === "mapa") {
        desenharMapa(filtradas);
    } else {
        desenharTabela(filtradas);
    }
}

function trocarVisao(nova) {
    visao = nova;
    visaoLista.hidden = nova !== "lista";
    controlesPaginacao.hidden = nova !== "lista";
    visaoMapa.hidden = nova !== "mapa";

    document.querySelectorAll("[data-visao]").forEach((botao) => {
        botao.classList.toggle("ativo", botao.dataset.visao === nova);
    });

    requestAnimationFrame(atualizarVisao);
}

async function carregarOcorrencias() {
    mostrarMensagem("Carregando...");

    const { data, error } = await banco
        .from("ocorrencia")
        .select("id_ocorrencia, descricao, status_atual, data_registro, categoria(nome), localizacao(endereco, latitude, longitude)")
        .order("data_registro", { ascending: false })
        .limit(500);

    if (error) {
        mostrarMensagem("Não foi possível carregar as ocorrências.");
        return;
    }

    ocorrencias = data;
    atualizarVisao();
}

async function carregarTotais() {
    const todosOsStatus = Object.keys(nomesDeStatus);

    const respostas = await Promise.all(todosOsStatus.map((status) => {
        return banco
            .from("ocorrencia")
            .select("*", { count: "exact", head: true })
            .eq("status_atual", status);
    }));

    respostas.forEach((resposta, i) => {
        const campo = document.querySelector('[data-total="' + todosOsStatus[i] + '"]');
        campo.textContent = resposta.error ? "-" : resposta.count;
    });

    contadorPendentes.textContent = document.querySelector('[data-total="pendente"]').textContent;
}

async function atualizarPainel() {
    await Promise.all([carregarTotais(), carregarOcorrencias()]);
}

async function iniciar() {
    if (!(await protegerPagina())) {
        return;
    }

    await preencherIniciaisPerfil();

    campoBusca.addEventListener("input", atualizarVisao);
    filtroStatus.addEventListener("change", () => {
        marcarCardAtivo(filtroStatus.value);
        atualizarVisao();
    });

    document.querySelectorAll("[data-filtrar]").forEach((card) => {
        card.addEventListener("click", () => aplicarFiltro(card.dataset.filtrar));
    });

    document.querySelectorAll("[data-visao]").forEach((botao) => {
        botao.addEventListener("click", () => trocarVisao(botao.dataset.visao));
    });

    document.getElementById("filtroPendentes").addEventListener("click", () => {
        aplicarFiltro("pendente");
    });

    document.getElementById("limparFiltros").addEventListener("click", () => {
        campoBusca.value = "";
        aplicarFiltro("");
    });

    document.getElementById("atualizarPainel").addEventListener("click", atualizarPainel);

    atualizarPainel();
}

iniciar();

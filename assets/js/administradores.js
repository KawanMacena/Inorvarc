"use strict";

const corpoAdmins = document.getElementById("corpoAdmins");
const campoBuscaAdmin = document.getElementById("buscaAdmin");
const filtroAprovacao = document.getElementById("filtroAprovacao");
const controlesAdmins = document.getElementById("paginacaoAdmins");

let administradores = [];
let meuId = null;

function semAcento(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function formatarCnpj(cnpj) {
    return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
}

function celula(texto) {
    const td = document.createElement("td");
    td.textContent = texto;
    td.title = texto;
    return td;
}

function mostrarMensagemAdmins(texto) {
    const td = celula(texto);
    td.colSpan = 7;

    const linha = document.createElement("tr");
    linha.append(td);
    corpoAdmins.replaceChildren(linha);
    controlesAdmins.classList.add("oculta");
}

async function alterarAprovacao(admin, botao) {
    const aprovar = !admin.aprovado;
    const pergunta = aprovar
        ? "Liberar o painel para " + admin.nome + " (" + admin.instituicao + ")?"
        : "Revogar o acesso de " + admin.nome + "? A pessoa não vai mais entrar no painel.";

    if (!confirm(pergunta)) {
        return;
    }

    botao.disabled = true;

    const { data, error } = await banco
        .from("administrador")
        .update({ aprovado: aprovar })
        .eq("id_adm", admin.id_adm)
        .select("aprovado");

    if (error || data.length === 0) {
        botao.disabled = false;
        alert("Não foi possível alterar a aprovação.");
        return;
    }

    admin.aprovado = data[0].aprovado;
    desenharAdmins();
}

function criarLinhaAdmin(admin) {
    const situacao = document.createElement("span");
    situacao.className = "selo " + (admin.aprovado ? "aprovado" : "aguardando");
    situacao.textContent = admin.aprovado ? "Aprovado" : "Aguardando";

    const celulaSituacao = document.createElement("td");
    celulaSituacao.append(situacao);

    const celulaAcao = document.createElement("td");
    if (admin.id_adm === meuId) {
        const voce = document.createElement("span");
        voce.className = "voce";
        voce.textContent = "Você";
        celulaAcao.append(voce);
    } else {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "btn-acao " + (admin.aprovado ? "revogar" : "aprovar");
        botao.textContent = admin.aprovado ? "Revogar" : "Aprovar";
        botao.addEventListener("click", () => alterarAprovacao(admin, botao));
        celulaAcao.append(botao);
    }

    const linha = document.createElement("tr");
    linha.append(
        celula(admin.nome),
        celula(admin.email),
        celula(admin.instituicao),
        celula(formatarCnpj(admin.cnpj)),
        celula(formatarData(admin.criado_em)),
        celulaSituacao,
        celulaAcao
    );
    return linha;
}

const paginacaoAdmins = criarPaginacao(document.getElementById("areaAdmins"), corpoAdmins, controlesAdmins, criarLinhaAdmin);

function atualizarTotais() {
    const aprovados = administradores.filter((admin) => admin.aprovado).length;
    document.querySelector('[data-total="aprovado"]').textContent = aprovados;
    document.querySelector('[data-total="aguardando"]').textContent = administradores.length - aprovados;
}

function desenharAdmins() {
    atualizarTotais();

    const termo = semAcento(campoBuscaAdmin.value.trim());
    const filtro = filtroAprovacao.value;

    document.querySelectorAll("[data-filtrar]").forEach((card) => {
        card.classList.toggle("ativo", card.dataset.filtrar === filtro);
    });

    const filtrados = administradores.filter((admin) => {
        if (filtro === "aprovado" && !admin.aprovado) {
            return false;
        }
        if (filtro === "aguardando" && admin.aprovado) {
            return false;
        }

        const texto = [admin.nome, admin.email, admin.instituicao, admin.cnpj].join(" ");
        return semAcento(texto).includes(termo);
    });

    if (filtrados.length === 0) {
        mostrarMensagemAdmins(administradores.length === 0
            ? "Nenhum cadastro administrativo ainda."
            : "Nenhum cadastro encontrado.");
        return;
    }

    paginacaoAdmins.mostrar(filtrados);
}

async function carregarAdmins() {
    mostrarMensagemAdmins("Carregando...");

    const { data, error } = await banco
        .from("administrador")
        .select("id_adm, nome, email, cnpj, instituicao, aprovado, criado_em")
        .order("aprovado", { ascending: true })
        .order("criado_em", { ascending: false });

    if (error) {
        mostrarMensagemAdmins("Não foi possível carregar os cadastros.");
        return;
    }

    administradores = data;
    desenharAdmins();
}

async function iniciar() {
    if (!(await protegerPagina())) {
        return;
    }

    const { data } = await banco.auth.getUser();
    meuId = data.user ? data.user.id : null;

    await preencherIniciaisPerfil();

    campoBuscaAdmin.addEventListener("input", desenharAdmins);
    filtroAprovacao.addEventListener("change", desenharAdmins);

    document.querySelectorAll("[data-filtrar]").forEach((card) => {
        card.addEventListener("click", () => {
            filtroAprovacao.value = filtroAprovacao.value === card.dataset.filtrar ? "" : card.dataset.filtrar;
            desenharAdmins();
        });
    });

    carregarAdmins();
}

iniciar();

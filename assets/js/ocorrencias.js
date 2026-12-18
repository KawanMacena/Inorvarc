"use strict";

const nomesDeStatus = {
    pendente: "Pendente",
    em_analise: "Em análise",
    em_andamento: "Em andamento",
    concluido: "Concluído"
};

function seloDeStatus(status) {
    const selo = document.createElement("span");
    selo.className = "selo-status status-" + status;
    selo.textContent = nomesDeStatus[status] || status;
    return selo;
}

function iconeSvg(referencia) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("aria-hidden", "true");
    const uso = document.createElementNS("http://www.w3.org/2000/svg", "use");
    uso.setAttribute("href", referencia);
    svg.append(uso);
    return svg;
}

function formatarData(dataTexto) {
    return new Date(dataTexto).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function tempoDecorrido(dataTexto) {
    const minutos = Math.floor((Date.now() - new Date(dataTexto).getTime()) / 60000);

    if (minutos < 1) {
        return "agora";
    }

    if (minutos < 60) {
        return minutos + " min atrás";
    }

    const horas = Math.floor(minutos / 60);
    if (horas < 24) {
        return horas + "h atrás";
    }

    const dias = Math.floor(horas / 24);
    if (dias < 30) {
        return dias === 1 ? "1 dia atrás" : dias + " dias atrás";
    }

    return formatarData(dataTexto);
}

function textoDoLocal(localizacao) {
    if (!localizacao) {
        return "Não informado";
    }

    if (localizacao.endereco) {
        return localizacao.endereco;
    }

    return localizacao.latitude + ", " + localizacao.longitude;
}

function iniciaisDoNome(nome) {
    if (!nome) {
        return "??";
    }

    const partes = nome.trim().split(/\s+/).filter(Boolean);
    if (partes.length === 1) {
        return partes[0].slice(0, 2).toUpperCase();
    }

    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

async function preencherIniciaisPerfil() {
    const campo = document.getElementById("iniciaisPerfil");
    if (!campo) {
        return;
    }

    const { data } = await banco.from("usuario").select("nome").maybeSingle();
    if (data && data.nome) {
        campo.textContent = iniciaisDoNome(data.nome);
    }
}

async function compartilharConteudo(titulo, texto, url) {
    const dados = { title: titulo, text: texto, url: url || window.location.href };

    try {
        if (navigator.share) {
            await navigator.share(dados);
            return;
        }

        await navigator.clipboard.writeText(dados.url + (texto ? "\n" + texto : ""));
        alert("Link copiado com sucesso!");
    } catch (erro) {
        if (erro.name !== "AbortError") {
            alert("Não foi possível compartilhar.");
        }
    }
}

function montarLinhaHistorico(item) {
    const quando = document.createElement("span");
    quando.textContent = formatarData(item.data_alteracao);

    const status = document.createElement("strong");
    status.textContent = nomesDeStatus[item.status_novo] || item.status_novo;

    const linha = document.createElement("li");
    linha.dataset.status = item.status_novo;
    linha.append(status, document.createTextNode(" · "), quando);

    if (item.status_anterior) {
        const de = document.createElement("em");
        de.textContent = " (de " + (nomesDeStatus[item.status_anterior] || item.status_anterior) + ")";
        linha.append(de);
    }

    return linha;
}

// Monta páginas que cabem na altura de `area` (sem rolagem): cada página
// recebe itens até a área transbordar.
function criarPaginacao(area, destino, controles, criarItem) {
    const anterior = controles.querySelector("[data-anterior]");
    const proxima = controles.querySelector("[data-proxima]");
    const resumo = controles.querySelector("[data-resumo]");

    let itens = [];
    let inicios = [0];
    let pagina = 0;

    function transbordou() {
        return area.scrollHeight > area.clientHeight + 1;
    }

    function desenhar() {
        const inicio = inicios[pagina];
        let fim = inicio;

        destino.replaceChildren();
        while (fim < itens.length) {
            const elemento = criarItem(itens[fim]);
            destino.append(elemento);
            if (fim > inicio && transbordou()) {
                elemento.remove();
                break;
            }
            fim++;
        }

        inicios = inicios.slice(0, pagina + 1);
        inicios.push(fim);

        anterior.disabled = pagina === 0;
        proxima.disabled = fim >= itens.length;
        resumo.textContent = (inicio + 1) + "–" + fim + " de " + itens.length;
        controles.classList.toggle("oculta", pagina === 0 && fim >= itens.length);
    }

    anterior.addEventListener("click", () => {
        pagina = Math.max(0, pagina - 1);
        desenhar();
    });

    proxima.addEventListener("click", () => {
        pagina++;
        desenhar();
    });

    let espera = null;
    window.addEventListener("resize", () => {
        clearTimeout(espera);
        espera = setTimeout(() => {
            if (itens.length > 0 && area.clientHeight > 0) {
                pagina = 0;
                inicios = [0];
                desenhar();
            }
        }, 150);
    });

    return {
        mostrar(lista) {
            itens = lista;
            pagina = 0;
            inicios = [0];
            if (itens.length === 0) {
                destino.replaceChildren();
                controles.classList.add("oculta");
                return;
            }
            desenhar();
        }
    };
}

async function carregarHistorico(idOcorrencia, destino) {
    destino.replaceChildren();

    const { data, error } = await banco
        .from("historico_status")
        .select("status_anterior, status_novo, data_alteracao")
        .eq("id_ocorrencia", idOcorrencia)
        .order("data_alteracao", { ascending: true });

    if (error) {
        const aviso = document.createElement("li");
        aviso.textContent = "Não foi possível carregar o histórico.";
        destino.append(aviso);
        return;
    }

    if (data.length === 0) {
        const aviso = document.createElement("li");
        aviso.textContent = "Sem alterações de status ainda.";
        destino.append(aviso);
        return;
    }

    destino.replaceChildren(...data.map(montarLinhaHistorico));
}

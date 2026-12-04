"use strict";

const nomesDeStatus = {
    pendente: "Pendente",
    em_analise: "Em análise",
    em_andamento: "Em andamento",
    concluido: "Concluído"
};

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
    linha.append(status, document.createTextNode(" · "), quando);

    if (item.status_anterior) {
        const de = document.createElement("em");
        de.textContent = " (de " + (nomesDeStatus[item.status_anterior] || item.status_anterior) + ")";
        linha.append(de);
    }

    return linha;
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

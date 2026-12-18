"use strict";

const coresDeStatus = {
    pendente: "#e53935",
    em_analise: "#2979ff",
    em_andamento: "#fb8c00",
    concluido: "#43a047"
};

function temCoordenadas(localizacao) {
    return Boolean(localizacao) && localizacao.latitude !== null && localizacao.longitude !== null;
}

function coordenadas(localizacao) {
    return [Number(localizacao.latitude), Number(localizacao.longitude)];
}

function mapaDisponivel() {
    return typeof window.L !== "undefined";
}

function criarMapa(elemento) {
    const mapa = L.map(elemento).setView([-23.55052, -46.633308], 12);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap"
    }).addTo(mapa);

    return mapa;
}

function marcadorDeStatus(localizacao, status) {
    const cor = coresDeStatus[status] || "#1a5275";
    return L.circleMarker(coordenadas(localizacao), {
        radius: 7,
        color: "#ffffff",
        weight: 2,
        fillColor: cor,
        fillOpacity: 0.95
    });
}

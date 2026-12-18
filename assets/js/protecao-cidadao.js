"use strict";

const paginaAcesso = new URL("../acesso/index.html", window.location.href).href;
const paginaPainel = new URL("../painel/index.html", window.location.href).href;

async function protegerPaginaCidadao() {
    if (banco === null) {
        window.location.replace(paginaAcesso);
        return false;
    }

    const { data } = await banco.auth.getSession();
    if (data.session === null) {
        window.location.replace(paginaAcesso);
        return false;
    }

    if (await ehAdministrador()) {
        window.location.replace(paginaPainel);
        return false;
    }

    if (await cadastroAdminAprovado()) {
        window.location.replace(paginaAcesso + "?mfa=1");
        return false;
    }

    document.body.classList.remove("aguardando-acesso");
    return true;
}

document.querySelectorAll("[data-sair]").forEach((link) => {
    link.addEventListener("click", async (evento) => {
        evento.preventDefault();
        await banco.auth.signOut();
        window.location.replace(paginaAcesso);
    });
});

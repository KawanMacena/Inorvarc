"use strict";

const paginaAcesso = new URL("../acesso/index.html", window.location.href).href;

async function protegerPagina() {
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
        document.body.classList.remove("aguardando-acesso");
        return true;
    }

    if (await cadastroAdminAprovado()) {
        window.location.replace(paginaAcesso + "?mfa=1");
        return false;
    }

    await banco.auth.signOut();
    window.location.replace(paginaAcesso);
    return false;
}

document.querySelectorAll("[data-sair]").forEach((link) => {
    link.addEventListener("click", async (evento) => {
        evento.preventDefault();
        await banco.auth.signOut();
        window.location.replace(paginaAcesso);
    });
});

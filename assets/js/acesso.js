"use strict";

const escolha = document.getElementById("escolha");
const login = document.getElementById("login");
const overlay = document.getElementById("overlay");
const formularios = document.querySelectorAll(".login-form");
let tipoAcessoAtual = "cidadao";

const paginaAcesso = window.location.origin + window.location.pathname;
const paginaPainel = new URL("../painel/index.html", window.location.href).href;
const paginaCidadao = new URL("../cidadao/index.html", window.location.href).href;

document.querySelectorAll("img").forEach((imagem) => {
    imagem.addEventListener("error", () => {
        imagem.hidden = true;
    }, { once: true });
});


function modoDoFormulario(idFormulario) {
    if (idFormulario === "loginAdmin" || idFormulario === "verificarMfa") {
        return "admin";
    }

    if (idFormulario === "cadastroAdmin") {
        return "cadastro-admin";
    }

    if (idFormulario === "confirmarCodigo") {
        return tipoAcessoAtual === "admin" ? "admin" : "cidadao";
    }

    if (idFormulario === "cadastroCidadao") {
        return "cadastro-cidadao";
    }

    return "cidadao";
}

function mostrarFormulario(idFormulario) {
    formularios.forEach((formulario) => {
        formulario.classList.toggle("ativo", formulario.id === idFormulario);
    });

    const ativo = document.getElementById(idFormulario);
    if (ativo) {
        prepararCaptcha(ativo);
    }

    document.querySelectorAll("[data-ajuda]").forEach((bloco) => {
        const formulario = document.getElementById(idFormulario);
        const chave = formulario ? formulario.dataset.form : "";
        bloco.classList.toggle("ativo", bloco.dataset.ajuda === chave);
    });
}

function abrirPainel(idFormulario) {
    escolha.classList.add("esconder");
    login.classList.add("mostrar");
    login.setAttribute("aria-hidden", "false");
    login.dataset.modo = modoDoFormulario(idFormulario);
    overlay.classList.add("ativo");
    mostrarFormulario(idFormulario);
}

function fecharPainel() {
    escolha.classList.remove("esconder");
    login.classList.remove("mostrar");
    login.setAttribute("aria-hidden", "true");
    login.dataset.modo = "cidadao";
    overlay.classList.remove("ativo");
    mostrarFormulario("");
}

document.querySelectorAll("[data-abrir-login]").forEach((botao) => {
    botao.addEventListener("click", (evento) => {
        evento.preventDefault();
        tipoAcessoAtual = botao.dataset.abrirLogin;
        abrirPainel(tipoAcessoAtual === "cidadao" ? "loginCidadao" : "loginAdmin");
    });
});

document.querySelectorAll("[data-abrir-cadastro]").forEach((link) => {
    link.addEventListener("click", (evento) => {
        evento.preventDefault();
        tipoAcessoAtual = link.dataset.abrirCadastro;
        abrirPainel(tipoAcessoAtual === "cidadao" ? "cadastroCidadao" : "cadastroAdmin");
    });
});

document.getElementById("voltar").addEventListener("click", async () => {
    if (document.getElementById("verificarMfa").classList.contains("ativo")) {
        await cancelarMfa();
        return;
    }

    if (document.getElementById("confirmarCodigo").classList.contains("ativo")) {
        sairDaConfirmacao();
        return;
    }

    const noCadastro = document.getElementById("cadastroCidadao").classList.contains("ativo")
        || document.getElementById("cadastroAdmin").classList.contains("ativo");

    if (noCadastro) {
        abrirPainel(tipoAcessoAtual === "cidadao" ? "loginCidadao" : "loginAdmin");
    } else {
        fecharPainel();
    }
});

document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && login.classList.contains("mostrar")) {
        fecharPainel();
    }
});

document.querySelectorAll("[data-olho]").forEach((botao) => {
    botao.addEventListener("click", () => {
        const campo = botao.parentElement.querySelector("input");
        const mostrar = campo.type === "password";
        campo.type = mostrar ? "text" : "password";
        botao.textContent = mostrar ? "Ocultar" : "Mostrar";
        botao.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
    });
});


const captchas = new Map();

function captchaAtivo() {
    return typeof CAPTCHA_CHAVE_SITE === "string" && CAPTCHA_CHAVE_SITE !== "";
}

function prepararCaptcha(formulario) {
    const area = formulario.querySelector("[data-captcha]");
    if (!area || captchas.has(formulario) || !window.turnstile) {
        return;
    }

    const estado = { id: null, token: null };
    estado.id = window.turnstile.render(area, {
        sitekey: CAPTCHA_CHAVE_SITE,
        appearance: "interaction-only",
        language: "pt-br",
        callback: (token) => { estado.token = token; },
        "expired-callback": () => { estado.token = null; },
        "error-callback": () => { estado.token = null; }
    });
    captchas.set(formulario, estado);
}

function carregarCaptcha() {
    if (!captchaAtivo()) {
        return;
    }

    window.iniciarCaptcha = () => {
        const ativo = document.querySelector(".login-form.ativo");
        if (ativo) {
            prepararCaptcha(ativo);
        }
    };

    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=iniciarCaptcha";
    script.async = true;
    document.head.append(script);
}

// undefined: CAPTCHA desligado; null: ligado, mas ainda sem token.
function tokenDoCaptcha(formulario) {
    if (!captchaAtivo()) {
        return undefined;
    }

    const estado = captchas.get(formulario);
    return estado && estado.token ? estado.token : null;
}

function captchaPronto(formulario) {
    if (tokenDoCaptcha(formulario) === null) {
        alert("Aguarde a verificação de segurança terminar e tente de novo.");
        return false;
    }
    return true;
}

function renovarCaptcha(formulario) {
    const estado = captchas.get(formulario);
    if (estado && window.turnstile) {
        estado.token = null;
        window.turnstile.reset(estado.id);
    }
}

carregarCaptcha();


function senhaForte(senha) {
    return senha.length >= 8 && /[A-Za-z]/.test(senha) && /\d/.test(senha);
}

function digitoCnpj(cnpj, pesos) {
    let soma = 0;
    for (let i = 0; i < pesos.length; i++) {
        soma += Number(cnpj[i]) * pesos[i];
    }

    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
}

function cnpjValido(cnpj) {
    const temCatorzeDigitos = /^\d{14}$/.test(cnpj);
    const todosIguais = /^(\d)\1{13}$/.test(cnpj);

    if (!temCatorzeDigitos || todosIguais) {
        return false;
    }

    const primeiro = digitoCnpj(cnpj, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
    const segundo = digitoCnpj(cnpj, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);

    return primeiro === Number(cnpj[12]) && segundo === Number(cnpj[13]);
}

function conferirSenhas(formulario) {
    const senha = formulario.elements.senha.value;
    const confirmacao = formulario.elements.confirmarSenha.value;

    if (!senhaForte(senha)) {
        alert("A senha precisa ter pelo menos 8 caracteres, com letras e números.");
        formulario.elements.senha.focus();
        return null;
    }

    if (senha !== confirmacao) {
        alert("As senhas não coincidem.");
        formulario.elements.confirmarSenha.focus();
        return null;
    }

    return senha;
}


const mensagensDeErro = {
    invalid_credentials: "E-mail ou senha inválidos.",
    email_not_confirmed: "Confirme seu e-mail antes de entrar. Veja sua caixa de entrada.",
    weak_password: "Senha fraca. Use pelo menos 8 caracteres, com letras e números.",
    same_password: "A nova senha precisa ser diferente da atual.",
    over_email_send_rate_limit: "Muitas tentativas. Aguarde alguns minutos.",
    over_request_rate_limit: "Muitas tentativas. Aguarde alguns minutos.",
    captcha_failed: "A verificação de segurança falhou. Tente de novo.",
    otp_expired: "O código ou link expirou. Peça um novo e-mail.",
    user_already_exists: "Este e-mail já está cadastrado. Faça login ou recupere a senha."
};

function mensagemDeErro(erro) {
    return mensagensDeErro[erro.code] || "Não foi possível concluir. Tente novamente.";
}

function bancoDisponivel() {
    if (banco === null) {
        alert("O sistema ainda não está conectado ao banco de dados.");
        return false;
    }
    return true;
}


const formMfa = document.getElementById("verificarMfa");
let fatorMfa = null;

async function cancelarMfa() {
    fatorMfa = null;
    formMfa.reset();
    await banco.auth.signOut();
    fecharPainel();
}

async function prepararFatorMfa() {
    const instrucao = document.getElementById("mfaInstrucao");
    const qr = document.getElementById("mfaQr");
    const segredo = document.getElementById("mfaSegredo");

    const { data, error } = await banco.auth.mfa.listFactors();
    if (error) {
        return false;
    }

    const verificado = data.totp.find((fator) => fator.status === "verified");
    if (verificado) {
        fatorMfa = verificado.id;
        instrucao.textContent = "Digite o código de 6 dígitos do seu aplicativo autenticador.";
        return true;
    }

    const pendentes = data.all.filter((fator) => fator.factor_type === "totp" && fator.status === "unverified");
    for (const fator of pendentes) {
        await banco.auth.mfa.unenroll({ factorId: fator.id });
    }

    const { data: novo, error: erroNovo } = await banco.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Inovarc"
    });
    if (erroNovo) {
        return false;
    }

    fatorMfa = novo.id;
    qr.src = novo.totp.qr_code;
    qr.hidden = false;
    segredo.textContent = "Ou digite a chave: " + novo.totp.secret;
    segredo.hidden = false;
    instrucao.textContent = "Primeiro acesso: escaneie o QR Code com o Google Authenticator (ou similar) e digite o código gerado.";
    return true;
}

async function abrirVerificacaoMfa() {
    fatorMfa = null;
    document.getElementById("mfaQr").hidden = true;
    document.getElementById("mfaSegredo").hidden = true;
    document.getElementById("mfaInstrucao").textContent = "Preparando a verificação...";
    abrirPainel("verificarMfa");

    if (!(await prepararFatorMfa())) {
        alert("Não foi possível iniciar a verificação em duas etapas. Tente novamente.");
        await cancelarMfa();
        return;
    }

    formMfa.elements.codigo.focus();
}

formMfa.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const codigo = formMfa.elements.codigo.value.replace(/\D/g, "");
    if (codigo.length !== 6 || fatorMfa === null) {
        alert("Digite o código de 6 dígitos do aplicativo.");
        return;
    }

    const botao = formMfa.querySelector('button[type="submit"]');
    botao.disabled = true;

    const { error } = await banco.auth.mfa.challengeAndVerify({ factorId: fatorMfa, code: codigo });

    botao.disabled = false;

    if (error) {
        alert("Código inválido ou expirado. Confira o aplicativo e tente de novo.");
        formMfa.elements.codigo.select();
        return;
    }

    formMfa.reset();
    window.location.href = paginaPainel;
});

document.getElementById("cancelarMfa").addEventListener("click", cancelarMfa);

async function irParaOLugarCerto(tipoAcesso) {
    if (await ehAdministrador()) {
        window.location.href = paginaPainel;
        return;
    }

    if (await cadastroAdminAprovado()) {
        await abrirVerificacaoMfa();
        return;
    }

    if (tipoAcesso === "admin") {
        const { data: cadastro } = await banco.from("administrador").select("aprovado").maybeSingle();
        await banco.auth.signOut();

        if (cadastro && cadastro.aprovado) {
            alert("Seu cadastro está aprovado, mas não foi possível validar o acesso. Confirme se a migração de MFA foi executada no Supabase.");
        } else if (cadastro) {
            alert("Seu cadastro administrativo ainda aguarda aprovação.");
        } else {
            alert("Esta conta não tem acesso ao painel administrativo.");
        }
        return;
    }

    window.location.href = paginaCidadao;
}

async function entrarComSenha(evento, tipoAcesso) {
    evento.preventDefault();
    if (!bancoDisponivel()) {
        return;
    }

    const formulario = evento.target;
    if (!captchaPronto(formulario)) {
        return;
    }

    const botao = formulario.querySelector('button[type="submit"]');
    botao.disabled = true;

    const { error } = await banco.auth.signInWithPassword({
        email: formulario.elements.email.value.trim(),
        password: formulario.elements.senha.value,
        options: { captchaToken: tokenDoCaptcha(formulario) }
    });

    botao.disabled = false;
    renovarCaptcha(formulario);

    if (error && error.code === "email_not_confirmed") {
        abrirConfirmacao(formulario.elements.email.value.trim(), "cadastro", tipoAcesso, false);
        alert("Seu e-mail ainda não foi confirmado. Digite o código que enviamos ou peça um novo e-mail.");
        return;
    }

    if (error) {
        alert(mensagemDeErro(error));
        return;
    }

    formulario.reset();
    await irParaOLugarCerto(tipoAcesso);
}


const formConfirmar = document.getElementById("confirmarCodigo");
const botaoReenviar = document.getElementById("reenviarCodigo");
const confirmacao = { email: "", tipo: "cadastro", acesso: "cidadao" };
let esperaReenvio = null;

function liberarReenvio() {
    clearInterval(esperaReenvio);
    botaoReenviar.disabled = false;
    botaoReenviar.textContent = "Reenviar e-mail";
}

function aguardarReenvio() {
    let restante = 60;
    clearInterval(esperaReenvio);
    botaoReenviar.disabled = true;
    botaoReenviar.textContent = "Reenviar em " + restante + "s";

    esperaReenvio = setInterval(() => {
        restante--;
        if (restante <= 0) {
            liberarReenvio();
            return;
        }
        botaoReenviar.textContent = "Reenviar em " + restante + "s";
    }, 1000);
}

function abrirConfirmacao(email, tipo, acesso, emailAcabouDeSair) {
    const cadastro = tipo === "cadastro";
    confirmacao.email = email;
    confirmacao.tipo = tipo;
    confirmacao.acesso = acesso;
    tipoAcessoAtual = acesso;

    document.getElementById("confirmarEyebrow").textContent = cadastro ? "Confirme seu e-mail" : "Recuperar senha";
    document.getElementById("confirmarTitulo").textContent = cadastro
        ? "Verifique sua caixa de entrada."
        : "Confirme que o e-mail é seu.";
    document.getElementById("confirmarTexto").textContent = cadastro
        ? "Enviamos um código para " + email + ". Digite-o abaixo ou clique no link do e-mail para ativar a conta."
        : "Se " + email + " estiver cadastrado, enviamos um código. Digite-o abaixo para criar uma nova senha.";

    formConfirmar.reset();
    abrirPainel("confirmarCodigo");

    if (emailAcabouDeSair) {
        aguardarReenvio();
    } else {
        liberarReenvio();
    }

    formConfirmar.elements.codigo.focus();
}

function sairDaConfirmacao() {
    liberarReenvio();
    formConfirmar.reset();

    if (confirmacao.tipo === "cadastro") {
        abrirPainel(confirmacao.acesso === "admin" ? "cadastroAdmin" : "cadastroCidadao");
    } else {
        abrirPainel(confirmacao.acesso === "admin" ? "loginAdmin" : "loginCidadao");
    }
}

document.getElementById("trocarEmailConfirmacao").addEventListener("click", (evento) => {
    evento.preventDefault();
    sairDaConfirmacao();
});

formConfirmar.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (!bancoDisponivel()) {
        return;
    }

    const codigo = formConfirmar.elements.codigo.value.replace(/\D/g, "");
    if (codigo.length < 6) {
        alert("Digite o código que chegou no seu e-mail.");
        return;
    }

    const botao = formConfirmar.querySelector('button[type="submit"]');
    botao.disabled = true;

    const cadastro = confirmacao.tipo === "cadastro";
    const { error } = await banco.auth.verifyOtp({
        email: confirmacao.email,
        token: codigo,
        type: cadastro ? "email" : "recovery",
        options: { captchaToken: tokenDoCaptcha(formConfirmar) || undefined }
    });

    botao.disabled = false;
    renovarCaptcha(formConfirmar);

    if (error) {
        alert(error.code === "otp_expired"
            ? mensagemDeErro(error)
            : "Código inválido. Confira o e-mail e tente de novo.");
        formConfirmar.elements.codigo.select();
        return;
    }

    liberarReenvio();
    formConfirmar.reset();

    if (cadastro) {
        localStorage.removeItem("acessoDoCadastro");
        alert("E-mail confirmado!");
        await irParaOLugarCerto(confirmacao.acesso);
    } else {
        abrirPainel("novaSenha");
    }
});

botaoReenviar.addEventListener("click", async () => {
    if (!bancoDisponivel() || !captchaPronto(formConfirmar)) {
        return;
    }

    botaoReenviar.disabled = true;
    const captchaToken = tokenDoCaptcha(formConfirmar);

    const { error } = confirmacao.tipo === "cadastro"
        ? await banco.auth.resend({
            type: "signup",
            email: confirmacao.email,
            options: { emailRedirectTo: paginaAcesso, captchaToken: captchaToken }
        })
        : await banco.auth.resetPasswordForEmail(confirmacao.email, {
            redirectTo: paginaAcesso,
            captchaToken: captchaToken
        });

    renovarCaptcha(formConfirmar);

    if (error && mensagensDeErro[error.code]) {
        botaoReenviar.disabled = false;
        alert(mensagemDeErro(error));
        return;
    }

    aguardarReenvio();
    alert("Enviamos um novo e-mail. Confira também a caixa de spam.");
});

document.getElementById("loginCidadao").addEventListener("submit", (evento) => {
    entrarComSenha(evento, "cidadao");
});

document.getElementById("loginAdmin").addEventListener("submit", (evento) => {
    entrarComSenha(evento, "admin");
});


const formCadastroCidadao = document.getElementById("cadastroCidadao");

formCadastroCidadao.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (!bancoDisponivel()) {
        return;
    }

    const senha = conferirSenhas(formCadastroCidadao);
    if (senha === null || !captchaPronto(formCadastroCidadao)) {
        return;
    }

    const botao = formCadastroCidadao.querySelector('button[type="submit"]');
    botao.disabled = true;

    const emailCidadao = formCadastroCidadao.elements.email.value.trim();
    const { error } = await banco.auth.signUp({
        email: emailCidadao,
        password: senha,
        options: {
            emailRedirectTo: paginaAcesso,
            captchaToken: tokenDoCaptcha(formCadastroCidadao),
            data: { nome: formCadastroCidadao.elements.nome.value.trim() }
        }
    });

    botao.disabled = false;
    renovarCaptcha(formCadastroCidadao);

    if (error) {
        alert(mensagemDeErro(error));
        return;
    }

    formCadastroCidadao.reset();
    localStorage.setItem("acessoDoCadastro", "cidadao");
    abrirConfirmacao(emailCidadao, "cadastro", "cidadao", true);
});

const formCadastroAdmin = document.getElementById("cadastroAdmin");

formCadastroAdmin.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (!bancoDisponivel()) {
        return;
    }

    const cnpj = formCadastroAdmin.elements.cnpj.value.replace(/\D/g, "");
    if (!cnpjValido(cnpj)) {
        alert("Informe um CNPJ válido.");
        formCadastroAdmin.elements.cnpj.focus();
        return;
    }

    const senha = conferirSenhas(formCadastroAdmin);
    if (senha === null || !captchaPronto(formCadastroAdmin)) {
        return;
    }

    const botao = formCadastroAdmin.querySelector('button[type="submit"]');
    botao.disabled = true;

    const emailAdmin = formCadastroAdmin.elements.email.value.trim();
    const { error } = await banco.auth.signUp({
        email: emailAdmin,
        password: senha,
        options: {
            emailRedirectTo: paginaAcesso,
            captchaToken: tokenDoCaptcha(formCadastroAdmin),
            data: {
                tipo: "administrador",
                nome: formCadastroAdmin.elements.responsavel.value.trim(),
                instituicao: formCadastroAdmin.elements.instituicao.value.trim(),
                cnpj: cnpj
            }
        }
    });

    botao.disabled = false;
    renovarCaptcha(formCadastroAdmin);

    if (error) {
        alert(mensagemDeErro(error));
        return;
    }

    formCadastroAdmin.reset();
    localStorage.setItem("acessoDoCadastro", "admin");
    abrirConfirmacao(emailAdmin, "cadastro", "admin", true);
});


document.querySelectorAll("[data-google]").forEach((botao) => {
    botao.addEventListener("click", async () => {
        if (!bancoDisponivel()) {
            return;
        }

        sessionStorage.setItem("tipoAcessoGoogle", botao.dataset.google);

        const { error } = await banco.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: paginaAcesso }
        });

        if (error) {
            sessionStorage.removeItem("tipoAcessoGoogle");
            alert("Não foi possível entrar com o Google. Tente novamente.");
        }
    });
});

async function terminarLoginGoogle() {
    const tipoAcesso = sessionStorage.getItem("tipoAcessoGoogle");
    if (tipoAcesso === null) {
        return;
    }

    const { data } = await banco.auth.getSession();
    if (data.session !== null) {
        sessionStorage.removeItem("tipoAcessoGoogle");
        irParaOLugarCerto(tipoAcesso);
    }
}


document.querySelectorAll("[data-esqueci]").forEach((link) => {
    link.addEventListener("click", async (evento) => {
        evento.preventDefault();
        if (!bancoDisponivel()) {
            return;
        }

        const formulario = link.closest("form");
        const campoEmail = formulario.elements.email;
        if (campoEmail.value.trim() === "" || !campoEmail.checkValidity()) {
            alert("Digite seu e-mail no campo acima para receber o link de recuperação.");
            campoEmail.focus();
            return;
        }

        if (!captchaPronto(formulario)) {
            return;
        }

        const { error } = await banco.auth.resetPasswordForEmail(campoEmail.value.trim(), {
            redirectTo: paginaAcesso,
            captchaToken: tokenDoCaptcha(formulario)
        });
        renovarCaptcha(formulario);

        if (error && mensagensDeErro[error.code]) {
            alert(mensagemDeErro(error));
            return;
        }

        abrirConfirmacao(campoEmail.value.trim(), "recuperacao", formulario.id === "loginAdmin" ? "admin" : "cidadao", true);
    });
});

document.getElementById("novaSenha").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (!bancoDisponivel()) {
        return;
    }

    const formulario = evento.target;
    const senha = conferirSenhas(formulario);
    if (senha === null) {
        return;
    }

    const { error } = await banco.auth.updateUser({ password: senha });

    if (error) {
        alert(mensagemDeErro(error));
        return;
    }

    formulario.reset();
    await banco.auth.signOut();
    fecharPainel();
    alert("Senha alterada. Entre novamente com a nova senha.");
});


if (banco !== null) {
    const parametros = new URLSearchParams(window.location.search);
    const erroNoLink = new URLSearchParams(window.location.hash.slice(1));
    let voltouDoLinkDeEmail = parametros.has("code") && sessionStorage.getItem("tipoAcessoGoogle") === null;

    banco.auth.onAuthStateChange((evento) => {
        if (evento === "PASSWORD_RECOVERY") {
            voltouDoLinkDeEmail = false;
            abrirPainel("novaSenha");
            return;
        }

        if (evento === "SIGNED_IN" && voltouDoLinkDeEmail) {
            voltouDoLinkDeEmail = false;
            const acesso = localStorage.getItem("acessoDoCadastro") || "cidadao";
            localStorage.removeItem("acessoDoCadastro");

            // Chamadas ao Supabase dentro deste callback travam o cliente.
            setTimeout(async () => {
                alert("E-mail confirmado!");
                await irParaOLugarCerto(acesso);
            }, 0);
        }
    });

    if (voltouDoLinkDeEmail) {
        banco.auth.getSession().then(({ data }) => {
            setTimeout(() => {
                if (voltouDoLinkDeEmail && data.session === null) {
                    voltouDoLinkDeEmail = false;
                    alert("Se você confirmou o cadastro, já pode entrar com sua senha. "
                        + "Para trocar a senha, abra o link no mesmo navegador do pedido ou use o código do e-mail.");
                }
            }, 500);
        });
    }

    if (parametros.has("error") || erroNoLink.has("error")) {
        const codigoDoErro = parametros.get("error_code") || erroNoLink.get("error_code");
        sessionStorage.removeItem("tipoAcessoGoogle");
        window.history.replaceState(null, "", paginaAcesso);
        alert(codigoDoErro === "otp_expired"
            ? "Este link expirou ou já foi usado. Peça um novo e-mail."
            : "Não foi possível concluir o acesso. Tente novamente.");
    }

    if (parametros.has("mfa")) {
        window.history.replaceState(null, "", paginaAcesso);
        banco.auth.getSession().then(({ data }) => {
            if (data.session !== null) {
                irParaOLugarCerto("admin");
            }
        });
    }

    terminarLoginGoogle();
}

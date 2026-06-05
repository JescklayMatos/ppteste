/**
 * Peppa Pig Toss Arcade - Engine Unificada (PC & Mobile)
 */

const gameState = {
    fase: 1,
    pontos: 0,
    maxPontos: 30,
    vidas: 3,
    maxVidas: 3,
    jogando: false,
    lancando: false,
    bolinhasNoCesto: 0,
    velocidadeCesto: 2,
    direcaoCesto: 1,
    audioContext: null
};

const physics = {
    gravidade: 0.4,
    bola: { x: 0, y: 0, vx: 0, vy: 0, elemento: null },
    mira: { ativa: false, startX: 0, startY: 0, atualX: 0, atualY: 0 }
};

const DOM = {
    boneco: document.getElementById('boneco'),
    bracoLancador: document.getElementById('braco-lancador'),
    lixeira: document.getElementById('lixeira'),
    tampa: document.getElementById('tampa'),
    conteudoLixeira: document.getElementById('conteudo-lixeira'),
    caixaMira: document.getElementById('caixa-mira'),
    arcoMira: document.getElementById('arco-mira'),
    faseAtual: document.getElementById('fase-atual'),
    pontos: document.getElementById('pontos'),
    pontosFinais: document.getElementById('pontos-finais'),
    telaInicial: document.getElementById('tela-inicial'),
    telaGameOver: document.getElementById('tela-game-over'),
    pensamento: document.getElementById('pensamento'),
    estrelasTontura: document.getElementById('estrelas-tontura'),
    olhosNormais: document.getElementById('olhos-normais'),
    olhosDor: document.getElementById('olhos-dor'),
    boca: document.getElementById('boca'),
    cabeca: document.getElementById('cabeca'),
    bracoEsquerdo: document.getElementById('braco-esquerdo')
};

function initAudio() {
    if (!gameState.audioContext) {
        gameState.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function tocarSom(tipo) {
    if (!gameState.audioContext) return;
    const ctx = gameState.audioContext;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const tempo = ctx.currentTime;

    if (tipo === 'acerto') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, tempo);
        osc.frequency.exponentialRampToValueAtTime(880, tempo + 0.15);
        gain.gain.setValueAtTime(0.2, tempo);
        gain.gain.exponentialRampToValueAtTime(0.01, tempo + 0.3);
        osc.start(tempo);
        osc.stop(tempo + 0.3);
    } else if (tipo === 'erro') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, tempo);
        osc.frequency.linearRampToValueAtTime(90, tempo + 0.4);
        gain.gain.setValueAtTime(0.3, tempo);
        gain.gain.exponentialRampToValueAtTime(0.01, tempo + 0.4);
        osc.start(tempo);
        osc.stop(tempo + 0.4);
    } else if (tipo === 'fase') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(330, tempo);
        osc.frequency.setValueAtTime(440, tempo + 0.1);
        osc.frequency.setValueAtTime(554, tempo + 0.2);
        osc.frequency.setValueAtTime(659, tempo + 0.3);
        gain.gain.setValueAtTime(0.2, tempo);
        gain.gain.exponentialRampToValueAtTime(0.01, tempo + 0.5);
        osc.start(tempo);
        osc.stop(tempo + 0.5);
    }
}

// Funções globais vinculadas diretamente ao clique/toque de botões HTML
window.iniciarSomDoJogo = function(event) {
    if (event) event.stopPropagation(); // Evita disparar o arrasto no clique
    initAudio();
    DOM.telaInicial.style.display = 'none';
    gameState.jogando = true;
    exibirPensamento("Vamos jogar! 🐷", 2000);
    loopJogo();
};

window.reiniciarJogo = function(event) {
    if (event) event.stopPropagation();
    gameState.fase = 1;
    gameState.pontos = 0;
    gameState.vidas = gameState.maxVidas;
    gameState.velocidadeCesto = 2;
    gameState.jogando = true;
    gameState.lancando = false;
    gameState.bolinhasNoCesto = 0;
    
    DOM.conteudoLixeira.innerHTML = '';
    DOM.telaGameOver.style.display = 'none';
    
    resetPeppaStatus();
    atualizarInterface();
};

function falharJogo() {
    gameState.jogando = false;
    tocarSom('erro');
    DOM.pontosFinais.innerText = gameState.pontos;
    DOM.telaGameOver.style.display = 'flex';
}

function atualizarInterface() {
    DOM.faseAtual.innerText = gameState.fase;
    DOM.pontos.innerText = gameState.pontos;
    
    for (let i = 1; i <= gameState.maxVidas; i++) {
        const coracao = document.getElementById(`v${i}`);
        if (coracao) {
            if (i <= gameState.vidas) {
                coracao.classList.remove('coracao-quebrado');
                coracao.innerText = '🐷';
            } else {
                coracao.classList.add('coracao-quebrado');
                coracao.innerText = '❌';
            }
        }
    }
}

function exibirPensamento(texto, tempo) {
    DOM.pensamento.innerText = texto;
    DOM.pensamento.classList.add('visivel');
    setTimeout(() => DOM.pensamento.classList.remove('visivel'), tempo);
}

function aplicarDanoPeppa() {
    DOM.boneco.classList.add('tonto');
    DOM.estrelasTontura.style.display = 'flex';
    DOM.olhosNormais.style.display = 'none';
    DOM.olhosDor.style.display = 'flex';
    DOM.boca.className = 'boca-peppa dor-boca';
    DOM.cabeca.classList.add('cabeca-vermelha');
    DOM.bracoEsquerdo.classList.add('dor-braco');

    setTimeout(() => {
        resetPeppaStatus();
    }, 1500);
}

function resetPeppaStatus() {
    DOM.boneco.classList.remove('tonto');
    DOM.estrelasTontura.style.display = 'none';
    DOM.olhosNormais.style.display = 'flex';
    DOM.olhosDor.style.display = 'none';
    DOM.boca.className = 'boca-peppa neutra';
    DOM.cabeca.classList.remove('cabeca-vermelha');
    DOM.bracoEsquerdo.classList.remove('dor-braco');
    DOM.bracoLancador.style.transform = 'rotate(-30deg)';
}

function obterCoordenadasInput(e) {
    if (e.touches && e.touches.length > 0) {
        return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    return { x: e.clientX, y: e.clientY };
}

function iniciarMira(e) {
    // Não inicia arrasto se clicar em botões das telas sobrepostas
    if (e.target.closest('.painel-inicio') || e.target.closest('.painel-fim')) return;
    if (!gameState.jogando || gameState.lancando) return;

    initAudio();
    const coords = obterCoordenadasInput(e);
    physics.mira.ativa = true;
    physics.mira.startX = coords.x;
    physics.mira.startY = coords.y;
    physics.mira.atualX = coords.x;
    physics.mira.atualY = coords.y;
    DOM.caixaMira.style.display = 'block';
}

function arrastarMira(e) {
    if (!physics.mira.ativa) return;
    const coords = obterCoordenadasInput(e);
    physics.mira.atualX = coords.x;
    physics.mira.atualY = coords.y;
    desenharTrajetoria();
}

function dispararBola() {
    if (!physics.mira.ativa) return;
    physics.mira.ativa = false;
    DOM.caixaMira.style.display = 'none';

    const dx = physics.mira.startX - physics.mira.atualX;
    const dy = physics.mira.startY - physics.mira.atualY;

    if (Math.abs(dx) < 15 && Math.abs(dy) < 15) return;

    gameState.lancando = true;
    const forcaX = dx * 0.12;
    const forcaY = dy * 0.12;

    DOM.bracoLancador.style.transform = 'rotate(-140deg)';

    const retPeppa = DOM.boneco.getBoundingClientRect();
    physics.bola.x = retPeppa.left + retPeppa.width / 2;
    physics.bola.y = retPeppa.top + 20;
    physics.bola.vx = forcaX;
    physics.bola.vy = forcaY;

    const bola = document.createElement('div');
    bola.className = 'bolinha';
    bola.style.left = `${physics.bola.x}px`;
    bola.style.top = `${physics.bola.y}px`;
    document.body.appendChild(bola);
    physics.bola.elemento = bola;
}

function desenharTrajetoria() {
    const retPeppa = DOM.boneco.getBoundingClientRect();
    let px = retPeppa.left + retPeppa.width / 2;
    let py = retPeppa.top + 20;

    const dx = physics.mira.startX - physics.mira.atualX;
    const dy = physics.mira.startY - physics.mira.atualY;
    let vx = dx * 0.12;
    let vy = dy * 0.12;

    let pathD = `M ${px} ${py}`;

    for (let i = 0; i < 30; i++) {
        vy += physics.gravidade;
        px += vx;
        py += vy;
        pathD += ` L ${px} ${py}`;
        if (py > window.innerHeight) break;
    }
    DOM.arcoMira.setAttribute('d', pathD);
}

function loopJogo() {
    if (!gameState.jogando) {
        requestAnimationFrame(loopJogo);
        return;
    }

    const retCesto = DOM.lixeira.getBoundingClientRect();
    let cestoX = parseFloat(DOM.lixeira.style.right || "40");
    const margemLimitePixel = window.innerWidth * 0.4;

    if (gameState.fase > 1) {
        cestoX += gameState.velocidadeCesto * gameState.direcaoCesto;
        if (cestoX <= 20 || cestoX >= (window.innerWidth - margemLimitePixel)) {
            gameState.direcaoCesto *= -1;
        }
        DOM.lixeira.style.right = `${cestoX}px`;
    } else {
        DOM.lixeira.style.right = "40px";
    }

    if (gameState.lancando && physics.bola.elemento) {
        physics.bola.vy += physics.gravidade;
        physics.bola.x += physics.bola.vx;
        physics.bola.y += physics.bola.vy;

        physics.bola.elemento.style.left = `${physics.bola.x}px`;
        physics.bola.elemento.style.top = `${physics.bola.y}px`;

        const bRet = physics.bola.elemento.getBoundingClientRect();
        const lRet = DOM.lixeira.getBoundingClientRect();
        const bCenterX = bRet.left + bRet.width / 2;

        if (bRet.bottom >= lRet.top - 20 && bCenterX >= lRet.left && bCenterX <= lRet.right && physics.bola.vy > 0) {
            DOM.tampa.classList.add('abrir-tampa');
        }

        if (
            bCenterX >= lRet.left &&
            bCenterX <= lRet.right &&
            bRet.bottom >= lRet.top + 5 &&
            bRet.top <= lRet.bottom
        ) {
            if (physics.bola.vy > 0) {
                recolherAcerto();
            } else {
                recolherErro();
            }
        }
        else if (physics.bola.y > window.innerHeight || physics.bola.x < 0 || physics.bola.x > window.innerWidth) {
            recolherErro();
        }
    }

    requestAnimationFrame(loopJogo);
}

function recolherAcerto() {
    gameState.lancando = false;
    tocarSom('acerto');
    
    if (physics.bola.elemento) physics.bola.elemento.remove();

    gameState.bolinhasNoCesto++;
    const bolinhaInterna = document.createElement('div');
    bolinhaInterna.className = 'bolinha-interna';
    bolinhaInterna.style.left = `${Math.random() * 60 + 20}%`;
    bolinhaInterna.style.bottom = `${(gameState.bolinhasNoCesto * 6)}px`;
    DOM.conteudoLixeira.appendChild(bolinhaInterna);

    DOM.lixeira.classList.add('pisca-limpeza');
    setTimeout(() => {
        DOM.tampa.classList.remove('abrir-tampa');
        DOM.lixeira.classList.remove('pisca-limpeza');
    }, 300);

    gameState.pontos++;
    
    if (gameState.pontos >= gameState.maxPontos) {
        avancarDeFase();
    } else {
        exibirPensamento(obterFraseElogio(), 1500);
    }
    
    atualizarInterface();
    DOM.bracoLancador.style.transform = 'rotate(-30deg)';
}

function recolherErro() {
    gameState.lancando = false;
    DOM.tampa.classList.remove('abrir-tampa');
    if (physics.bola.elemento) physics.bola.elemento.remove();

    gameState.vidas--;
    aplicarDanoPeppa();
    atualizarInterface();
    
    if (gameState.vidas <= 0) {
        falharJogo();
    } else {
        exibirPensamento("Ops! Errei... 🌟", 1500);
    }
}

function avancarDeFase() {
    gameState.fase++;
    gameState.pontos = 0;
    gameState.velocidadeCesto += 1.2;
    gameState.bolinhasNoCesto = 0;
    DOM.conteudoLixeira.innerHTML = '';
    tocarSom('fase');
    exibirPensamento(`Nível ${gameState.fase}! Mais rápido! 🏃‍♂️`, 2500);
}

function obterFraseElogio() {
    const frases = ["Na mosca! 🎯", "Incrível! ✨", "Eba! 🐷", "Muito bom! 👍"];
    return frases[Math.floor(Math.random() * frases.length)];
}

// Ouvintes Unificados corrigidos para PC (Mouse) e Mobile (Touch)
window.addEventListener('mousedown', iniciarMira);
window.addEventListener('mousemove', arrastarMira);
window.addEventListener('mouseup', dispararBola);

window.addEventListener('touchstart', iniciarMira, { passive: true });
window.addEventListener('touchmove', arrastarMira, { passive: true });
window.addEventListener('touchend', dispararBola);
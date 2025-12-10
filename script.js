// =======================
// CONFIGURAÇÃO DA RODA
// =======================
const wheel = [
    0, 32, 15, 19, 4, 21, 2, 25, 17, 34,
    6, 27, 13, 36, 11, 30, 8, 23, 10, 5,
    24, 16, 33, 1, 20, 14, 31, 9, 22, 18,
    29, 7, 28, 12, 35, 3, 26
];

// =======================
// ESTADO PRINCIPAL
// =======================
let historico = [];        // mais recente em historico[0]
let contadorGiro = 0;

let estadoAtual = "G0";    // G0 sem ciclo, G1 com ciclo ativo
let tentativaCiclo = 0;    // 0 fora, 1 primeira, 2 segunda

let indicacaoAtual = null;
let alcanceEscolhido = null;
let indicacaoAnterior = null;

let totalWin = 0;
let totalWinG1 = 0;
let totalLoss = 0;

// Apostas / banca
let chipValue = 1.00;
let stakePerEntry = 17 * chipValue;
let profitWin = 19 * chipValue;
let profitWinG1 = 2 * chipValue;
let lossPerCycle = -38 * chipValue;

let currentBet = stakePerEntry;
let totalOperations = 0.00;
let currentCycleResult = 0.00;
let globalProfit = 0.00;      // lucro líquido acumulado
let initialBalance = 0.00;    // saldo inicial informado
let saldoAntesCiclo = 0.00;   // saldo no início de cada ciclo

// =======================
// ELEMENTOS
// =======================
const inputNumeros = document.getElementById("inputNumeros");
const btnRegistrar = document.getElementById("btnRegistrar");
const btnApagarUltimo = document.getElementById("btnApagarUltimo");
const btnLimparHistorico = document.getElementById("btnLimparHistorico");

const counterWin = document.getElementById("counterWin");
const counterWinG1 = document.getElementById("counterWinG1");
const counterLoss = document.getElementById("counterLoss");

const totalGirosSpan = document.getElementById("totalGiros");
const ultimoResultadoSpan = document.getElementById("ultimoResultado");
const estadoAtualDisplay = document.getElementById("estadoAtualDisplay");
const tentativaDisplay = document.getElementById("tentativaDisplay");
const indicacaoAtualDisplay = document.getElementById("indicacaoAtualDisplay");
const numeroIndicacaoSpan = document.getElementById("numeroIndicacao");
const alcanceIndicacaoSpan = document.getElementById("alcanceIndicacao");
const vizinhosPills = document.getElementById("vizinhosPills");

const tabelaHistorico = document.getElementById("tabelaHistorico");
const tabelaFrequencia = document.getElementById("tabelaFrequencia");
const logBox = document.getElementById("logBox");

const btnExportCSV = document.getElementById("btnExportCSV");
const btnExportTXT = document.getElementById("btnExportTXT");

// Apostas
const betChipValueInput = document.getElementById("betChipValue");
const currentBetValueInput = document.getElementById("currentBetValue");
const totalOperationsValueInput = document.getElementById("totalOperationsValue");
const currentCycleResultInput = document.getElementById("currentCycleResult");
const globalProfitInput = document.getElementById("globalProfit");
const doubleOnWinG1Checkbox = document.getElementById("doubleOnWinG1");
const initialBalanceInput = document.getElementById("initialBalance");
const currentAccountBalanceInput = document.getElementById("currentAccountBalance");

// =======================
// LOG
// =======================
function addLog(message) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString("pt-BR");
    logBox.textContent += `\n[${timeStr}] ${message}`;
    logBox.scrollTop = logBox.scrollHeight;
}

// =======================
// APOSTAS
// =======================
function recalcularAPartirDaFicha() {
    stakePerEntry = 17 * chipValue;
    profitWin = 19 * chipValue;
    profitWinG1 = 2 * chipValue;
    lossPerCycle = -38 * chipValue;
    currentBet = stakePerEntry;
    updateBetPanel();
}

function updateBetPanel() {
    currentBetValueInput.value = currentBet.toFixed(2);
    totalOperationsValueInput.value = totalOperations.toFixed(2);
    currentCycleResultInput.value = currentCycleResult.toFixed(2);
    globalProfitInput.value = globalProfit.toFixed(2);

    const saldoAtualConta = initialBalance + globalProfit;
    currentAccountBalanceInput.value = saldoAtualConta.toFixed(2);
}

function registrarApostaEfetiva(valorAposta) {
    totalOperations += valorAposta;
    updateBetPanel();
}

betChipValueInput.addEventListener("change", () => {
    const v = parseFloat(betChipValueInput.value) || 0;
    chipValue = v > 0 ? v : 0;
    recalcularAPartirDaFicha();
    addLog(`Valor da ficha ajustado para ${chipValue.toFixed(2)}.`);
});

initialBalanceInput.addEventListener("change", () => {
    const v = parseFloat(initialBalanceInput.value) || 0;
    initialBalance = v >= 0 ? v : 0;
    updateBetPanel();
    addLog(`Saldo inicial da conta ajustado para ${initialBalance.toFixed(2)}.`);
});

// fechamento do ciclo com regra: +19, +2 ou -38 sobre saldoAntesCiclo
function finalizarCiclo(tipoResultado) {
    if (tipoResultado === "WIN") {
        currentCycleResult = profitWin;
        globalProfit = saldoAntesCiclo + profitWin;
    } else if (tipoResultado === "WIN G1") {
        currentCycleResult = profitWinG1;
        globalProfit = saldoAntesCiclo + profitWinG1;
    } else if (tipoResultado === "LOSS") {
        currentCycleResult = lossPerCycle;
        globalProfit = saldoAntesCiclo + lossPerCycle;
    }
    updateBetPanel();

    if (tipoResultado === "WIN") {
        totalWin++;
        counterWin.textContent = totalWin.toString();
    } else if (tipoResultado === "WIN G1") {
        totalWinG1++;
        counterWinG1.textContent = totalWinG1.toString();
    } else if (tipoResultado === "LOSS") {
        totalLoss++;
        counterLoss.textContent = totalLoss.toString();
    }

    estadoAtual = "G0";
    tentativaCiclo = 0;
    currentCycleResult = 0;
    currentBet = stakePerEntry;
    updateBetPanel();

    if (historico.length >= 50) {
        gerarIndicacao();
    }
    atualizarInterface();
}

// =======================
// CÁLCULO DE VIZINHOS
// =======================
function obterVizinhos(numero, alcance) {
    const idx = wheel.indexOf(numero);
    if (idx === -1) return [];
    const vizinhos = [];
    for (let i = -alcance; i <= alcance; i++) {
        const pos = (idx + i + wheel.length) % wheel.length;
        vizinhos.push(wheel[pos]);
    }
    return vizinhos;
}

function estaNoGrupo(numero) {
    if (indicacaoAtual === null || alcanceEscolhido === null) return false;
    const vizinhos = obterVizinhos(indicacaoAtual, alcanceEscolhido);
    return vizinhos.includes(numero);
}

// =======================
// GERAÇÃO DE INDICAÇÃO
// =======================
function gerarIndicacao() {
    if (historico.length < 50) {
        indicacaoAtual = null;
        alcanceEscolhido = null;
        estadoAtual = "G0";
        tentativaCiclo = 0;
        atualizarInterface();
        return;
    }

    const ultimos50 = historico.slice(0, 50).map(h => h.numero);
    const freqPonderada = new Array(37).fill(0);

    for (let i = 0; i < ultimos50.length; i++) {
        const numero = ultimos50[i];
        const peso = 50 - i;
        freqPonderada[numero] += peso;
    }

    const melhorPorAlcance = {};
    for (let alcance of [6, 7, 8]) {
        const somaGrupo = new Array(37).fill(0);
        for (let n = 0; n < 37; n++) {
            const viz = obterVizinhos(n, alcance);
            const soma = viz.reduce((acc, v) => acc + freqPonderada[v], 0);
            somaGrupo[n] = soma;
        }
        let maxSoma = -1;
        let maxNumero = null;
        for (let n = 0; n < 37; n++) {
            if (somaGrupo[n] > maxSoma) {
                maxSoma = somaGrupo[n];
                maxNumero = n;
            }
        }
        melhorPorAlcance[alcance] = {
            numero: maxNumero,
            soma: maxSoma,
            somaGrupo
        };
    }

    let melhorAlcance = null;
    let melhorSomaGlobal = -1;
    for (let alcance of [6, 7, 8]) {
        if (melhorPorAlcance[alcance].soma > melhorSomaGlobal) {
            melhorSomaGlobal = melhorPorAlcance[alcance].soma;
            melhorAlcance = alcance;
        }
    }
    alcanceEscolhido = melhorAlcance;
    const somaGrupo = melhorPorAlcance[melhorAlcance].somaGrupo;

    let candidatos = [];
    for (let n = 0; n < 37; n++) {
        if (somaGrupo[n] > 0) {
            candidatos.push({ numero: n, soma: somaGrupo[n] });
        }
    }
    candidatos.sort((a, b) => b.soma - a.soma);

    let escolhido = null;
    for (let c of candidatos) {
        if (c.numero !== indicacaoAnterior) {
            escolhido = c.numero;
            break;
        }
    }
    if (escolhido === null) {
        escolhido = melhorPorAlcance[melhorAlcance].numero;
    }

    indicacaoAnterior = indicacaoAtual;
    indicacaoAtual = escolhido;
    estadoAtual = "G1";
    tentativaCiclo = 0;

    addLog(`Nova indicação gerada: número ${indicacaoAtual}, alcance ${alcanceEscolhido}.`);
    atualizarInterface();
}

// =======================
// REGISTRO DE NÚMEROS
// =======================
function registrarNumero(numero) {
    contadorGiro++;
    let resultado = "G0";
    let indicacaoCentral = indicacaoAtual;
    let tentativa = 0;
    let apostaUsada = 0;
    let resultadoCiclo = 0;

    if (estadoAtual === "G1" && indicacaoAtual !== null && alcanceEscolhido !== null) {
        if (tentativaCiclo === 0) {
            // início do ciclo: guardar saldo atual para aplicar +19/+2/-38
            saldoAntesCiclo = globalProfit;

            tentativaCiclo = 1;
            tentativa = 1;
            estadoAtual = "G1";

            currentBet = stakePerEntry;
            apostaUsada = currentBet;
            registrarApostaEfetiva(apostaUsada);

            if (estaNoGrupo(numero)) {
                resultado = "WIN";
                resultadoCiclo = profitWin;
                finalizarCiclo("WIN");
                addLog(`WIN na primeira tentativa (número ${numero}).`);
            } else {
                resultado = "ERRO1";
                resultadoCiclo = 0;
                addLog(`ERRO1 - primeira tentativa perdida (número ${numero}), indo para G1.`);
            }
        } else if (tentativaCiclo === 1) {
            tentativaCiclo = 2;
            tentativa = 2;
            estadoAtual = "G1";

            currentBet = doubleOnWinG1Checkbox.checked ? stakePerEntry * 2 : stakePerEntry;
            apostaUsada = currentBet;
            registrarApostaEfetiva(apostaUsada);

            if (estaNoGrupo(numero)) {
                resultado = "WIN G1";
                resultadoCiclo = profitWinG1;
                finalizarCiclo("WIN G1");
                addLog(`WIN G1 (número ${numero}).`);
            } else {
                resultado = "LOSS";
                resultadoCiclo = lossPerCycle;
                finalizarCiclo("LOSS");
                addLog(`LOSS - ciclo fechado com prejuízo (número ${numero}).`);
            }
        }
    } else {
        resultado = "G0";
        tentativa = 0;
        estadoAtual = "G0";
    }

    historico.unshift({
        numero,
        giro: contadorGiro,
        estado: estadoAtual,
        resultado,
        indicacaoCentral,
        tentativa,
        aposta: apostaUsada,
        resultadoCiclo
    });

    if (historico.length > 100) {
        historico = historico.slice(0, 100);
    }

    if (historico.length >= 50 && (resultado === "WIN" || resultado === "WIN G1" || resultado === "LOSS" || indicacaoAtual === null)) {
        gerarIndicacao();
    }

    atualizarInterface();
    addLog(`Giro ${contadorGiro}: número ${numero}, resultado=${resultado}, tentativa=${tentativa}, aposta=${apostaUsada.toFixed(2)}, ciclo=${resultadoCiclo.toFixed(2)}.`);
}

function registrarNumeros() {
    const texto = inputNumeros.value.trim();
    if (!texto) {
        alert("Por favor, insira pelo menos um número.");
        return;
    }
    const numeros = texto
        .split(/[,\s;]+/)
        .map(n => parseInt(n.trim(), 10))
        .filter(n => !isNaN(n) && n >= 0 && n <= 36);
    if (numeros.length === 0) {
        alert("Nenhum número válido encontrado. Use números de 0 a 36.");
        return;
    }
    // Registrar da direita para a esquerda: inverter a ordem para que
    // o último número colado seja registrado primeiro (mais recente em historico[0])
    numeros.reverse();
    numeros.forEach(n => registrarNumero(n));
    inputNumeros.value = "";
    addLog(`Registrados ${numeros.length} números (direita→esquerda): ${numeros.join(", ")}`);
}

function apagarUltimo() {
    if (historico.length === 0) {
        alert("Não há registros para apagar.");
        return;
    }
    const removido = historico.shift();
    addLog(`Número ${removido.numero}, Giro ${removido.giro} removido do histórico (sem recálculo financeiro).`);

    totalGirosSpan.textContent = historico.length.toString();

    if (historico.length === 0) {
        ultimoResultadoSpan.textContent = "-";
        estadoAtual = "G0";
        tentativaCiclo = 0;
    } else {
        const ultimo = historico[0];
        ultimoResultadoSpan.textContent = ultimo.numero;
        estadoAtual = ultimo.estado;
        tentativaCiclo = ultimo.tentativa;
    }

    if (historico.length < 50) {
        indicacaoAtual = null;
        alcanceEscolhido = null;
        estadoAtual = "G0";
        tentativaCiclo = 0;
    }

    atualizarInterface();
}

function limparHistorico() {
    if (!confirm("Deseja realmente limpar todo o histórico?")) return;
    historico = [];
    contadorGiro = 0;
    estadoAtual = "G0";
    tentativaCiclo = 0;
    indicacaoAtual = null;
    alcanceEscolhido = null;
    indicacaoAnterior = null;
    totalWin = 0;
    totalWinG1 = 0;
    totalLoss = 0;
    totalOperations = 0;
    currentCycleResult = 0;
    globalProfit = 0;
    currentBet = stakePerEntry;
    updateBetPanel();
    addLog("Histórico limpo. Sistema reiniciado.");
    atualizarInterface();
}

// =======================
// ATUALIZAÇÃO DE INTERFACE
// =======================
function atualizarVizinhos() {
    vizinhosPills.innerHTML = "";
    if (indicacaoAtual !== null && alcanceEscolhido !== null) {
        const vizinhos = obterVizinhos(indicacaoAtual, alcanceEscolhido);
        vizinhos.forEach(num => {
            const pill = document.createElement("span");
            pill.className = "pill";
            if (num === indicacaoAtual) pill.classList.add("central");
            pill.textContent = num;
            vizinhosPills.appendChild(pill);
        });
    } else {
        const pill = document.createElement("span");
        pill.className = "pill";
        pill.textContent = "Aguardando indicação...";
        vizinhosPills.appendChild(pill);
    }
}

function atualizarTabelaHistorico() {
    const tbody = tabelaHistorico.querySelector("tbody");
    tbody.innerHTML = "";
    if (historico.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; color:#888;">Nenhum registro ainda</td></tr>';
        return;
    }
    historico.forEach((h, idx) => {
        const tr = document.createElement("tr");
        if (idx === 0) tr.classList.add("recent");
        const resClass =
            h.resultado === "WIN" || h.resultado === "WIN G1"
                ? "resultado-win"
                : h.resultado === "LOSS"
                    ? "resultado-loss"
                    : h.resultado === "ERRO1"
                        ? "resultado-erro"
                        : "resultado-g0";
        tr.innerHTML = `
            <td>${idx + 1}</td>
            <td><strong>${h.numero}</strong></td>
            <td>${h.giro}</td>
            <td>${h.estado}</td>
            <td class="${resClass}">${h.resultado}</td>
            <td>${h.indicacaoCentral !== null ? h.indicacaoCentral : "-"}</td>
            <td>${h.tentativa === 0 ? "-" : h.tentativa}</td>
            <td>${h.aposta.toFixed(2)}</td>
            <td>${h.resultadoCiclo.toFixed(2)}</td>
        `;
        tbody.appendChild(tr);
    });
}

function atualizarTabelaFrequencia() {
    const tbody = tabelaFrequencia.querySelector("tbody");
    tbody.innerHTML = "";
    if (historico.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:#888;">Aguardando dados...</td></tr>';
        return;
    }
    const ultimos50 = historico.slice(0, Math.min(50, historico.length));
    const freq = new Array(37).fill(0);
    ultimos50.forEach(h => { freq[h.numero]++; });
    const freqArray = freq.map((qtd, num) => ({ numero: num, qtd }));

    freqArray.sort((a, b) => {
        if (b.qtd !== a.qtd) return b.qtd - a.qtd;
        return a.numero - b.numero;
    });

    const total = ultimos50.length;
    freqArray.forEach((item, idx) => {
        if (item.qtd === 0) return;
        const prob = total > 0 ? (item.qtd / total) * 100 : 0;
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${idx + 1}</td>
            <td><strong>${item.numero}</strong></td>
            <td>${item.qtd}</td>
            <td>${prob.toFixed(2)}</td>
        `;
        tbody.appendChild(tr);
    });
}

function atualizarInterface() {
    counterWin.textContent = totalWin.toString();
    counterWinG1.textContent = totalWinG1.toString();
    counterLoss.textContent = totalLoss.toString();

    if (indicacaoAtual !== null) {
        indicacaoAtualDisplay.value = `${indicacaoAtual} (alcance ${alcanceEscolhido})`;
        numeroIndicacaoSpan.textContent = indicacaoAtual;
        alcanceIndicacaoSpan.textContent = `Alcance ${alcanceEscolhido} - Vizinhos ativos`;
    } else {
        indicacaoAtualDisplay.value = historico.length >= 50 ? "Sem indicação ativa" : "Aguardando 50 números...";
        numeroIndicacaoSpan.textContent = "-";
        alcanceIndicacaoSpan.textContent = historico.length >= 50 ? "Sem indicação ativa" : "Aguardando dados...";
    }

    const girosValidos = Math.min(historico.length, 50);
    totalGirosSpan.textContent = girosValidos.toString();
    estadoAtualDisplay.textContent = estadoAtual;
    tentativaDisplay.textContent = tentativaCiclo === 0 ? "-" : tentativaCiclo.toString();

    if (historico.length > 0) {
        const ultimo = historico[0];
        const resClass =
            ultimo.resultado === "WIN" || ultimo.resultado === "WIN G1"
                ? "resultado-win"
                : ultimo.resultado === "LOSS"
                    ? "resultado-loss"
                    : ultimo.resultado === "ERRO1"
                        ? "resultado-erro"
                        : "resultado-g0";
        ultimoResultadoSpan.innerHTML = `<span class="${resClass}">${ultimo.resultado}</span> (${ultimo.numero})`;
    } else {
        ultimoResultadoSpan.textContent = "-";
    }

    atualizarVizinhos();
    atualizarTabelaHistorico();
    atualizarTabelaFrequencia();
}

// =======================
// EXPORTAÇÃO
// =======================
function exportarHistoricoCSV() {
    if (historico.length === 0) {
        alert("Não há dados para exportar.");
        return;
    }
    let csv = "indice,numero,giro,estado,resultado,indicacaoCentral,tentativa,aposta,resultadoCiclo\n";
    historico.forEach((h, idx) => {
        csv += `${idx + 1},${h.numero},${h.giro},${h.estado},${h.resultado},${h.indicacaoCentral !== null ? h.indicacaoCentral : ""},${h.tentativa},${h.aposta.toFixed(2)},${h.resultadoCiclo.toFixed(2)}\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "historico_roleta.csv";
    link.click();
    URL.revokeObjectURL(url);
    addLog("Histórico exportado para CSV.");
}

function exportarNumerosTXT() {
    if (historico.length === 0) {
        alert("Não há dados para exportar.");
        return;
    }
    let txt = "Histórico de Giros - Roleta Europeia\n------------------------------------\n";
    historico.forEach((h, idx) => {
        txt += `#${idx + 1} | Giro ${h.giro} | Número=${h.numero} | Estado=${h.estado} | Resultado=${h.resultado} | Indicação=${h.indicacaoCentral !== null ? h.indicacaoCentral : "-"} | Tentativa=${h.tentativa} | Aposta=${h.aposta.toFixed(2)} | Resultado ciclo=${h.resultadoCiclo.toFixed(2)}\n`;
    });
    const blob = new Blob([txt], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "historico_roleta.txt";
    link.click();
    URL.revokeObjectURL(url);
    addLog("Números exportados para TXT.");
}

// =======================
// EVENTOS
// =======================
btnRegistrar.addEventListener("click", registrarNumeros);
inputNumeros.addEventListener("keypress", (e) => {
    if (e.key === "Enter") registrarNumeros();
});
btnApagarUltimo.addEventListener("click", apagarUltimo);
btnLimparHistorico.addEventListener("click", limparHistorico);
btnExportCSV.addEventListener("click", exportarHistoricoCSV);
btnExportTXT.addEventListener("click", exportarNumerosTXT);

// Inicialização
recalcularAPartirDaFicha();
atualizarInterface();
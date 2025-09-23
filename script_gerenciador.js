// ---------- CONFIG FIREBASE (use o seu config) ----------
const firebaseConfig = {
    apiKey: "AIzaSyDgykarE9HBKYOpqEA7HTA8Hw0dkSUIEko",
    authDomain: "gerenciadordedados-3cded.firebaseapp.com",
    projectId: "gerenciadordedados-3cded",
    storageBucket: "gerenciadordedados-3cded.firebasestorage.app",
    messagingSenderId: "329811202698",
    appId: "1:329811202698:web:e9e9b17965ea05a95fd373",
    measurementId: "G-431D9B9DXM"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
// ---------------------------------------------------------

// Coleções e ids
const colecoesParaExibir = [
    { nome: 'servico', id: 'lista-servicos' },
    { nome: 'servico-terceiros', id: 'lista-servicos-terceiros' },
    { nome: 'compra', id: 'lista-compras' },
    { nome: 'informativo', id: 'lista-informativos' },
];

// Cache local para dados das coleções
let dadosArmazenados = {};
// Cache local para dados dos alertas
let alertasEmCache = [];
// Flag para controlar o início da animação
let animacaoJaIniciada = false;

// Util: zerar horas para comparar somente por data
function zerarHora(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Mostra logs para ajudar a debugar
console.log('[gerenciador] iniciando script_gerenciador.js');

// Função para iniciar a animação
function tentarIniciarAnimacao() {
    // Verifica se pelo menos uma coleção já foi carregada
    if (!animacaoJaIniciada && Object.keys(dadosArmazenados).length >= colecoesParaExibir.length) {
        // E se os alertas também já foram carregados
        if (alertasEmCache.length > 0 || (document.getElementById('container-alertas').style.display === 'none')) {
            animacaoJaIniciada = true;
            iniciarAnimacao();
            console.log('[gerenciador] Animação iniciada com sucesso.');
        }
    }
}

// Busca dados em tempo real e atualiza cache + reavalia alertas dessa coleção
function buscarDadosFirebase() {
    colecoesParaExibir.forEach(colecaoInfo => {
        db.collection(colecaoInfo.nome).onSnapshot(snapshot => {
            const dados = [];
            snapshot.forEach(doc => {
                const dado = doc.data();
                let dataVencObj = null;

                if (dado && dado.dataVencimento instanceof firebase.firestore.Timestamp) {
                    dataVencObj = dado.dataVencimento.toDate();
                } else if (dado && (typeof dado.dataVencimento === 'string' || dado.dataVencimento instanceof String)) {
                    const tmp = new Date(dado.dataVencimento);
                    if (!isNaN(tmp)) dataVencObj = tmp;
                }

                dados.push({
                    id: doc.id,
                    titulo: dado?.titulo || 'Sem título',
                    descricao: dado?.descricao || 'N/A',
                    dataVencimento: dataVencObj
                });
            });

            dadosArmazenados[colecaoInfo.nome] = dados;
            console.log(`[gerenciador] snapshot ${colecaoInfo.nome}: ${dados.length} itens`);
            verificarVencimentosParaColecao(colecaoInfo.nome);
            tentarIniciarAnimacao(); // Tenta iniciar após cada coleção ser carregada
        }, err => {
            console.error(`[gerenciador] Erro no onSnapshot da coleção ${colecaoInfo.nome}:`, err);
        });
    });
}

// Verifica vencimentos de uma coleção (usando cache) e atualiza coleção 'alertas'
function verificarVencimentosParaColecao(colecaoNome) {
    const hoje = zerarHora(new Date());
    const msPorDia = 1000 * 60 * 60 * 24;
    const dados = dadosArmazenados[colecaoNome] || [];

    dados.forEach(item => {
        const dataVenc = item.dataVencimento;
        if (!dataVenc || isNaN(dataVenc)) {
            db.collection('alertas').doc(item.id).delete().catch(() => {});
            return;
        }

        const dataZerada = zerarHora(dataVenc);
        const diffMs = dataZerada - hoje;
        const diffDias = Math.floor(diffMs / msPorDia);

        if (diffDias <= 1) {
            const alertaObj = {
                titulo: item.titulo,
                descricao: item.descricao,
                tipo: colecaoNome, // Mantém o tipo aqui para referência interna
                diasRestantes: diffDias,
                vencimentoISO: dataVenc.toISOString(),
                atualizadoEm: firebase.firestore.Timestamp.fromDate(new Date())
            };

            db.collection('alertas').doc(item.id).set(alertaObj)
                .then(() => {
                    console.log(`[gerenciador] alerta SET para ${item.id} (${item.titulo}) diasRestantes=${diffDias}`);
                })
                .catch(err => {
                    console.error('[gerenciador] erro ao criar/atualizar alerta:', err);
                });
        } else {
            db.collection('alertas').doc(item.id).delete()
                .then(() => {
                    console.log(`[gerenciador] alerta REMOVIDO (não urgente) para ${item.id}`);
                })
                .catch(() => {});
        }
    });
}

function verificarVencimentos() {
    colecoesParaExibir.forEach(info => verificarVencimentosParaColecao(info.nome));
}

// Funções para carregar e cachear os alertas
function inicializarListenerAlertasUI() {
    db.collection('alertas').onSnapshot(snapshot => {
        alertasEmCache = [];
        const alertaContainer = document.getElementById('container-alertas');

        if (snapshot.empty) {
            if (alertaContainer) {
                alertaContainer.classList.remove('animado');
            }
            
            alertasEmCache.push({
                titulo: '',
                descricao: 'Nenhum alerta no momento ✅',
                isPlaceholder: true
            });
        } else {
            if (alertaContainer) {
                alertaContainer.classList.add('animado');
            }
            
            snapshot.forEach(doc => {
                const alerta = doc.data();
                let vencimentoTexto = '';
                if (typeof alerta.diasRestantes === 'number') {
                    if (alerta.diasRestantes === 0) vencimentoTexto = 'Hoje 🚨';
                    else if (alerta.diasRestantes < 0) vencimentoTexto = `Vencido há ${Math.abs(alerta.diasRestantes)} dia(s) ❌`;
                    else vencimentoTexto = `Em ${alerta.diasRestantes} dia(s) ⚠`;
                } else {
                    vencimentoTexto = alerta.vencimentoISO ? new Date(alerta.vencimentoISO).toLocaleDateString('pt-BR') : 'Data desconhecida';
                }
                
                // Mapeia o nome da coleção para um texto mais amigável
                let tipoServicoTexto;
                switch(alerta.tipo) {
                    case 'servico':
                        tipoServicoTexto = 'Serviço Interno';
                        break;
                    case 'servico-terceiros':
                        tipoServicoTexto = 'Serviços Terceiros PJ';
                        break;

                    case 'compra':
                        tipoServicoTexto = 'Compras';
                        break;

                    case 'informativo':
                        tipoServicoTexto = 'Informativo';
                        break;

                    default:
                        tipoServicoTexto = 'Outros';
                }

                alertasEmCache.push({
                    titulo: alerta.titulo,
                    descricao: alerta.descricao,
                    tipo: tipoServicoTexto, // Usa o texto amigável aqui
                    vencimentoTexto: vencimentoTexto
                });
            });
        }
        console.log(`[gerenciador] Alertas em cache: ${alertasEmCache.length} itens.`);
        tentarIniciarAnimacao();
    }, err => {
        console.error('[gerenciador] erro listener alertas:', err);
    });
}

// ---------- ANIMAÇÃO / EXIBIÇÃO DAS COLEÇÕES (UNIFICADO) ----------
function iniciarAnimacao() {
    const containers = document.querySelectorAll('.container');
    const todosContainers = [...containers, document.getElementById('container-alertas')];

    const alertaContainer = document.getElementById('container-alertas');
    if (alertaContainer) {
        alertaContainer.style.display = 'none';
    }

    let indexContainer = 0;
    const tempoPorLinha = 10000; // 10s

    function exibirContainer() {
        todosContainers.forEach(container => container.style.display = 'none');
        
        if (todosContainers.length === 0) return;

        const containerAtual = todosContainers[indexContainer];
        containerAtual.style.display = 'block';

        const isAlertaContainer = containerAtual.classList.contains('alerta');
        const listaAtualUl = containerAtual.querySelector('ul');
        listaAtualUl.innerHTML = '';

        let indexItem = 0;
        let dadosParaAnimar = [];
        
        if (isAlertaContainer) {
            dadosParaAnimar = alertasEmCache;
        } else {
            const colecaoId = listaAtualUl.id;
            const colecaoInfo = colecoesParaExibir.find(c => c.id === colecaoId);
            if (colecaoInfo) {
                dadosParaAnimar = dadosArmazenados[colecaoInfo.nome] || [];
            }
        }

        if (dadosParaAnimar.length === 0 || (dadosParaAnimar.length === 1 && dadosParaAnimar[0].isPlaceholder)) {
            const li = document.createElement('li');
            li.innerHTML = `<p class="item-descricao">Nenhum ${isAlertaContainer ? 'alerta' : 'item'} no momento ✅</p>`;
            listaAtualUl.appendChild(li);

            setTimeout(() => {
                indexContainer = (indexContainer + 1) % todosContainers.length;
                exibirContainer();
            }, tempoPorLinha);
            return;
        }

        const animacaoLinhas = setInterval(() => {
            listaAtualUl.innerHTML = '';

            if (indexItem < dadosParaAnimar.length) {
                const dado = dadosParaAnimar[indexItem];
                const li = document.createElement('li');

                if (isAlertaContainer) {
                    li.innerHTML = `
                        <div class="item-titulo">${dado.titulo}</div>
                        <p class="item-descricao">${dado.descricao || 'Sem descrição'}</p>
                        <small>Tipo: ${dado.tipo}</small><br>
                        <small>Vencimento: ${dado.vencimentoTexto}</small>
                    `;
                } else {
                    li.innerHTML = `
                        <div class="item-titulo">${dado.titulo}</div>
                        <p class="item-descricao">${dado.descricao || 'N/A'}</p>
                    `;
                }
                listaAtualUl.appendChild(li);
                indexItem++;
            } else {
                clearInterval(animacaoLinhas);
                indexContainer = (indexContainer + 1) % todosContainers.length;
                exibirContainer();
            }
        }, tempoPorLinha);
    }
    exibirContainer();
}
// ---------------------------------------------------------------

// Inicialização
buscarDadosFirebase();
inicializarListenerAlertasUI();
verificarVencimentos();

setInterval(verificarVencimentos, 60 * 1000);

console.log('[gerenciador] inicialização concluída — ouvindo alterações no Firestore');
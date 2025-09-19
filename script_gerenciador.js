// Cole aqui o seu código de configuração do Firebase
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

// Array de coleções e seus respectivos IDs de lista no HTML
const colecoesParaExibir = [
    { nome: 'servico', id: 'lista-servicos' },
    { nome: 'servico-terceiros', id: 'lista-servicos-terceiros' },
    { nome: 'compra', id: 'lista-compras' },
    { nome: 'informativo', id: 'lista-informativos' }
];

// Onde vamos guardar os dados para exibir
let dadosArmazenados = {};

// Função para buscar dados do Firebase e armazená-los
function buscarDadosFirebase() {
    colecoesParaExibir.forEach(colecaoInfo => {
        db.collection(colecaoInfo.nome).onSnapshot(snapshot => {
            const dados = [];
            snapshot.forEach(doc => {
                const dado = doc.data();
                dados.push({
                    titulo: dado.titulo,
                    descricao: dado.descricao || 'N/A'
                });
            });
            // Armazena os dados, atualizando em tempo real
            dadosArmazenados[colecaoInfo.nome] = dados;
        });
    });
}

function iniciarAnimacao() {
    let indexColecao = 0;
    const containers = document.querySelectorAll('.container');

    function exibirColecao() {
        // Esconde todos os containers
        containers.forEach(container => {
            container.style.display = 'none';
        });

        const colecaoAtual = colecoesParaExibir[indexColecao];
        const containerAtual = document.getElementById(colecaoAtual.id).parentElement;

        // Exibe o container da tabela atual
        containerAtual.style.display = 'block';

        // Lógica para animar as linhas
        let indexItem = 0;
        const listaAtual = document.getElementById(colecaoAtual.id);
        const dadosDaColecao = dadosArmazenados[colecaoAtual.nome] || [];

        const tempoPorLinha = 10000; // 10 segundos por linha (ajuste como preferir)

        // Timer para as linhas
        const animacaoLinhas = setInterval(() => {
            listaAtual.innerHTML = ''; // Limpa a lista

            if (indexItem < dadosDaColecao.length) {
                const dado = dadosDaColecao[indexItem];
                const li = document.createElement('li');
                li.innerHTML = `
                    <div class="item-titulo">${dado.titulo}</div>
                    <td><p class="item-descricao">${dado.descricao || 'N/A'}</p></td>
                `;
                listaAtual.appendChild(li);
                indexItem++;
            } else {
                clearInterval(animacaoLinhas);
                // Quando terminar de mostrar todas as linhas, vai para a próxima coleção
                indexColecao = (indexColecao + 1) % colecoesParaExibir.length;
                exibirColecao();
            }
        }, tempoPorLinha);
    }

    exibirColecao();
}

// Inicia a busca de dados e, em seguida, a animação
buscarDadosFirebase();
iniciarAnimacao();

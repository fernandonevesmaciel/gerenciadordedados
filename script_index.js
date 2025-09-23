// Configuração do Firebase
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

// Referências aos elementos HTML
const selectTipoDado = document.getElementById('tipo-dado');
const formulario = document.getElementById('formulario-unico');
const tituloInput = document.getElementById('titulo');
const descricaoTextarea = document.getElementById('descricao');
const camposFormulario = document.getElementById('campos-formulario');
const tabelasGerenciamento = document.getElementById('tabelas-gerenciamento');

// Variáveis para edição
let documentoIdParaEditar = null;
let colecaoParaEditar = null;

// Inicialmente esconde os campos
camposFormulario.style.display = 'none';

// Exibir campos ao mudar tipo
selectTipoDado.addEventListener('change', (e) => {
    camposFormulario.style.display = 'block';
    exibirTabela(e.target.value);
});

// Enviar formulário
formulario.addEventListener('submit', (e) => {
    e.preventDefault();

    const tipoDado = selectTipoDado.value;
    const titulo = tituloInput.value;
    const descricao = descricaoTextarea.value;
    const dataVencimentoInput = document.getElementById('data-vencimento');
    const dataVencimento = dataVencimentoInput.value;

    // Este é o seu código em `script_index.js`
    let dataVencimientoTimestamp = null;
    if (dataVencimento) {
        // Cria um objeto de data a partir da string no formato "YYYY-MM-DD"
        // e define o horário para 12:00:00 para evitar problemas com fuso horário
        const [ano, mes, dia] = dataVencimento.split('-').map(Number);
        const dataParaSalvar = new Date(Date.UTC(ano, mes - 1, dia, 12));
        dataVencimientoTimestamp = firebase.firestore.Timestamp.fromDate(dataParaSalvar);
    }

    if (documentoIdParaEditar) {
        // Atualizar
        db.collection(colecaoParaEditar).doc(documentoIdParaEditar).update({
            titulo,
            descricao,
            dataVencimento: dataVencimientoTimestamp, // Use a nova variável
            atualizadoEm: new Date()
        }).then(() => {
            alert('Dados atualizados com sucesso!');
            formulario.reset();
            documentoIdParaEditar = null;
            colecaoParaEditar = null;
            formulario.querySelector('button').textContent = 'Adicionar';
        }).catch(error => console.error('Erro ao atualizar:', error));
    } else {
        // Adicionar
        db.collection(tipoDado).add({
            titulo,
            descricao,
            dataVencimento: dataVencimientoTimestamp, // Use a nova variável
            criadoEm: new Date()
        }).then(() => {
            alert(`${tipoDado.charAt(0).toUpperCase() + tipoDado.slice(1)} adicionado com sucesso!`);
            formulario.reset();
        }).catch(error => console.error('Erro ao adicionar:', error));
    }
});

// Exibir tabela
function exibirTabela(colecao) {
    tabelasGerenciamento.innerHTML = `
        <h3>${colecao.charAt(0).toUpperCase() + colecao.slice(1)}</h3>
        <table>
            <thead>
                <tr>
                    <th>Título</th>
                    <th>Descrição</th>
                    <th>Data Vencimento</th>
                    <th>Ações</th>
                </tr>
            </thead>
            <tbody id="tabela-${colecao}"></tbody>
        </table>
    `;

    const tabelaCorpo = document.getElementById(`tabela-${colecao}`);

    db.collection(colecao).onSnapshot(snapshot => {
        tabelaCorpo.innerHTML = '';
        snapshot.forEach(doc => {
            const dado = doc.data();
            const tr = document.createElement('tr');

            let dataVencFormatada = 'N/A';
            if (dado.dataVencimento instanceof firebase.firestore.Timestamp) {
                const dataVencimento = dado.dataVencimento.toDate();
                // --- CÓDIGO EDITADO AQUI ---
                const dia = String(dataVencimento.getUTCDate()).padStart(2, '0');
                const mes = String(dataVencimento.getUTCMonth() + 1).padStart(2, '0');
                const ano = dataVencimento.getUTCFullYear();
                dataVencFormatada = `${dia}/${mes}/${ano}`;
            }

            tr.innerHTML = `
                <td data-label="Título">${dado.titulo}</td>
                <td data-label="Descrição"><p class="item-descricao">${dado.descricao || 'N/A'}</p></td>
                <td data-label="Data Vencimento">${dataVencFormatada}</td>
                <td data-label="Ações">
                    <button class="editar-btn" data-id="${doc.id}" data-colecao="${colecao}">Editar</button>
                    <button class="excluir-btn" data-id="${doc.id}" data-colecao="${colecao}">Excluir</button>
                </td>
            `;
            tabelaCorpo.appendChild(tr);
        });

        // Eventos de ação
        document.querySelectorAll('.excluir-btn').forEach(btn => {
            btn.addEventListener('click', (e) => excluirDado(e.target.dataset.colecao, e.target.dataset.id));
        });

        document.querySelectorAll('.editar-btn').forEach(btn => {
            btn.addEventListener('click', (e) => editarDado(e.target.dataset.colecao, e.target.dataset.id));
        });
    });
}

// Excluir
function excluirDado(colecao, id) {
    if (confirm('Tem certeza que deseja excluir este item?')) {
        // 1. Apaga o documento na coleção original
        db.collection(colecao).doc(id).delete()
            .then(() => {
                console.log(`[index] Documento excluído da coleção '${colecao}' com ID: ${id}`);

                // 2. Tenta apagar o mesmo documento na coleção 'alertas'
                //    (não precisa de .catch() aqui, pois se não existir, o Firebase não gera erro)
                return db.collection('alertas').doc(id).delete();
            })
            .then(() => {
                console.log(`[index] Documento excluído da coleção 'alertas' com o mesmo ID: ${id}`);
                alert('Item excluído com sucesso!');
            })
            .catch(error => {
                console.error('Erro ao excluir o item:', error);
                alert('Erro ao excluir o item. Por favor, tente novamente.');
            });
    }
}

// Editar
function editarDado(colecao, id) {
    selectTipoDado.value = colecao;
    camposFormulario.style.display = 'block';

    db.collection(colecao).doc(id).get().then(doc => {
        if (doc.exists) {
            const dado = doc.data();
            tituloInput.value = dado.titulo;
            descricaoTextarea.value = dado.descricao || '';

            // Limpa o campo de data de vencimento antes de preenchê-lo
            const dataVencimentoInput = document.getElementById('data-vencimento');
            dataVencimentoInput.value = '';

            // Verifica se a data de vencimento existe e preenche o campo
            if (dado.dataVencimento) {
                let dataVenc;
                if (dado.dataVencimento instanceof firebase.firestore.Timestamp) {
                    dataVenc = dado.dataVencimento.toDate();
                } else if (typeof dado.dataVencimento === 'string') {
                    dataVenc = new Date(dado.dataVencimento);
                }

                // Verifica se a data é válida e a formata para o campo <input type="date">
                if (dataVenc instanceof Date && !isNaN(dataVenc)) {
                    dataVencimentoInput.value = dataVenc.toISOString().split('T')[0];
                }
            }

            documentoIdParaEditar = id;
            colecaoParaEditar = colecao;
            formulario.querySelector('button').textContent = 'Atualizar';
        }
    }).catch(error => console.error('Erro ao buscar item para edição:', error));

    window.scrollTo({ top: 0, behavior: 'smooth' });
}
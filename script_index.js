// Cole aqui o seu código de configuração do Firebase
// Lembre-se de substituir os valores pelos seus dados REAIS
const firebaseConfig = {
    apiKey: "AIzaSyDgykarE9HBKYOpqEA7HTA8Hw0dkSUIEko",
    authDomain: "gerenciadordedados-3cded.firebaseapp.com",
    projectId: "gerenciadordedados-3cded",
    storageBucket: "gerenciadordedados-3cded.firebasestorage.app",
    messagingSenderId: "329811202698",
    appId: "1:329811202698:web:e9e9b17965ea05a95fd373",
    measurementId: "G-431D9B9DXM"
};

// Inicialize o Firebase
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

// Inicialmente esconde os campos de entrada
camposFormulario.style.display = 'none';

// Evento que escuta a mudança na caixa de seleção
selectTipoDado.addEventListener('change', (e) => {
    camposFormulario.style.display = 'block';
    exibirTabela(e.target.value);
});

// Evento para enviar o formulário
formulario.addEventListener('submit', (e) => {
    e.preventDefault();

    const tipoDado = selectTipoDado.value;
    const titulo = tituloInput.value;
    const descricao = descricaoTextarea.value;

    if (documentoIdParaEditar) {
        // Se há um ID para editar, atualiza o documento
        db.collection(colecaoParaEditar).doc(documentoIdParaEditar).update({
            titulo: titulo,
            descricao: descricao
        }).then(() => {
            alert('Dados atualizados com sucesso!');
            formulario.reset();
            documentoIdParaEditar = null;
            colecaoParaEditar = null;
            const submitBtn = formulario.querySelector('button');
            submitBtn.textContent = 'Adicionar'; // Volta para o texto original
        }).catch(error => {
            console.error('Erro ao atualizar dados:', error);
        });
    } else {
        // Caso contrário, adiciona um novo documento
        db.collection(tipoDado).add({
            titulo: titulo,
            descricao: descricao,
            data: new Date()
        }).then(() => {
            alert(`${tipoDado.charAt(0).toUpperCase() + tipoDado.slice(1)} adicionado com sucesso!`);
            formulario.reset();
        }).catch(error => {
            console.error('Erro ao adicionar dado:', error);
        });
    }
});

// Função para exibir a tabela de dados
function exibirTabela(colecao) {
    // Limpa o conteúdo da tabela para inserir a nova
    tabelasGerenciamento.innerHTML = '';

    const tabelaHtml = `
        <h3>${colecao.charAt(0).toUpperCase() + colecao.slice(1)}</h3>
        <table>
            <thead>
                <tr>
                    <th>Título</th>
                    <th>Descrição</th>
                    <th>Ações</th>
                </tr>
            </thead>
            <tbody id="tabela-${colecao}">
            </tbody>
        </table>
    `;
    tabelasGerenciamento.innerHTML = tabelaHtml;
    const tabelaCorpo = document.getElementById(`tabela-${colecao}`);

    db.collection(colecao).onSnapshot(snapshot => {
        tabelaCorpo.innerHTML = ''; // Limpa a tabela para recriar com os dados atualizados

        snapshot.forEach(doc => {
            const dado = doc.data();
            const tr = document.createElement('tr');

            // CORREÇÃO: Usamos <p class="item-descricao"> para manter a formatação do textarea
            tr.innerHTML = `
                <td data-label="Título">${dado.titulo}</td>
                <td data-label="Descrição"><p class="item-descricao">${dado.descricao || 'N/A'}</p></td>
                <td data-label="Ações">
                    <button class="editar-btn" data-id="${doc.id}" data-colecao="${colecao}">Editar</button>
                    <button class="excluir-btn" data-id="${doc.id}" data-colecao="${colecao}">Excluir</button>
                </td>
            `;
            tabelaCorpo.appendChild(tr);
        });

        // Adiciona os eventos aos botões de editar e excluir
        document.querySelectorAll('.excluir-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                const colecao = e.target.getAttribute('data-colecao');
                excluirDado(colecao, id);
            });
        });

        document.querySelectorAll('.editar-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                const colecao = e.target.getAttribute('data-colecao');
                editarDado(colecao, id);
            });
        });
    });
}

// Função para excluir um dado do Firebase
function excluirDado(colecao, id) {
    if (confirm('Tem certeza que deseja excluir este item?')) {
        db.collection(colecao).doc(id).delete().then(() => {
            alert('Item excluído com sucesso!');
        }).catch(error => {
            console.error('Erro ao excluir item:', error);
        });
    }
}

// Função para carregar os dados no formulário para edição
function editarDado(colecao, id) {
    // 1. Altera o valor da caixa de seleção e exibe os campos
    selectTipoDado.value = colecao;
    camposFormulario.style.display = 'block';

    db.collection(colecao).doc(id).get().then(doc => {
        if (doc.exists) {
            const dado = doc.data();
            // 2. Preenche os campos do formulário
            tituloInput.value = dado.titulo;
            descricaoTextarea.value = dado.descricao || '';

            // 3. Define as variáveis de controle para a atualização
            documentoIdParaEditar = id;
            colecaoParaEditar = colecao;

            // 4. Altera o texto do botão para indicar a edição
            const submitBtn = formulario.querySelector('button');
            submitBtn.textContent = 'Atualizar';
        }
    }).catch(error => {
        console.error('Erro ao buscar item para edição:', error);
    });

    // 5. Rola a tela para o topo para visualizar os inputs
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
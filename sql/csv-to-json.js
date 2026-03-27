const fs = require('fs');
const csv = require('csv-parser');

const inputFile = './seed/Usuario.csv';
const outputFile = './seed/Usuario.json';

const headers = [
  'codigousuario',
  'nome',
  'senha',
  'nivelacesso',
  'situacao',
  'codigofuncionario',
  'dataultimoacesso',
  'dataultimaalteracaosenha',
  'codigocracha',
  'codigovendedorunico',
  'cpf',
  'codigocargo',
  'cargo',
  'codigosetor',
  'descricaosetor',
  'email',
  'filiallotacao',
  'dataadmissao',
  'datarescisao',
  'codigoresponsavel',
  'dataultimaalteracao',
  'token'
];

const results = [];

function parseUsuario(row) {
  return {
    codigousuario: parseInt(row.codigousuario) || null,
    nome: row.nome || null,
    senha: row.senha || null,
    nivelacesso: parseInt(row.nivelacesso) || null,
    situacao: row.situacao || null,
    codigofuncionario: parseInt(row.codigofuncionario) || null,
    dataultimoacesso: row.dataultimoacesso || null,
    dataultimaalteracaosenha: row.dataultimaalteracaosenha || null,
    codigocracha: parseInt(row.codigocracha) || null,
    codigovendedorunico: parseInt(row.codigovendedorunico) || null,
    cpf: row.cpf || null,
    codigocargo: parseInt(row.codigocargo) || null,
    cargo: row.cargo || null,
    codigosetor: parseInt(row.codigosetor) || null,
    descricaosetor: row.descricaosetor || null,
    email: row.email || null,
    filiallotacao: parseInt(row.filiallotacao) || null,
    dataadmissao: row.dataadmissao || null,
    datarescisao: row.datarescisao || null,
    codigoresponsavel: parseInt(row.codigoresponsavel) || null,
    dataultimaalteracao: row.dataultimaalteracao || null,
    token: row.token || null
  };
}

fs.createReadStream(inputFile)
  .pipe(csv({
    separator: ';', // MUITO importante ajustar aqui
    headers: headers,
    skipLines: 0
  }))
  .on('data', (row) => {
    results.push(parseUsuario(row));
  })
  .on('end', () => {
    fs.writeFileSync(outputFile, JSON.stringify(results, null, 2), 'utf-8');
    console.log(`JSON gerado: ${outputFile}`);
  });
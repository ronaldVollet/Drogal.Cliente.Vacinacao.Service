CREATE TABLE VacinacaoCaterpillar (
    VC_Id INTEGER PRIMARY KEY AUTOINCREMENT,
    VC_Paciente TEXT NOT NULL,
    VC_Cpf TEXT NOT NULL,
    VC_DataNascimento TEXT NOT NULL,
    VC_Tipo TEXT NOT NULL,
    VC_Titular TEXT,
    VC_Matricula INTEGER,
    VC_Confirmacao INTEGER, -- 0 = false, 1 = true
    VC_DataHoraConfirmacao TEXT,
    VC_Farmaceutico TEXT,
    VC_CRF TEXT,
    VC_Vacina TEXT,
    VC_DoseAplicada TEXT,
    VC_NumeroLote TEXT,
    VC_Fabricante TEXT,
    VC_Empresa TEXT,
    VC_DrogalCNPJ TEXT,
    VC_UsuarioLogado TEXT,
    VC_Cancelado INTEGER, -- 0 = false, 1 = true
    VC_DataHoraCancelamento TEXT,
    VC_Situacao TEXT NOT NULL DEFAULT 'A',
    VC_DataSituacao TEXT,
    VC_ProfissionalSaude INTEGER, -- 0 = false, 1 = true
    VC_Gestante INTEGER -- 0 = false, 1 = true
    VC_DataHoraSincronizacao TEXT,
);

CREATE TABLE FarmaceuticoCaterpillar (
    FC_Codigo INTEGER PRIMARY KEY,
    FC_Nome TEXT NOT NULL,
    FC_CRF TEXT
);

CREATE TABLE Usuario (
    codigousuario INTEGER PRIMARY KEY,
    nome TEXT,
    senha TEXT,
    nivelacesso INTEGER,
    situacao TEXT,
    codigofuncionario INTEGER,
    dataultimoacesso DATETIME,
    dataultimaalteracaosenha DATETIME,
    codigocracha INTEGER,
    codigovendedorunico INTEGER,
    cpf TEXT,
    codigocargo INTEGER,
    cargo TEXT,
    codigosetor INTEGER,
    descricaosetor TEXT,
    email TEXT,
    filiallotacao INTEGER,
    dataadmissao DATETIME,
    datarescisao DATETIME,
    codigoresponsavel INTEGER,
    dataultimaalteracao DATETIME,
    token TEXT
);

CREATE TABLE UsuarioVacinacao (
    email TEXT,
    nomeusuario TEXT,
    senha TEXT,
    ativo INTEGER
);
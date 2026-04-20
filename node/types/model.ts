/**
 * Tipos das entidades
 */
export interface Farmaceutico {
  FC_Codigo: number;
  FC_Nome: string;
  FC_CRF: string;
}

export interface Vacinacao {
  VC_Id: number;
  VC_Paciente: string;
  VC_Cpf: string;
  VC_DataNascimento: string;
  VC_Tipo: string;
  VC_Titular: string | null;
  VC_Matricula: number | null;
  VC_Confirmacao: number | null; // 0 | 1
  VC_DataHoraConfirmacao: string | null;
  VC_Farmaceutico: string | null;
  VC_CRF: string | null;
  VC_Vacina: string | null;
  VC_DoseAplicada: string | null;
  VC_NumeroLote: string | null;
  VC_Fabricante: string | null;
  VC_Empresa: string | null;
  VC_DrogalCNPJ: string | null;
  VC_UsuarioLogado: string | null;
  VC_Cancelado: number | null; // 0 | 1
  VC_DataHoraCancelamento: string | null;
  VC_Situacao: string;
  VC_DataSituacao: string | null;
  VC_ProfissionalSaude: number | null; // 0 | 1
  VC_Gestante: number | null; // 0 | 1
  VC_DataHoraSincronizacao?: string | null;
}

export interface Usuario {
  codigousuario: number;
  nome: string;
  senha: string;
  nivelacesso: number;
  situacao: string;
  codigofuncionario: number;
  dataultimoacesso: string;
  dataultimaalteracaosenha: string;
  codigocracha: number;
  codigovendedorunico: number;
  cpf: string;
  codigocargo: number;
  cargo: string;
  codigosetor: number;
  descricaosetor: string;
  email: string;
  filiallotacao: number;
  dataadmissao: string;
  datarescisao: string;
  codigoresponsavel: number;
  dataultimaalteracao: string;
  token: string;
}

export interface UsuarioVacinacao {
  email: string;
  usuario: string;
}

export interface RelatorioVacinacao {
  VC_Id: number;
  VC_Paciente: string;
  VC_Cpf: string;
  VC_DataNascimento: string; // ISO date string
  VC_Tipo: string;
  VC_Titular: string;
  VC_Matricula: string;
  VC_Confirmacao: number;
  VC_DataHoraConfirmacao: string; // ISO datetime
  VC_Farmaceutico: string | null;
  VC_CRF: string | null;
  VC_Vacina: string;
  VC_DoseAplicada: string;
  VC_NumeroLote: string;
  VC_Fabricante: string;
  VC_Empresa: string;
  VC_DrogalCNPJ: string;
  VC_UsuarioLogado: string;
  VC_Cancelado: number | null;
  VC_DataHoraCancelamento: string | null;
  VC_Situacao: string;
  VC_DataSituacao: string | null;
  VC_ProfissionalSaude: number;
  VC_Gestante: number;
  Data: string; // gerado via SQL (date)
  Quantidade: number;
}
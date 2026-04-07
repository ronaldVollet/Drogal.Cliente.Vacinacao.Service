export interface FarmaceuticoDTO {
  Codigo: number
  Nome: string
  CRF: string
}

export interface UsuarioVacinacaoDTO {
  email: string
  nomeusuario: string
  senha: string
  ativo: number
}
export interface UsuarioDTO {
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

export interface VacinacaoDTO {
  Id: number
  Paciente: string
  Cpf: string
  DataNascimento: string
  Tipo: string
  Titular: string
  Matricula: number
  Confirmacao: boolean
  DataHoraConfirmacao: string
  Farmaceutico: string
  CRF: string
  Vacina: string
  DoseAplicada: string
  ProfissionalSaude: boolean
  Gestante: boolean
  NumeroLote: string
  Fabricante: string
  Empresa: string
  DrogalCNPJ: string
  UsuarioLogado: string
  Cancelado: boolean
  DataHoraCancelamento: any
}
export interface FarmaceuticoDTO {
  Codigo: number
  Nome: string
  CRF: string
}
export interface UsuarioVacinacaoDTO {
  Email: string
  Usuario: string
  Senha: string
  Ativo: boolean
}

export interface UsuarioDTO {
  CodigoUsuario: number
  Nome: string
  Senha: string
  NivelAcesso: string
  Situacao: string
  CodigoFuncionario: number
  DataUltimoAcesso: string
  DataUltimaAlteracaoSenha: string
  CodigoCracha: string
  CodigoVendedorUnico: string
  Cpf: string
  CodigoCargo: number
  Cargo: string
  CodigoSetor: number
  DescricaoSetor: string
  Email: string
  FilialLotacao: string
  DataAdmissao: string
  DataRescisao: any
  CodigoResponsavel: any
  DataUltimaAlteracao: string
  Token: string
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
  DataHoraSincronizacao?: string
}
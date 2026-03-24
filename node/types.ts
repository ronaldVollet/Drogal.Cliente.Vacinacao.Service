export interface FarmaceuticoDTO {
  Codigo: number
  Nome: string
  CRF: string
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